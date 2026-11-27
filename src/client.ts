import type {
  Shipment,
  ShipmentResponse,
  CancelShipment,
  CancelShipmentResponse,
  ReturnRequest,
  ReturnResponse,
  Reprint,
  ReprintResponse,
  Manifest,
  ManifestResponse,
  Tracking,
  TrackingResponse,
  RateShipment,
  RateShipmentResponse,
  Pallet,
  PalletResponse,
  CancelPallet,
  CancelPalletResponse,
  WizmoResult,
} from './types.ts';

export interface WizmoOptions {
  /** Wizmo Online username (HTTP Basic auth). */
  username: string;
  /** Wizmo Online password (HTTP Basic auth). */
  password: string;
  /** Log each request and reply to the console. Defaults to false. */
  debug?: boolean;
}

export interface WizmoCallOptions {
  /**
   * Cancels the call, e.g. `AbortSignal.timeout(30_000)`: it then rejects. The
   * request may already have reached Wizmo, so a cancelled booking is unknown,
   * not failed.
   */
  signal?: AbortSignal;
}

export interface WizmoClient {
  /**
   * Create a shipment (or batch of shipments). For a batch, `error` covers the
   * call only: check each item of `reply` for its own `error`.
   */
  createShipment(req: Shipment, options?: WizmoCallOptions): Promise<WizmoResult<ShipmentResponse>>;
  createShipment(
    req: Shipment[],
    options?: WizmoCallOptions,
  ): Promise<WizmoResult<ShipmentResponse[]>>;
  /** Cancel a shipment by tracking number (before the manifest closes). */
  cancelShipment(
    req: CancelShipment,
    options?: WizmoCallOptions,
  ): Promise<WizmoResult<CancelShipmentResponse>>;
  /** Request a return label for an existing shipment. */
  requestReturnLabel(
    req: ReturnRequest,
    options?: WizmoCallOptions,
  ): Promise<WizmoResult<ReturnResponse>>;
  /** Re-fetch a shipping label that was already created. */
  reprintLabel(req: Reprint, options?: WizmoCallOptions): Promise<WizmoResult<ReprintResponse>>;
  /** Close a manifest job and retrieve the manifest PDF. */
  createManifest(req: Manifest, options?: WizmoCallOptions): Promise<WizmoResult<ManifestResponse>>;
  /**
   * Get tracking events. Use `type: 'new'` to poll for unread events in bulk;
   * for a list, check each item of `reply` for its own `error`.
   */
  getTracking(
    req: Tracking,
    options?: WizmoCallOptions,
  ): Promise<WizmoResult<TrackingResponse | TrackingResponse[]>>;
  /** Get a shipping rate quote without creating a shipment. */
  rateShipment(
    req: RateShipment,
    options?: WizmoCallOptions,
  ): Promise<WizmoResult<RateShipmentResponse>>;
  /** Create a pallet, grouping shipments together (high-volume customers only). */
  createPallet(req: Pallet, options?: WizmoCallOptions): Promise<WizmoResult<PalletResponse>>;
  /** Cancel a previously created pallet. */
  cancelPallet(
    req: CancelPallet,
    options?: WizmoCallOptions,
  ): Promise<WizmoResult<CancelPalletResponse>>;
}

const BASE_URL = 'https://portal.shipwizmo.com/api';

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * The reply's `<op>response` key: the operation's own, else the only
 * `*response` key present. The live API does not always follow the docs:
 * `reprint` answers in `shipmentresponse`, not `reprintresponse`.
 */
const replyKeyOf = (envelope: Record<string, unknown>, operation: string): string | undefined => {
  const own = `${operation}response`;
  if (own in envelope) return own;
  const keys = Object.keys(envelope).filter((k) => k.endsWith('response'));
  return keys.length === 1 ? keys[0] : undefined;
};

/** One complaint as text: a string as is, else `description (context)`, else its JSON. */
const describe = (error: unknown): string => {
  if (typeof error === 'string') return error;
  const { description, context } = (error ?? {}) as { description?: unknown; context?: unknown };
  if (typeof description !== 'string' || !description) return JSON.stringify(error);
  return typeof context === 'string' && context ? `${description} (${context})` : description;
};

type Complaint = { error: string; code?: string };

/** An error object's `code`, as text; a string or a list has none. */
const codeOf = (error: unknown): string | undefined => {
  if (typeof error !== 'object' || error === null || Array.isArray(error)) return undefined;
  const { code } = error as { code?: unknown };
  if (typeof code === 'number') return String(code);
  return typeof code === 'string' && code ? code : undefined;
};

/**
 * Wizmo's complaint in an envelope or a reply, or undefined: an `error`
 * (object, string or non-empty list; empty or null is none) or a rate's
 * `rateerror` string.
 */
const complaintOf = (value: unknown): Complaint | undefined => {
  if (typeof value !== 'object' || value === null) return undefined;
  const { error, rateerror } = value as { error?: unknown; rateerror?: unknown };
  if (Array.isArray(error)) {
    if (error.length > 0) return { error: error.map(describe).join('; ') };
  } else if (error) {
    return { error: describe(error), code: codeOf(error) };
  }
  return typeof rateerror === 'string' && rateerror ? { error: rateerror } : undefined;
};

/**
 * Wizmo Online Shipping API client.
 *
 * Each method posts a single-operation request and resolves with the HTTP
 * `status`, the reply `text` and, when Wizmo answered in JSON, the unwrapped
 * `reply` and Wizmo's `error` and `code`. Only a network failure or a
 * cancelled `signal` rejects.
 *
 * @example
 *   const client = Wizmo({ username: 'x', password: 'y' });
 *   const { reply, error, code, status, text } = await client.getTracking({ tracknbr: '123' });
 *   if (status >= 500 || (!reply && !error)) {
 *     // No clear answer (a 5xx, a gateway's page, an empty body): it may or may not have taken effect.
 *     console.error(`Wizmo responded ${status}: ${text}`);
 *   } else if (error) {
 *     // Wizmo answered and complained; `code` (e.g. '103', '999') when it gave one.
 *     console.error(code, error);
 *   } else {
 *     console.log(reply);
 *   }
 */
export default function Wizmo(options: WizmoOptions): WizmoClient {
  const encoded = Buffer.from(`${options.username}:${options.password}`).toString('base64');
  const authHeader = `Basic ${encoded}`;
  const debug = options.debug ?? false;

  async function send<T>(
    operation: string,
    payload: unknown,
    { signal }: WizmoCallOptions = {},
  ): Promise<WizmoResult<T>> {
    const requestBody = JSON.stringify({ [operation]: payload });
    if (debug) {
      console.log(`[wizmo] --> POST ${BASE_URL} ${requestBody}`);
    }
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: requestBody,
      signal,
    });
    const text = await response.text();
    if (debug) {
      console.log(`[wizmo] <-- ${response.status} ${text}`);
    }

    const body = parseJson(text);
    if (typeof body !== 'object' || body === null) {
      return { status: response.status, text };
    }
    const envelope = body as Record<string, unknown>;
    // A top-level complaint is a refusal with no reply. An empty or null
    // top-level `error` is not one: the reply beside it stands.
    const refusal = complaintOf(envelope);
    const key = refusal ? undefined : replyKeyOf(envelope, operation);
    const reply = key ? (envelope[key] as T) : undefined;
    // `err` counts only when sent alone; beside a reply it repeats the reply's
    // own error, or is not a refusal.
    const { err } = envelope;
    const complaint =
      refusal ??
      complaintOf(reply) ??
      (!key && typeof err === 'string' && err ? { error: err } : undefined);
    return {
      status: response.status,
      text,
      reply,
      error: complaint?.error,
      code: complaint?.code,
    };
  }

  return {
    createShipment: (req: Shipment | Shipment[], options?: WizmoCallOptions) =>
      send('shipment', req, options),
    cancelShipment: (req, options) => send('cancelshipment', req, options),
    requestReturnLabel: (req, options) => send('return', req, options),
    reprintLabel: (req, options) => send('reprint', req, options),
    createManifest: (req, options) => send('manifest', req, options),
    getTracking: (req, options) => send('tracking', req, options),
    rateShipment: (req, options) => send('rateshipment', req, options),
    createPallet: (req, options) => send('pallet', req, options),
    cancelPallet: (req, options) => send('cancelpallet', req, options),
  } as WizmoClient;
}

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
  ErrorResponse,
} from './types.ts';

export interface WizmoOptions {
  /** Wizmo Online username (HTTP Basic auth). */
  username: string;
  /** Wizmo Online password (HTTP Basic auth). */
  password: string;
  /** Log each outgoing request payload to the console. Defaults to false. */
  debug?: boolean;
}

export interface WizmoClient {
  /** Create a shipment (or batch of shipments). */
  createShipment(req: Shipment): Promise<ShipmentResponse>;
  createShipment(req: Shipment[]): Promise<ShipmentResponse[] | ErrorResponse>;
  /** Cancel a shipment by tracking number (before the manifest closes). */
  cancelShipment(req: CancelShipment): Promise<CancelShipmentResponse>;
  /** Request a return label for an existing shipment. */
  requestReturnLabel(req: ReturnRequest): Promise<ReturnResponse>;
  /** Re-fetch a shipping label that was already created. */
  reprintLabel(req: Reprint): Promise<ReprintResponse>;
  /** Close a manifest job and retrieve the manifest PDF. */
  createManifest(req: Manifest): Promise<ManifestResponse>;
  /** Get tracking events. Use `type: 'new'` to poll for unread events in bulk. */
  getTracking(req: Tracking): Promise<TrackingResponse | TrackingResponse[] | ErrorResponse>;
  /** Get a shipping rate quote without creating a shipment. */
  rateShipment(req: RateShipment): Promise<RateShipmentResponse>;
  /** Create a pallet, grouping shipments together (high-volume customers only). */
  createPallet(req: Pallet): Promise<PalletResponse>;
  /** Cancel a previously created pallet. */
  cancelPallet(req: CancelPallet): Promise<CancelPalletResponse>;
}

const BASE_URL = 'https://portal.shipwizmo.com/api';

/**
 * The reply's `<op>response` key: the operation's own, else the only
 * `*response` key present. The live API does not always follow the docs:
 * `reprint` answers in `shipmentresponse`, not `reprintresponse`.
 */
function replyKeyOf(result: Record<string, unknown>, operation: string): string | undefined {
  const own = `${operation}response`;
  if (own in result) return own;
  const keys = Object.keys(result).filter((k) => k.endsWith('response'));
  return keys.length === 1 ? keys[0] : undefined;
}

/**
 * Wizmo Online Shipping API client.
 *
 * Each method posts a single-operation request to the Wizmo endpoint and
 * returns either the success payload or an `ErrorResponse`. Discriminate with
 * `'error' in response`.
 *
 * @example
 *   const client = Wizmo({ username: 'x', password: 'y' });
 *   const resp = await client.getTracking({ tracknbr: '123' });
 *   if ('error' in resp) {
 *     console.error(resp.error.description);
 *   } else {
 *     console.log(resp.trackingevent);
 *   }
 */
export default function Wizmo(options: WizmoOptions): WizmoClient {
  const encoded = Buffer.from(`${options.username}:${options.password}`).toString('base64');
  const authHeader = `Basic ${encoded}`;
  const debug = options.debug ?? false;

  async function send<T>(operation: string, payload: unknown): Promise<T> {
    const body = JSON.stringify({ [operation]: payload });
    if (debug) {
      console.log(`[wizmo] --> POST ${BASE_URL} ${JSON.stringify(body)}`);
    }
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body,
    });

    const result = (await response.json()) as Record<string, unknown>;

    if (debug) {
      console.log(`[wizmo] <--      ${BASE_URL} ${JSON.stringify(result)}`);
    }

    if ('error' in result) {
      return result as T;
    }

    const envelopeFieldName = replyKeyOf(result, operation);
    if (envelopeFieldName) {
      return result[envelopeFieldName] as T;
    }
    console.error(
      `Expecting ${operation}response in response, but found only: ${Object.keys(result).join('|')}`,
    );
    return result as T;
  }

  return {
    createShipment: (req: Shipment | Shipment[]) => send('shipment', req),
    cancelShipment: (req) => send('cancelshipment', req),
    requestReturnLabel: (req) => send('return', req),
    reprintLabel: (req) => send('reprint', req),
    createManifest: (req) => send('manifest', req),
    getTracking: (req) => send('tracking', req),
    rateShipment: (req) => send('rateshipment', req),
    createPallet: (req) => send('pallet', req),
    cancelPallet: (req) => send('cancelpallet', req),
  } as WizmoClient;
}

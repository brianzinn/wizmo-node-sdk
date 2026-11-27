// Public type surface of the SDK. Re-exports everything generated from XSDs
// plus manual overrides for response shapes whose XSDs disagree with the docs.

// ---------- Request types ----------
export type { default as Shipment } from './generated/shipment/Shipment.ts';
export type { default as CancelShipment } from './generated/cancelshipment/Cancelshipment.ts';
export type { default as ReturnRequest } from './generated/return/Return.ts';
export type { default as Reprint } from './generated/reprint/Reprint.ts';
export type { default as Manifest } from './generated/manifest/Manifest.ts';
export type { default as Tracking } from './generated/tracking/Tracking.ts';
export type { default as RateShipment } from './generated/rateshipment/Rateshipment.ts';
export type { default as Pallet } from './generated/pallet/Pallet.ts';
export type { default as CancelPallet } from './generated/cancelpallet/Cancelpallet.ts';

// ---------- Shared shapes ----------
export type { default as Shipper } from './generated/shipment/Shipper.ts';
export type { default as Consignee } from './generated/shipment/Consignee.ts';
export type { default as Item } from './generated/shipment/Item.ts';

// ---------- Enums (re-exports both value and type) ----------
export { ServiceType } from './generated/shipment/ServiceType.ts';
export { LabelformatType } from './generated/shipment/LabelformatType.ts';
export { ReturnserviceType } from './generated/shipment/ReturnserviceType.ts';

// ---------- Call result ----------
/**
 * One call's outcome. `reply` is the unwrapped `<op>response`; `error` is
 * Wizmo's complaint (a top-level `ErrorResponse`, an `error` inside `reply`, a
 * rate's `rateerror`, or a top-level `err` sent alone). Neither is set for a
 * reply that is not Wizmo's JSON: check `status` and `text`. Read `status`
 * first: a 5xx is no clear answer even when it carries an `error`.
 */
export interface WizmoResult<T> {
  /** HTTP status. Wizmo answers its own errors with 200. */
  status: number;
  /** The reply as received. */
  text: string;
  reply?: T;
  /** `description (context)` of a refusal, or the `error` list joined with `; `. */
  error?: string;
  /**
   * The `code` of Wizmo's error object (`error.code` in the response, at the
   * top level or inside the reply), copied here so callers need not parse
   * `text`. Not `999`: Wizmo's own verdict (e.g. `103`). `999`: Wizmo passed
   * on the carrier's failure, whose reason is in `error`. Unset when Wizmo sent
   * no error object: a `rateerror`, a lone `err` or a list.
   */
  code?: string;
}

// ---------- Error response ----------
// Observed from the live API: errors come back at the top level (NOT inside the
// matching <op>response wrapper) and always with HTTP 200, e.g.
// {"error":{"code":"127","description":"No routing found for this shipment",
// "context":"Account rate is undefined for this account!"}}. A throttled call
// sends `err` alone. The client reports either as `WizmoResult.error`; this is
// the shape of `text` when it does.
export interface ErrorResponse {
  /** Human-readable error summary; not always sent, sometimes the only field. */
  err?: string;
  /** Structured error detail; absent when `err` is sent alone. */
  error?: WizmoErrorDetail;
  /** Server-side processing time in milliseconds. */
  perfmilli?: string;
}

/** Wizmo's error object, at the top level of a response or inside a reply. */
export interface WizmoErrorDetail {
  /** Error code (see the error code list in the docs); the live API sends text. */
  code: string;
  /** Description of the error. */
  description: string;
  /** Additional context, when available. */
  context?: string;
}

/**
 * A reply as the live API sends it: its `error` is Wizmo's error object, where
 * the XSDs declare a list. The client reports either as `WizmoResult.error`.
 */
type Reply<T> = Omit<T, 'error'> & { error?: WizmoErrorDetail | string[] };

// ---------- Response types ----------
import type _ShipmentResponse from './generated/shipmentresponse/Shipmentresponse.ts';
import type _CancelShipmentResponse from './generated/cancelshipmentresponse/Cancelshipmentresponse.ts';
import type _ReturnResponse from './generated/returnresponse/Returnresponse.ts';
import type _ReprintResponse from './generated/reprintresponse/Reprintresponse.ts';
import type _ManifestResponse from './generated/manifestresponse/Manifestresponse.ts';
import type _CancelPalletResponse from './generated/cancelpalletresponse/Cancelpalletresponse.ts';

/** Fields the live API returns on a created shipment that the XSD omits. */
export interface ShipmentResponseExtras {
  /** Alternate (overlabel / final-mile) tracking number. */
  alttracknbr?: string;
  /** Shipment control number. */
  scn?: string;
  /** Carrier sort code, e.g. `Uni-YVR`. */
  sortcode?: string;
  /** ISO 4217 currency code of `rate`. */
  currency?: string;
  /** Total rate charged. */
  rate?: number | string;
  /** Estimated delivery date, `YYYY-MM-DD`. */
  estdeliverydate?: string;
  /** Estimated transit days. */
  deliverydays?: string;
}

export type ShipmentResponse = Reply<_ShipmentResponse> & ShipmentResponseExtras;
export type CancelShipmentResponse = Reply<_CancelShipmentResponse>;
export type ReturnResponse = Reply<_ReturnResponse>;
/**
 * The live API wraps a reprint in `shipmentresponse`, not the documented
 * `reprintresponse`; the client unwraps either.
 */
export type ReprintResponse = Reply<_ReprintResponse>;
export type ManifestResponse = Reply<_ManifestResponse>;
export type CancelPalletResponse = Reply<_CancelPalletResponse>;

// ---------- Manual response overrides ----------
// The generated types for the following shapes don't match the documented JSON
// samples. Hand-curated from docs/api.txt; replace if/when the upstream XSDs
// are corrected.

/** A single tracking event within a `TrackingResponse`. */
export interface TrackingEvent {
  /** Tracking event code (see trackingcode reference in docs). */
  code: string;
  /** Human-readable description of the event. */
  description: string;
  /** ISO 8601 timestamp of the event. */
  eventdate: string;
  /** City where the event was recorded. */
  city?: string;
  /** ISO 3166-1 alpha-2 country code. */
  country?: string;
}

/**
 * Tracking response — list of events for a tracking number. A number Wizmo
 * does not know comes back as `tracknbr` alone (live API; no error).
 */
export interface TrackingResponse {
  /** Tracking number being reported on; the carrier's, whatever was asked for. */
  tracknbr: string;
  /** Carrier, e.g. `UniUni` or `USPS` (live API; not in the docs). */
  carrier?: string;
  /**
   * Customer reference. On an overlabel account the live API returns Wizmo's
   * own `WZ…` id here, and a lookup by the customer reference finds nothing.
   */
  reference?: string;
  /** Tracking events, most recent first; absent for an unknown number. */
  trackingevent?: TrackingEvent[];
}

/** Rate shipment response — pricing breakdown. */
export interface RateShipmentResponse {
  /** ISO 4217 currency code. */
  currency: string;
  /** Pre-tax amount. */
  subtotal: number | string;
  /** Tax amount. */
  tax: number | string;
  /** Total rate (subtotal + tax). */
  rate: number | string;
  /** Estimated delivery date, `YYYY-MM-DD` (live API; not in the docs). */
  estdeliverydate?: string;
  /** Estimated transit days (live API; not in the docs). */
  deliverydays?: string;
  /** Final-mile carrier, e.g. `Uni Uni` (live API; not in the docs). */
  carrier?: string;
  /** Why no rate came back, e.g. `Can not locate cost rates` (live API; reported as `error`). */
  rateerror?: string;
}

/** Pallet creation response. */
export interface PalletResponse {
  /** Optional pallet reference number echoed from the request. */
  reference?: string;
  /** Tracking number assigned to the pallet. */
  tracknbr: string;
  /** Pallet label content. PDF/PNG are base64-encoded; ZPL is raw. */
  label: string;
}

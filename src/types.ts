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

// ---------- Error response ----------
// Observed from the live API: errors come back at the top level (NOT inside the
// matching <op>response wrapper) and always with HTTP 200. Discriminate response
// unions with `'error' in response`.
export interface ErrorResponse {
  /** Human-readable error summary. */
  err: string;
  /** Structured error detail. */
  error: {
    /** Numeric error code (see error code list in docs). */
    code: string;
    /** Description of the error. */
    description: string;
    /** Additional context, when available. */
    context?: string;
  };
  /** Server-side processing time in milliseconds. */
  perfmilli?: string;
}

// ---------- Response types (union with ErrorResponse) ----------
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

export type ShipmentResponse = (_ShipmentResponse & ShipmentResponseExtras) | ErrorResponse;
export type CancelShipmentResponse = _CancelShipmentResponse | ErrorResponse;
export type ReturnResponse = _ReturnResponse | ErrorResponse;
/**
 * The live API wraps a reprint in `shipmentresponse`, not the documented
 * `reprintresponse`; the client unwraps either.
 */
export type ReprintResponse = _ReprintResponse | ErrorResponse;
export type ManifestResponse = _ManifestResponse | ErrorResponse;
export type CancelPalletResponse = _CancelPalletResponse | ErrorResponse;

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

/** Tracking response — list of events for a tracking number. */
interface _TrackingResponse {
  /** Tracking number being reported on. */
  tracknbr: string;
  /** Customer reference, when available. */
  reference?: string;
  /** Tracking events, most recent first. */
  trackingevent: TrackingEvent[];
}
export type TrackingResponse = _TrackingResponse | ErrorResponse;

/** Rate shipment response — pricing breakdown. */
interface _RateShipmentResponse {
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
}
export type RateShipmentResponse = _RateShipmentResponse | ErrorResponse;

/** Pallet creation response. */
interface _PalletResponse {
  /** Optional pallet reference number echoed from the request. */
  reference?: string;
  /** Tracking number assigned to the pallet. */
  tracknbr: string;
  /** Pallet label content. PDF/PNG are base64-encoded; ZPL is raw. */
  label: string;
}
export type PalletResponse = _PalletResponse | ErrorResponse;

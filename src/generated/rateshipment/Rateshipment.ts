import { ServiceType } from './ServiceType.js';

interface Rateshipment {
  /** @maxLength 30 */
  account?: string;
  /** @maxLength 50 */
  service?: ServiceType;
  weight: number | string;
  /** @maxLength 20 */
  postal: string;
  /** @maxLength 2 */
  iso: string;
  /** @maxLength 20 */
  shipperpostal: string;
  /** @maxLength 2 */
  shipperiso: string;
  /** @maxLength 50 */
  province?: string;
  /** @maxLength 50 */
  city?: string;
  /** @maxLength 2 */
  uom: string;
  /** @maxLength 50 */
  shipperprovince?: string;
  /** @maxLength 20 */
  returnpostal?: string;
  /** @maxLength 50 */
  returnprovince?: string;
  /** @maxLength 2 */
  returniso?: string;
  /** @maxLength 1 */
  return?: string;
  /** @maxLength 1 */
  signature?: string;
  /** @maxLength 1 */
  holdforpickup?: string;
  length?: number | string;
  width?: number | string;
  height?: number | string;
  /** @maxLength 2 */
  dimunit?: string;
  shippercity?: string;
}
export default Rateshipment;

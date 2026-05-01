import { ServiceType } from './ServiceType.js';
import { LabelformatType } from './LabelformatType.js';
import { ReturnserviceType } from './ReturnserviceType.js';
import Shipper from './Shipper.js';
import Consignee from './Consignee.js';
import Return from './Return.js';
import Item from './Item.js';
interface Shipment {
  shipper: Shipper;
  consignee: Consignee;
  return?: Return;
  item: Item[];
  /** @maxLength 50 */
  service: ServiceType;
  test?: boolean | "1";
  /** @maxLength 10 */
  labelformat?: LabelformatType;
  /** @maxLength 30 */
  account?: string;
  /** @maxLength 4 */
  originterminal?: string;
  /** @maxLength 40 */
  reference: string;
  /** @maxLength 30 */
  datetime: string;
  /** @maxLength 30 */
  jobnumber?: string;
  /** @maxLength 50 */
  costcentre?: string;
  value: number | string;
  /** @maxLength 3 */
  currency: string;
  /** @maxLength 2 */
  uom: string;
  weight: number | string;
  leaveatdoor?: boolean | "1";
  signature?: boolean | "1";
  donotdropship?: boolean | "1";
  /** @maxLength 2 */
  dimunit?: string;
  length?: number | string;
  width?: number | string;
  height?: number | string;
  insurance?: string;
  insuredvalue?: number | string;
  dangerous?: boolean | "1";
  automanifestdisable?: boolean | "1";
  shipmentgroup?: boolean | "1";
  shipmentgroupitemreference?: string;
  palletcount?: string;
  crossdock?: boolean | "1";
  custsortcode?: string;
  /** @maxLength 40 */
  reference2?: string;
  /** @maxLength 40 */
  ordernumber?: string;
  includereturn?: boolean | "1";
  /** @maxLength 50 */
  returnservice?: ReturnserviceType;
  /** @maxLength 50 */
  iossid?: string;
  /** @maxLength 50 */
  recipienttaxid?: string;
  holdforpickup?: boolean | "1";
  deliverydays?: number;
}
export default Shipment;

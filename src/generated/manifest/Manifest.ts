import Shipment from './Shipment.js';
interface Manifest {
  shipment?: Shipment[];
  /** @maxLength 30 */
  jobnumber: string;
  /** @maxLength 30 */
  datetime: string;
  account?: string;
}
export default Manifest;

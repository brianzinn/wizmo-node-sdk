import Shipment from './Shipment.js';
interface Pallet {
  shipment?: Shipment[];
  reference?: string;
  labelformat?: string;
}
export default Pallet;

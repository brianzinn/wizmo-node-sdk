
interface Shipment {
  /** @maxLength 50 */
  tracknbr: string;
  /** @maxLength 250 */
  palletref?: string;
}
export default Shipment;

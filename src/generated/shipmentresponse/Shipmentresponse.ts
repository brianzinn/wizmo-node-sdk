
interface Shipmentresponse {
  error?: string[];
  /** @maxLength 30 */
  tracknbr: string;
  /** @maxLength 3 */
  labelformat?: string;
  label: string;
  returntracknbr?: string;
  returnlabel?: string;
  service?: string;
  /** @maxLength 50 */
  carrier?: string;
  url?: string;
  /** @maxLength 50 */
  shipmentgroupitemreference?: string;
}
export default Shipmentresponse;

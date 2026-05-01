
interface Consignee {
  /** @maxLength 80 */
  name: string;
  /** @maxLength 80 */
  attention?: string;
  /** @maxLength 80 */
  addr1: string;
  /** @maxLength 80 */
  addr2?: string;
  /** @maxLength 80 */
  addr3?: string;
  /** @maxLength 80 */
  city: string;
  /** @maxLength 50 */
  state?: string;
  /** @maxLength 2 */
  country: string;
  /** @maxLength 20 */
  postal: string;
  /** @maxLength 40 */
  phone?: string;
  /** @maxLength 50 */
  email?: string;
}
export default Consignee;

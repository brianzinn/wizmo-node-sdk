
interface Tracking {
  /** @maxLength 50 */
  tracknbr?: string;
  /** @maxLength 6 */
  type?: string;
  /** @maxLength 30 */
  account?: string;
  deliveredOnly?: string;
  limit?: string;
}
export default Tracking;

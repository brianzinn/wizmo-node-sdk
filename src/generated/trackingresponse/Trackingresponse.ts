
interface Trackingresponse {
  trackingevent?: string[];
  error?: string[];
  /** @maxLength 50 */
  tracknbr: string;
  reference: string;
}
export default Trackingresponse;

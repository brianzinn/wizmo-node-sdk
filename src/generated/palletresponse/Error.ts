
interface Error {
  code: string;
  /** @maxLength 500 */
  description: string;
  /** @maxLength 50 */
  context?: string;
}
export default Error;

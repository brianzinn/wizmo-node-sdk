
interface Item {
  /** @maxLength 100 */
  itemcode?: string;
  /** @maxLength 500 */
  description: string;
  qty: number | string;
  /** @maxLength 25 */
  unit: string;
  value: number | string;
  /** @maxLength 30 */
  hscode?: string;
  /** @maxLength 30 */
  sku?: string;
  /** @maxLength 2 */
  origin?: string;
  /** @maxLength 15 */
  exportreason?: string;
  /** @maxLength 50 */
  itemweight?: string;
  itemweightUom?: string;
  itemManufacturerMid?: string;
  itemManufacturerName?: string;
  itemManufacturerAddr1?: string;
  itemManufacturerAddr2?: string;
  itemManufacturerCity?: string;
  itemManufacturerState?: string;
  itemManufacturerPostalCode?: string;
  itemManufacturerCountry?: string;
  itemManufacturerContact?: string;
  /** @maxLength 50 */
  cusma?: string;
}
export default Item;

export const LabelformatType = {
  /** base64 ZPL Label */
  base64ZPL: "base64ZPL",
  /** Adobe Portable Document Format (PDF) */
  PDF: "PDF",
  /** PNG Label */
  PNG: "PNG",
  /** ZPL 2 Zebra Printing Language */
  ZPL: "ZPL",
} as const;

export type LabelformatType =
  /** base64 ZPL Label */
  | "base64ZPL"
  /** Adobe Portable Document Format (PDF) */
  | "PDF"
  /** PNG Label */
  | "PNG"
  /** ZPL 2 Zebra Printing Language */
  | "ZPL";

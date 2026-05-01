export const ReturnserviceType = {
  /** Wizmo Canada Zone Skip Max KG:30 Origin Country:CA Destination Country:CA */
  canadazoneskipexpress: "canadazoneskipexpress",
  /** Wizmo Canada Postal Expedited Max KG:30 Origin Country:CA Destination Country:CA */
  canadaexpeditedpostal: "canadaexpeditedpostal",
  /** Wizmo Canada Postal Expresspost Max KG:30 Origin Country:CA Destination Country:CA */
  canadaliveexpresspostal: "canadaliveexpresspostal",
  /** Wizmo USPS First-Class Package Service Max KG:0.45 Origin Country:US Destination Country:US */
  firstclasstracked: "firstclasstracked",
  /** Wizmo USPS Priority Mail Max KG:31.75 Origin Country:US Destination Country:US */
  prioritymail: "prioritymail",
} as const;

export type ReturnserviceType =
  /** Wizmo Canada Zone Skip Max KG:30 Origin Country:CA Destination Country:CA */
  | "canadazoneskipexpress"
  /** Wizmo Canada Postal Expedited Max KG:30 Origin Country:CA Destination Country:CA */
  | "canadaexpeditedpostal"
  /** Wizmo Canada Postal Expresspost Max KG:30 Origin Country:CA Destination Country:CA */
  | "canadaliveexpresspostal"
  /** Wizmo USPS First-Class Package Service Max KG:0.45 Origin Country:US Destination Country:US */
  | "firstclasstracked"
  /** Wizmo USPS Priority Mail Max KG:31.75 Origin Country:US Destination Country:US */
  | "prioritymail";

// Compile-time tests against the generated types using JSON examples from
// docs/api.txt (the Wizmo Online Shipping API PDF). This file has no runtime
// assertions — its value is that `yarn typecheck` must succeed. If you change
// the generated types in a way that breaks these samples, the docs and types
// have drifted.

import type {
  Shipment,
  ShipmentResponse,
  CancelShipment,
  CancelShipmentResponse,
  ReturnRequest,
  ReturnResponse,
  Reprint,
  ReprintResponse,
  Manifest,
  ManifestResponse,
  Tracking,
  TrackingResponse,
  RateShipment,
  RateShipmentResponse,
  Pallet,
  PalletResponse,
  CancelPallet,
  CancelPalletResponse,
} from '../src/types.ts';
import { ServiceType, LabelformatType } from '../src/types.ts';

// docs/api.txt:206-256 — return-to-shipper, single shipment, single item.
export const shipmentSample1: Shipment = {
  service: 'wizmointernationalfullytrackedddu',
  test: true,
  account: 'ABC',
  datetime: '2019-06-18T13:04:53.295Z',
  reference: '123-12345',
  value: 10.0,
  currency: 'USD',
  uom: 'kg',
  weight: 0.82,
  originterminal: 'YYZ',
  shipper: {
    name: 'ABC Company',
    attention: 'Robert Dobolina',
    addr1: '123 Main Street',
    addr2: 'Apartment 123',
    city: 'New York',
    state: 'NY',
    country: 'US',
    postal: '3195',
    phone: '212 234 1400',
    email: 'support@wizmo.com',
  },
  consignee: {
    name: 'Eiffel Tower',
    attention: 'Robert Dobolina',
    addr1: 'Champ de Mars',
    addr2: '5 Avenue Anatole',
    city: 'Paris',
    state: '',
    country: 'FR',
    postal: '75007',
    phone: '212 234 1400',
    email: 'support@wizmo.com',
  },
  item: [{ description: 'iPad', qty: 5, unit: 'pc', value: 10.0, origin: 'CN' }],
};

// docs/api.txt:260-315 — multiple items, all numerics as strings.
export const shipmentSample2: Shipment = {
  service: 'wizmointernationalpartiallytrackedddu',
  test: '1',
  account: 'ABC',
  datetime: '2019-06-18T13:04:53.295Z',
  reference: '123-12345',
  value: '260',
  currency: 'USD',
  uom: 'kg',
  weight: '0.82',
  originterminal: 'YYZ',
  shipper: {
    name: 'ABC Company',
    attention: 'Robert Dobolina',
    addr1: '123 Main Street',
    addr2: 'Apartment 123',
    city: 'New York',
    state: 'NY',
    country: 'US',
    postal: '3195',
    phone: '212 234 1400',
    email: 'support@wizmo.com',
  },
  consignee: {
    name: 'Eiffel Tower',
    attention: 'Robert Dobolina',
    addr1: 'Champ de Mars',
    addr2: '5 Avenue Anatole',
    city: 'Paris',
    state: '',
    country: 'FR',
    postal: '75007',
    phone: '212 234 1400',
    email: 'support@wizmo.com',
  },
  item: [
    { description: 'iPad', qty: '5', unit: 'pc', value: '250.00', origin: 'CN' },
    { description: 'iPad Case', qty: '5', unit: 'pc', value: '10.00', origin: 'CN' },
  ],
};

// docs/api.txt:319-414 — multi-shipment array form (shipmentgroup).
export const shipmentSample3: Shipment[] = [
  {
    shipmentgroup: '1',
    shipmentgroupitemreference: 'testref1',
    labelformat: 'ZPL',
    service: 'groundcourierUS',
    originterminal: 'YVR',
    account: 'ABC',
    reference: 'testSG1.007',
    datetime: '2020-06-05 23:39:07.0000',
    value: '250.0',
    currency: 'USD',
    uom: 'LB',
    weight: '2.0',
    length: '14.0',
    width: '11.0',
    height: '3.0',
    shipper: {
      name: 'ABC Account',
      addr1: '125 Main St',
      city: 'BLAINE',
      state: 'WA',
      country: 'US',
      postal: '98230',
      phone: '123456789',
    },
    consignee: {
      name: 'TEST',
      addr1: '1583 Test RD',
      city: 'DACULA',
      state: 'GA',
      country: 'US',
      postal: '30019',
      phone: '123456789',
    },
    item: [{ description: 'iPad', qty: '5', unit: 'pc', value: '250.00', origin: 'CN' }],
  },
];

// Same as shipmentSample3 but using the const enum forms (ServiceType.X, LabelformatType.X)
// instead of bare string literals. Demonstrates that both forms are valid against the same type.
export const shipmentSample3Enum: Shipment[] = [
  {
    shipmentgroup: '1',
    shipmentgroupitemreference: 'testref1',
    labelformat: LabelformatType.ZPL,
    service: ServiceType.groundcourierUS,
    originterminal: 'YVR',
    account: 'ABC',
    reference: 'testSG1.007',
    datetime: '2020-06-05 23:39:07.0000',
    value: '250.0',
    currency: 'USD',
    uom: 'LB',
    weight: '2.0',
    length: '14.0',
    width: '11.0',
    height: '3.0',
    shipper: {
      name: 'ABC Account',
      addr1: '125 Main St',
      city: 'BLAINE',
      state: 'WA',
      country: 'US',
      postal: '98230',
      phone: '123456789',
    },
    consignee: {
      name: 'TEST',
      addr1: '1583 Test RD',
      city: 'DACULA',
      state: 'GA',
      country: 'US',
      postal: '30019',
      phone: '123456789',
    },
    item: [{ description: 'iPad', qty: '5', unit: 'pc', value: '250.00', origin: 'CN' }],
  },
];

// docs/api.txt:731-737
export const shipmentResponseSample: ShipmentResponse = {
  tracknbr: '1234567',
  label: '^XA^CF,0,0,0^PR12^MD30^PW800^POI^CI13^LH0,20\n^FO12...Value Truncated',
};

// Live API (not in the docs): the fields an overlabel shipment comes back with.
export const shipmentResponseLive: ShipmentResponse = {
  tracknbr: '9238290416422800050492',
  labelformat: 'ZPL',
  scn: '261127009203',
  url: 'https://tools.usps.com/go/TrackConfirmAction?qtc_tLabels1=9238290416422800050492',
  carrier: 'USPS',
  sortcode: '',
  label: '^XA^FDWZ00000001071508^FS^XZ',
  alttracknbr: 'WZ00000001071508',
};

// docs/api.txt:741-760 — multi-shipment response.
export const shipmentResponseMulti: ShipmentResponse[] = [
  {
    tracknbr: '794611584573',
    label: '^XA^CF,0,0,0^PR12^MD30^PW800^POI^CI13^LH0,20\n^FO12...Value Truncated',
    shipmentgroupitemreference: 'ref1',
  },
  {
    tracknbr: '794611584610',
    label: '^XA^CF,0,0,0^PR12^MD30^PW800^POI^CI13^LH0,20\n^FO12...Value Truncated',
    shipmentgroupitemreference: 'ref2',
  },
];

// docs/api.txt:845-851
export const cancelShipmentSample: CancelShipment = {
  tracknbr: '1234567890',
  account: 'ABC',
};

// docs/api.txt:875-881
export const cancelShipmentResponseSample: CancelShipmentResponse = {
  tracknbr: '1234567890',
  status: 'Success',
};

// docs/api.txt:914-919
export const returnSample: ReturnRequest = {
  tracknbr: '1234567890',
};

// docs/api.txt:930-936
export const returnResponseSample: ReturnResponse = {
  tracknbr: '1234567890',
  status: 'Success',
};

// docs/api.txt:973-978
export const reprintSample: Reprint = {
  tracknbr: '1234567890',
};

// docs/api.txt:999-1005
export const reprintResponseSample: ReprintResponse = {
  tracknbr: '1234567890',
  label: 'XlhBDQpeUE9ODQpeUFJDDQpeTEgwLDBeRlMNCl5MTDEyMTgNCl...Value Truncated',
};

// docs/api.txt:1043-1051
export const manifestSample1: Manifest = {
  jobnumber: '12345',
  datetime: '2019-06-18T13:04:53.295Z',
};

// docs/api.txt:1055-1075 — manifest with shipment list.
export const manifestSample2: Manifest = {
  jobnumber: '12345',
  datetime: '2017-07-18T13:04:53.295Z',
  shipment: [{ tracknbr: 'T1' }, { tracknbr: 'T2' }, { tracknbr: 'T3' }],
};

// docs/api.txt:1123-1132
export const manifestResponseSample: ManifestResponse = {
  jobnumber: '12345',
  manifestpdf: 'JVBERi0xLjUNJeLjz9MNCjcgMCBvYmoNPDwvTGluZWFyaXplZC...Value Truncated',
};

// docs/api.txt:1167-1174
export const trackingSample1: Tracking = {
  type: 'new',
  account: 'ABC',
};

// docs/api.txt:1179-1187
export const trackingSample2: Tracking = {
  tracknbr: '1234567890',
};

// docs/api.txt:1239-1305 — tracking response with multiple events.
export const trackingResponseSample: TrackingResponse[] = [
  {
    tracknbr: '1234567890',
    trackingevent: [
      {
        code: '510',
        description: 'Parcel Delivered',
        eventdate: '2019-04-03T10:20',
        city: 'New York, NY',
        country: 'US',
      },
      {
        code: '100',
        description: 'Shipment Data Received',
        eventdate: '2019-04-01T09:28',
        city: 'Toronto',
        country: 'CA',
      },
    ],
  },
];

// docs/api.txt:1462-1476
export const rateShipmentSample: RateShipment = {
  service: 'canadaexpeditedpostal',
  account: 'ABC',
  weight: '1',
  uom: 'kg',
  iso: 'CA',
  province: 'ON',
  postal: 'L4B0C1',
  shipperiso: 'CA',
  shipperprovince: 'ON',
  shipperpostal: 'M5B1G7',
};

// Live API: delivery estimate and carrier beyond the documented fields.
export const rateShipmentResponseLive: RateShipmentResponse = {
  currency: 'USD',
  estdeliverydate: '2026-12-02',
  deliverydays: '5',
  subtotal: 11.09,
  tax: 0,
  rate: 11.09,
  carrier: 'Uni Uni',
};

// docs/api.txt:1535-1543
export const rateShipmentResponseSample: RateShipmentResponse = {
  currency: 'CAD',
  subtotal: 11.38,
  tax: 1.48,
  rate: 12.86,
};

// docs/api.txt:1561-1575
export const palletSample: Pallet = {
  reference: 'testP123',
  labelformat: 'PDF',
  shipment: [{ tracknbr: 'T-1234' }, { tracknbr: 'T-2345' }],
};

// docs/api.txt:1607-1614
export const palletResponseSample: PalletResponse = {
  reference: 'testP123',
  tracknbr: '3mjzxQI0z02qdAWg968pnA',
  label: 'JVBERi0xLjQKJdP0zOEKMSAwIG9iago8PAovQ3JlYXRpb25EYX...Value Truncated',
};

// docs/api.txt:1653-1658
export const cancelPalletSample: CancelPallet = {
  tracknbr: 'T-1234',
};

// docs/api.txt:1684-1690
export const cancelPalletResponseSample: CancelPalletResponse = {
  tracknbr: '1234567890',
  status: 'Success',
};

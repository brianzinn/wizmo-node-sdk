import dotenv from 'dotenv';
import { strict as assert } from 'node:assert';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import Wizmo from '../src/index.ts';

describe('Wizmo (live API)', () => {
  dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '.env') });

  const createClient = () => {
    const username = process.env.WIZMO_USERNAME;
    const password = process.env.WIZMO_PASSWORD;
    if (!username || !password) {
      assert.fail('WIZMO_USERNAME / WIZMO_PASSWORD not set in environment');
    }

    const client = Wizmo({ username, password, debug: true });
    return client;
  }

  it.only('returns either a tracking response or a structured error', async () => {
    const client = createClient();
    const trackingNumber = 'U900000000858083';
    const trackingResponse = await client.getTracking({ tracknbr: trackingNumber});

    assert.ok(trackingResponse, 'expected a response from the API');
    if ('error' in trackingResponse) {
      assert.equal(typeof trackingResponse.error.code, 'string');
      assert.equal(typeof trackingResponse.error.description, 'string');
    } else if (Array.isArray(trackingResponse)) {
      for (const item of trackingResponse) {
        if (!('error' in item)) {
          assert.strictEqual(item.tracknbr, trackingNumber, 'expecting matching tracking number');
        }
      }
    } else {
      assert.strictEqual(trackingResponse.tracknbr, trackingNumber, 'expecting matching tracking number');
      console.log('Tracking events:');
      for(const trackEvt of trackingResponse.trackingevent) {
        console.log(` > ${trackEvt.description}`);
      }
    }
  });

  it('create shipment and manifest', async () => {
    const client = createClient();

    const items = [{
      description: 'Optical Goods',
      qty: 1,
      unit: 'pc',
      value: 1.25,
      hscode: '',
      origin: 'US'
    }]

    const createShipmentResponse = await client.createShipment({
      labelformat: "ZPL",
      service: 'canadazoneskipexpress',
      originterminal: 'YVR',
      account: "1263",
      reference: "123456",
      datetime: "2026-05-05T01:04:53.295Z",
      value: 100,
      currency: 'CAD',
      uom: 'lb',
      weight: 1,
      length: 0.25,
      width: 0.25,
      height: 0.1,
      shipper: {
        name: "Company",
        addr1: '2955 Hebb Ave',
        addr2: '',
        city: 'Vancouver',
        state: 'BC',
        country: 'CA',
        postal: 'V5M 4Y2',
        phone: '1-833-487-5487'
      },
      consignee: {
        name: 'Test Person',
        addr1: '212 SANTANA BAY NW',
        addr2: '',
        city: 'Calgary',
        state: 'AB',
        country: 'CA',
        postal: 'T3K 3N4',
        phone: '(403) 723-3692',
        email: 'testperson@gmail.com'
      },
      "item": items
    })

    console.error(createShipmentResponse);

    // [ ] currency: "CAD",
    // [ ] rate: "7.60",
    // [✓] service: "UniUni YVR",
    // [✓] carrier: "UniUni",
    // [ ] estdeliverydate: "2026-05-05",
    // [ ] deliverydays: "1",
    // [✓] tracknbr: "U900000000858083",
    // [✓] labelformat: "ZPL",
    // [ ] scn: "260504518723",
    // [✓] url: "https://www.uniuni.com/tracking/?no=U900000000858083",
    // [ ] sortcode: "Uni-YVR",
    // [✓] label: '',

    // optional and not in response
    // 'error', 'returnlabel', 'returntracknbr', 'shipmentgroupitemreference
    if ('error' in createShipmentResponse) {
      if (Array.isArray(createShipmentResponse.error)) {
        assert.fail(`ERROR: ${createShipmentResponse.error.join('|')}`)
      } else {
        assert.fail(`${createShipmentResponse.error?.code} - ${createShipmentResponse.error?.description}`);
      }
    }

    if ('scn' in createShipmentResponse) {
      console.log(`Found Shipment Control Number: ${createShipmentResponse.scn}`)
    }

    const createManifestResponse = await client.createManifest({
      "jobnumber": "12345",
      "datetime": "2026-05-05T01:04:53.295Z",
      "shipment": [
        {
          "tracknbr": createShipmentResponse.tracknbr
        }
      ]
    })

    console.log('created manifest', createManifestResponse);

    assert.ok(createManifestResponse, 'expected a response from the API');
    if ('error' in createManifestResponse) {
      if (Array.isArray(createManifestResponse.error)) {
        assert.fail(createManifestResponse.error.join('|'));
      } else {
        assert.fail(createManifestResponse.error?.description);
      }
    }

    assert.strictEqual(createManifestResponse.jobnumber, '12345');
    const pdfBase64 = createManifestResponse.manifestpdf;
    if (pdfBase64) {
      const pdfPath = join(dirname(fileURLToPath(import.meta.url)), `manifest-${createManifestResponse.jobnumber}.pdf`);
      assert.ok(!existsSync(pdfPath), `manifest pdf already exists at ${pdfPath}`);
      writeFileSync(pdfPath, Buffer.from(pdfBase64, 'base64'));
      console.log(`wrote manifest pdf to ${pdfPath}`);
    }
  });

  it('create shipment and manifest', async () => {
    const client = createClient();
    const rateResponse = await client.rateShipment({
      service: "canadazoneskipexpress",
      account: '1263',
      weight: 1,
      length: 0.25,
      width: 0.25,
      height: 0.1,
      uom: 'lb',
      iso: 'CA',
      province: 'ON',
      city: 'Toronto',
      postal: 'M5B1G7',
      shipperiso: 'CA',
      shipperprovince: 'BC',
      shipperpostal: 'V5M 3M4'
    })

    console.log('response', rateResponse);
    if ('error' in rateResponse) {
      assert.fail(`${rateResponse.error.code} - ${rateResponse.error.description}`)
    }

    // currency: "CAD",
    // subtotal: 7.29,
    // tax: 0.95,
    // rate: 8.24,
    // estdeliverydate: "2026-05-06",
    // deliverydays: "2",
    // carrier: "Uni Uni",

    assert.strictEqual('CAD', rateResponse.currency);
    assert.strictEqual(8.24, rateResponse.rate);
    assert.strictEqual(0.95, rateResponse.tax);
    assert.strictEqual(7.29, rateResponse.subtotal);
  })
});

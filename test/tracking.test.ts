import dotenv from 'dotenv';
import { strict as assert } from 'node:assert';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it, type TestContext } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import Wizmo from '../src/index.ts';

describe('Wizmo (live API)', () => {
  dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '.env') });

  /** The live client, or undefined with the test skipped when no login is set. */
  const createClient = (t: TestContext) => {
    const username = process.env.WIZMO_USERNAME;
    const password = process.env.WIZMO_PASSWORD;
    if (!username || !password) {
      t.skip('WIZMO_USERNAME / WIZMO_PASSWORD not set in test/.env');
      return undefined;
    }
    return Wizmo({ username, password, debug: true });
  };

  it('returns either a tracking response or a structured error', async (t) => {
    const client = createClient(t);
    if (!client) return;
    const trackingNumber = 'U900000000858083';
    const { reply, error } = await client.getTracking({ tracknbr: trackingNumber });

    if (error !== undefined) {
      assert.equal(typeof error, 'string');
      return;
    }
    assert.ok(reply, 'expected a reply from the API');
    for (const item of Array.isArray(reply) ? reply : [reply]) {
      assert.strictEqual(item.tracknbr, trackingNumber, 'expecting matching tracking number');
      for (const trackEvt of item.trackingevent ?? []) {
        console.log(` > ${trackEvt.description}`);
      }
    }
  });

  for (const login of ['DEFAULT', 'OVERLABEL']) {
    it(`looks up the references in WIZMO_${login}_LOOKUP_REFERENCES`, async (t) => {
      const env = (name: string) => process.env[`WIZMO_${login}_${name}`];
      const username = env('USERNAME');
      const password = env('PASSWORD');
      const references = (env('LOOKUP_REFERENCES') ?? '')
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean);
      if (!username || !password || references.length === 0) {
        t.skip(`WIZMO_${login}_USERNAME, _PASSWORD or _LOOKUP_REFERENCES not set`);
        return;
      }
      const client = Wizmo({ username, password, debug: true });
      for (const [i, tracknbr] of references.entries()) {
        // Wizmo throttles single-parcel tracking calls sent back to back.
        if (i > 0) await sleep(2000);
        const { status, reply, error } = await client.getTracking({
          tracknbr,
          account: env('ACCOUNT'),
        });
        console.log(`${tracknbr}: ${status} ${error ?? JSON.stringify(reply)}`);
      }
    });
  }

  // Books a real shipment and closes a manifest: remove `.skip` to run it.
  it.skip('create shipment and manifest', async (t) => {
    const client = createClient(t);
    if (!client) return;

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
    assert.equal(createShipmentResponse.error, undefined, createShipmentResponse.error);
    const shipment = createShipmentResponse.reply;
    assert.ok(shipment, `no shipment reply (${createShipmentResponse.status})`);
    console.log(`Found Shipment Control Number: ${shipment.scn}`);

    const createManifestResponse = await client.createManifest({
      "jobnumber": "12345",
      "datetime": "2026-05-05T01:04:53.295Z",
      "shipment": [
        {
          "tracknbr": shipment.tracknbr
        }
      ]
    })

    console.log('created manifest', createManifestResponse);

    assert.equal(createManifestResponse.error, undefined, createManifestResponse.error);
    const manifest = createManifestResponse.reply;
    assert.ok(manifest, `no manifest reply (${createManifestResponse.status})`);
    assert.strictEqual(manifest.jobnumber, '12345');
    const pdfBase64 = manifest.manifestpdf;
    if (pdfBase64) {
      const pdfPath = join(dirname(fileURLToPath(import.meta.url)), `manifest-${manifest.jobnumber}.pdf`);
      assert.ok(!existsSync(pdfPath), `manifest pdf already exists at ${pdfPath}`);
      writeFileSync(pdfPath, Buffer.from(pdfBase64, 'base64'));
      console.log(`wrote manifest pdf to ${pdfPath}`);
    }
  });

  it('rates a shipment', async (t) => {
    const client = createClient(t);
    if (!client) return;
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
    assert.equal(rateResponse.error, undefined, rateResponse.error);
    const rate = rateResponse.reply;
    assert.ok(rate, `no rate reply (${rateResponse.status})`);

    // currency: "CAD",
    // subtotal: 7.29,
    // tax: 0.95,
    // rate: 8.24,
    // estdeliverydate: "2026-05-06",
    // deliverydays: "2",
    // carrier: "Uni Uni",

    assert.strictEqual('CAD', rate.currency);
    assert.strictEqual(8.24, rate.rate);
    assert.strictEqual(0.95, rate.tax);
    assert.strictEqual(7.29, rate.subtotal);
  })
});

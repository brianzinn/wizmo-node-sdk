import { strict as assert } from 'node:assert';
import { afterEach, describe, it } from 'node:test';
import Wizmo, { LabelformatType, ServiceType, type Shipment } from '../src/index.ts';

const realFetch = globalThis.fetch;

const replyWith = (text: string, status = 200) => {
  const sent: unknown[] = [];
  globalThis.fetch = (async (_url: string, init?: RequestInit) => {
    sent.push(JSON.parse(String(init?.body)));
    return new Response(text, { status });
  }) as typeof fetch;
  return sent;
};

const replyWithJson = (body: unknown, status = 200) => replyWith(JSON.stringify(body), status);

describe('Wizmo client (offline)', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  const client = () => Wizmo({ username: 'u', password: 'p' });

  it('unwraps a reprint from shipmentresponse, as the live API sends it', async () => {
    const body = { perfmilli: '814', shipmentresponse: { tracknbr: 'T1', label: '^XA^XZ' } };
    const sent = replyWithJson(body);

    const result = await client().reprintLabel({ tracknbr: 'T1' });

    assert.deepEqual(sent, [{ reprint: { tracknbr: 'T1' } }]);
    assert.deepEqual(result, {
      status: 200,
      text: JSON.stringify(body),
      reply: { tracknbr: 'T1', label: '^XA^XZ' },
      error: undefined,
      code: undefined,
    });
  });

  it('unwraps a reprint from the documented reprintresponse', async () => {
    replyWithJson({ reprintresponse: { tracknbr: 'T1', label: '^XA^XZ' } });

    const { reply } = await client().reprintLabel({ tracknbr: 'T1' });

    assert.deepEqual(reply, { tracknbr: 'T1', label: '^XA^XZ' });
  });

  it("prefers the operation's own envelope when several are present", async () => {
    replyWithJson({
      cancelshipmentresponse: { tracknbr: 'T1', status: 'Success' },
      shipmentresponse: { tracknbr: 'other', label: '' },
    });

    const { reply } = await client().cancelShipment({ tracknbr: 'T1' });

    assert.deepEqual(reply, { tracknbr: 'T1', status: 'Success' });
  });

  it('reports a top-level refusal with its context, and no reply', async () => {
    // A live rate refusal, as Wizmo sent it: no `err`, HTTP 200.
    replyWithJson({
      error: {
        code: '127',
        description: 'No routing found for this shipment',
        context: 'Account rate is undefined for this account!',
      },
    });

    const { reply, error, code, status } = await client().rateShipment({
      service: 'asendia_canada_intra_ddp',
      weight: 1.23,
      uom: 'lb',
      iso: 'CA',
      postal: 'L6P3M2',
      shipperiso: 'CA',
      shipperpostal: 'V5M4Y2',
    });

    assert.equal(status, 200);
    assert.equal(reply, undefined);
    assert.equal(
      error,
      'No routing found for this shipment (Account rate is undefined for this account!)',
    );
    assert.equal(code, '127');
  });

  it('reports a refusal without context by its description', async () => {
    replyWithJson({ error: { code: '404', description: 'Not found' } });

    const { error, code } = await client().reprintLabel({ tracknbr: 'T1' });

    assert.equal(error, 'Not found');
    assert.equal(code, '404');
  });

  const shipment: Shipment = {
    labelformat: LabelformatType.ZPL,
    service: ServiceType.canadazoneskipexpress,
    account: 'A',
    reference: 'R1',
    datetime: '2026-11-26 16:38:29Z',
    value: 10,
    currency: 'USD',
    uom: 'lb',
    weight: 0.46,
    shipper: { name: 'S', addr1: '1', city: 'C', state: 'BC', country: 'CA', postal: 'V5M4Y2' },
    consignee: { name: 'N', addr1: '2', city: 'C', state: 'ON', country: 'CA', postal: 'M5V0W9' },
    item: [],
  };

  it("reports Wizmo's own refusal of a label buy by its code, as a live buy sends it", async () => {
    replyWithJson({
      err: 'Error Creating Shipment: Invalid Shipment. Error Details: Undeliverable Area!',
      error: { code: '103', context: 'Undeliverable Area!', description: 'Invalid Shipment' },
      perfmilli: '825',
    });

    const { reply, error, code } = await client().createShipment(shipment);

    assert.equal(reply, undefined);
    assert.equal(error, 'Invalid Shipment (Undeliverable Area!)');
    assert.equal(code, '103');
  });

  it('reports a carrier failure passed on in a label buy as 999, as a live buy sends it', async () => {
    const description =
      'An unexpected error has occurred, the API support team has been notified.: Error creating shipment. Error Code: 504. Message: External service timed out.';
    replyWithJson({
      err: `Error Creating Shipment: ${description}`,
      perfmilli: '30722',
      shipmentresponse: { error: { code: '999', description } },
    });

    const { error, code } = await client().createShipment(shipment);

    assert.equal(error, description);
    assert.equal(code, '999');
  });

  const rate = {
    service: 'uniuniyyz',
    weight: 1.23,
    uom: 'lb',
    iso: 'CA',
    postal: 'L7P0B9',
    shipperiso: 'CA',
    shipperpostal: 'V5M4Y2',
  } as const;

  it('reports an error object inside the reply, as a live rate sends it', async () => {
    replyWithJson({
      rateshipmentresponse: {
        error: {
          code: '999',
          description:
            'An unexpected error has occurred, the API support team has been notified.: Zone not found.',
        },
      },
    });

    const { error, code } = await client().rateShipment(rate);

    assert.equal(
      error,
      'An unexpected error has occurred, the API support team has been notified.: Zone not found.',
    );
    assert.equal(code, '999');
  });

  it("reports a rate's rateerror, as a live rate sends it", async () => {
    replyWithJson({
      rateshipmentresponse: { currency: 'CAD', rateerror: 'Can not locate cost rates' },
    });

    const { reply, error, code } = await client().rateShipment(rate);

    assert.equal(reply?.currency, 'CAD');
    assert.equal(error, 'Can not locate cost rates');
    assert.equal(code, undefined);
  });

  it('reports an error list inside the reply, keeping the reply', async () => {
    replyWithJson({
      cancelshipmentresponse: {
        tracknbr: 'T1',
        error: ['Already shipped', { code: '9', description: 'Late', context: 'manifest closed' }],
      },
    });

    const { reply, error, code } = await client().cancelShipment({ tracknbr: 'T1' });

    assert.equal(reply?.tracknbr, 'T1');
    assert.equal(error, 'Already shipped; Late (manifest closed)');
    assert.equal(code, undefined);
  });

  it('takes an empty error list as success', async () => {
    replyWithJson({ cancelshipmentresponse: { tracknbr: 'T1', status: 'Success', error: [] } });

    const { error } = await client().cancelShipment({ tracknbr: 'T1' });

    assert.equal(error, undefined);
  });

  it('reports a top-level err sent alone, as a live tracking limit sends it', async () => {
    const err =
      "Volume limit for the tracking service has been exceeded. Please review the updated API documentation for the type='new' field to download all new events for your account.";
    replyWithJson({ err, perfmilli: '6' });

    const { reply, error, code } = await client().getTracking({ tracknbr: 'T1' });

    assert.equal(reply, undefined);
    assert.equal(error, err);
    assert.equal(code, undefined);
  });

  it('keeps the status and text of a reply that is not JSON', async () => {
    replyWith('<html>502 Bad Gateway</html>', 502);

    const result = await client().reprintLabel({ tracknbr: 'T1' });

    assert.deepEqual(result, {
      status: 502,
      text: '<html>502 Bad Gateway</html>',
    });
  });

  for (const empty of [[], null]) {
    it(`keeps a booked reply beside a top-level error of ${JSON.stringify(empty)}`, async () => {
      replyWithJson({ error: empty, shipmentresponse: { tracknbr: 'T1', label: '^XA^XZ' } });

      const { reply, error } = await client().createShipment(shipment);

      assert.equal(reply?.tracknbr, 'T1');
      assert.equal(error, undefined);
    });
  }

  it('does not take an err beside a good reply as an error', async () => {
    replyWithJson({
      err: 'Warning: address corrected',
      shipmentresponse: { tracknbr: 'T1', label: '^XA^XZ' },
    });

    const { reply, error } = await client().createShipment(shipment);

    assert.equal(reply?.tracknbr, 'T1');
    assert.equal(error, undefined);
  });

  it('reports a numeric code as text', async () => {
    replyWithJson({ error: { code: 103, description: 'Invalid Shipment' } });

    const { code } = await client().createShipment(shipment);

    assert.equal(code, '103');
  });

  it('keeps the status of a 5xx that carries an error, for the caller to read first', async () => {
    replyWithJson({ err: 'x', error: { code: '999', description: 'Internal error' } }, 500);

    const { status, reply, error } = await client().createShipment(shipment);

    assert.equal(status, 500);
    assert.equal(reply, undefined);
    assert.equal(error, 'Internal error');
  });

  it('leaves the errors of a batch in its items', async () => {
    const items = [{ error: { code: '103', description: 'Invalid Shipment' } }];
    replyWithJson({ shipmentresponse: items });

    const { reply, error } = await client().createShipment([shipment]);

    assert.deepEqual(reply, items);
    assert.equal(error, undefined);
  });

  it('passes the signal to the request, and rejects when it is cancelled', async () => {
    let seen: AbortSignal | null | undefined;
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      seen = init?.signal;
      seen?.throwIfAborted();
      return new Response('{}');
    }) as typeof fetch;
    const signal = AbortSignal.abort();

    await assert.rejects(() => client().createShipment(shipment, { signal }), {
      name: 'AbortError',
    });
    assert.equal(seen, signal);
  });
});

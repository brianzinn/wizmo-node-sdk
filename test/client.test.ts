import { strict as assert } from 'node:assert';
import { afterEach, describe, it } from 'node:test';
import Wizmo from '../src/index.ts';

const realFetch = globalThis.fetch;

const replyWith = (body: unknown) => {
  const sent: unknown[] = [];
  globalThis.fetch = (async (_url: string, init?: RequestInit) => {
    sent.push(JSON.parse(String(init?.body)));
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;
  return sent;
};

describe('Wizmo client (offline)', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  const client = () => Wizmo({ username: 'u', password: 'p' });

  it('unwraps a reprint from shipmentresponse, as the live API sends it', async () => {
    const sent = replyWith({
      perfmilli: '814',
      shipmentresponse: { tracknbr: 'T1', label: '^XA^XZ' },
    });

    const reply = await client().reprintLabel({ tracknbr: 'T1' });

    assert.deepEqual(sent, [{ reprint: { tracknbr: 'T1' } }]);
    assert.deepEqual(reply, { tracknbr: 'T1', label: '^XA^XZ' });
  });

  it('unwraps a reprint from the documented reprintresponse', async () => {
    replyWith({ reprintresponse: { tracknbr: 'T1', label: '^XA^XZ' } });

    const reply = await client().reprintLabel({ tracknbr: 'T1' });

    assert.deepEqual(reply, { tracknbr: 'T1', label: '^XA^XZ' });
  });

  it("prefers the operation's own envelope when several are present", async () => {
    replyWith({
      cancelshipmentresponse: { tracknbr: 'T1', status: 'Success' },
      shipmentresponse: { tracknbr: 'other', label: '' },
    });

    const reply = await client().cancelShipment({ tracknbr: 'T1' });

    assert.deepEqual(reply, { tracknbr: 'T1', status: 'Success' });
  });

  it('returns a top-level error as is', async () => {
    const error = { err: 'bad', error: { code: '404', description: 'Not found' } };
    replyWith(error);

    const reply = await client().reprintLabel({ tracknbr: 'T1' });

    assert.deepEqual(reply, error);
  });
});

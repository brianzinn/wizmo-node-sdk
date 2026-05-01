import dotenv from 'dotenv';
import { strict as assert } from 'node:assert';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import Wizmo from '../src/index.ts';

describe('Wizmo.getTracking (live API)', () => {
  dotenv.config({ path: join(dirname(fileURLToPath(import.meta.url)), '.env') });

  it('returns either a tracking response or a structured error', async () => {
    const username = process.env.WIZMO_USERNAME;
    const password = process.env.WIZMO_PASSWORD;
    if (!username || !password) {
      assert.fail('WIZMO_USERNAME / WIZMO_PASSWORD not set in environment');
    }

    const client = Wizmo({ username, password, debug: true });
    const response = await client.getTracking({ tracknbr: 'X' });

    assert.ok(response, 'expected a response from the API');
    if ('error' in response) {
      assert.equal(typeof response.error.code, 'string');
      assert.equal(typeof response.error.description, 'string');
    } else if (Array.isArray(response)) {
      for (const item of response) {
        if (!('error' in item)) assert.equal(typeof item.tracknbr, 'string');
      }
    } else {
      assert.equal(typeof response.tracknbr, 'string');
    }
  });
});

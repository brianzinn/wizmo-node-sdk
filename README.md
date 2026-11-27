# Wizmo Node SDK

Simple package to make calls to the [Wizmo Online Shipping API](https://portal.shipwizmo.com/) with TypeScript typings.

Wizmo is now Broad Reach: Broad Reach documents this API as its **Wizmo-Legacy API** (a tab of the [Broad Reach API docs](https://helios-client.brdrch.com/api-docs)), and the same Wizmo logins work against Broad Reach's newer Shipping API. This SDK covers the Wizmo-Legacy API at `https://portal.shipwizmo.com/api` only.

<div align="center">
 <a href="https://www.npmjs.com/package/wizmo-node-sdk">
  <img alt="Weekly downloads" src="https://badgen.net/npm/dw/wizmo-node-sdk?color=blue" />
 </a>
</div>

## Installation

```bash
npm install wizmo-node-sdk
```

## Usage

```typescript
import Wizmo from 'wizmo-node-sdk';

const client = Wizmo({ username: 'x', password: 'y' });

const { reply, error, code, status, text } = await client.getTracking({ tracknbr: '123' });
if (status >= 500 || (!reply && !error)) {
  // No clear answer (a 5xx, a gateway's page, an empty body): it may or may not have taken effect.
  console.error(`Wizmo responded ${status}: ${text}`);
} else if (error) {
  // Wizmo answered and complained; `code` (e.g. '103', '999') when it gave one.
  console.error(code, error);
} else {
  console.log(reply);
}
```

Every method resolves with a `WizmoResult`: the HTTP `status`, the reply `text` as received, the unwrapped `reply` and Wizmo's `error` as `description (context)` (a top-level error, an error inside the reply, a rate's `rateerror`, or a top-level `err` sent alone, such as the tracking volume limit). Only a network failure or a cancelled `signal` rejects.

- **`status` first**: Wizmo answers its own refusals with 200. A 5xx is no clear answer even when its body carries an `error`, so do not read it as a refusal.
- **`error` set**: Wizmo answered and complained. Check it before `reply`: a rate's `rateerror` and an error inside the reply come with a `reply`.
- **`code`**: the `code` from Wizmo's error object (`{"error": {"code": "103", "description": "…"}}`, at the top level or inside the reply), copied onto the result so you can branch on it without parsing `text`. A code other than `999` is Wizmo's own verdict (e.g. `103` Invalid Shipment). `999` means Wizmo passed on a failure from the carrier behind it, and the reason is in `error` (e.g. `Error Code: 504. Message: External service timed out.`). It is unset when Wizmo sent no error object: a `rateerror`, a lone `err` or an error list.
- **Neither `reply` nor `error`**: the reply was not Wizmo's JSON, such as a gateway's 502 page. `status` and `text` say what came back. The call may or may not have taken effect, so a caller that books something should not assume it failed.
- **A batch or a list**: for `createShipment` with a list of shipments, or `getTracking` returning a list, `error` covers the call as a whole. Each item of `reply` carries its own `error`.

Every method takes an optional second argument with a `signal` to cancel the call, which then rejects. Wizmo may already have the request, so treat a cancelled booking as unknown, not failed:

```typescript
await client.createShipment(shipment, { signal: AbortSignal.timeout(30_000) });
```

You need an account at https://portal.shipwizmo.com/ to obtain credentials.

Pass `debug: true` in the options to log each request and reply.

`npm test` runs the offline tests and the live ones in `test/tracking.test.ts`. A live test is skipped unless its login is set in `test/.env` (see `test/.env.example`). The live tests that run are read-only (tracking and a rate). The one that books a real shipment and closes a manifest is `it.skip`; remove the `.skip` to run it.

## Notes

The `xsd/` folder contains the original `.xsd` files, used by [modelina](https://github.com/asyncapi/modelina) to generate the types in `src/generated`. Some `.xsd` files were missing or wrong, so some adjustments were made.

For the most part Wizmo's JSON examples work with the types generated from the `.xsd` files.

The live API differs from the docs and `.xsd` files in places; `src/types.ts` carries those fields as manual overrides so regenerating does not drop them:

- `reprint` answers in `shipmentresponse`, not the documented `reprintresponse`. The client unwraps the operation's own `<op>response`, else the only `*response` key in the reply.
- A created shipment also returns `alttracknbr`, `scn`, `sortcode` and, for some services, `currency`, `rate`, `estdeliverydate` and `deliverydays`.
- A rate also returns `estdeliverydate`, `deliverydays` and `carrier`.
- An `error` inside a reply is an object (`{"code": "999", "description": "…"}`), where the `.xsd` files declare a list of strings.
- Tracking also returns `carrier`. A number Wizmo does not know comes back as `tracknbr` alone, with no events and no error. On an overlabel account `reference` is Wizmo's own `WZ…` id, and a lookup by the customer reference finds nothing.
- A refusal can come as a top-level `err` with no `error` object, still with HTTP 200. Single-parcel tracking is throttled this way well under the documented 60 calls a minute; the client reports the `err` as `error`:

  ```json
  {
    "err": "Volume limit for the tracking service has been exceeded. Please review the updated API documentation for the type='new' field to download all new events for your account.",
    "perfmilli": "6"
  }
  ```

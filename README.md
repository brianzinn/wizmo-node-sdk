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

const response = await client.getTracking({ tracknbr: '123' });
if ('error' in response) {
  console.error(response.error.description);
} else {
  console.log(response);
}
```

You need an account at https://portal.shipwizmo.com/ to obtain credentials.

Pass `debug: true` in the options to log each outgoing request payload.

## Notes

The `xsd/` folder contains the original `.xsd` files, used by [modelina](https://github.com/asyncapi/modelina) to generate the types in `src/generated`. Some `.xsd` files were missing or wrong, so some adjustments were made.

For the most part Wizmo's JSON examples work with the types generated from the `.xsd` files.

The live API differs from the docs and `.xsd` files in places; `src/types.ts` carries those fields as manual overrides so regenerating does not drop them:

- `reprint` answers in `shipmentresponse`, not the documented `reprintresponse`. The client unwraps the operation's own `<op>response`, else the only `*response` key in the reply.
- A created shipment also returns `alttracknbr`, `scn`, `sortcode` and, for some services, `currency`, `rate`, `estdeliverydate` and `deliverydays`.
- A rate also returns `estdeliverydate`, `deliverydays` and `carrier`.

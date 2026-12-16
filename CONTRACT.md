# Orders component

## Purpose and facilities
Accepted offer snapshots, exact single-currency totals and explicit fulfilment transitions. Records are private to the capability and organisation.

Facilities: `orders` (Accepted offer snapshots, exact single-currency totals and explicit fulfilment transitions).

## User inputs
Trusted context, explicit record references and request keys. Secrets never belong in record fields.

## Artefacts and dependencies
`component.json` maps every `implementation/` source into `components/orders/`:

- `implementation/server/index.mjs` -> `components/orders/server/index.mjs`
- `implementation/server/values.mjs` -> `components/orders/server/values.mjs`

Dependencies: none.
`tools.lock.json` pins verification tools: node 26.5. Licence: `Apache-2.0` (`LICENCE`, `NOTICE`).

## Provided interfaces
- `interfaces/orders.json` defines `orders` (com.clodhub/orders) version 1.0.0.

## Required interfaces
- `transactional-state` (com.clodhub/transactional-state) version 1.0.0, supplied by the recipe or application.

## Integration
Inject the required public services at construction. The host authenticates the actor and supplies scoped permissions; request bodies cannot supply trusted context.

## Visual definition and connected examples
`visual/definition.json` maps its ports to the provided and required interfaces. `visual/examples/connected.json` connects the component to an illustrative application consumer. Both image formats and a text description are retained under `visual/output/`.

## Infrastructure
Node 26.5 or later. SQLite uses an ordinary data file; PostgreSQL uses a caller-owned connection pool. Domain services inject transactional state.

## Verification
The package and independent class suites exercise documented domain behaviour. Multi-process and real database checks are recorded separately.

- `node --test tests/web.test.mjs` (web, required-local; tools: node 26.5)

## Scenarios and presentation
Club event registration, appointment allocations and shop collection orders use the same scoped data conventions.

## Updates and removal
Code replacement does not delete runtime data. Export a current-contract snapshot for replacement; historical schema readers are not supplied.

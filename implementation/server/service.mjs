import { randomUUID } from "node:crypto";
import { domain, fail, instant, integer, money, record, shape, text, uniqueRows, validateOutcomes, CapabilityService } from "./values.mjs";
export { CapabilityService } from "./values.mjs";

function lines(input) {
  if (!Array.isArray(input) || !input.length || input.length > 1000) fail("invalid_input");
  let currency, amountMinor = 0;
  const ids = new Set();
  for (const line of input) {
    shape(line, ["itemId", "title", "quantity", "unitPrice"]);
    text(line.itemId); text(line.title); integer(line.quantity, 1, 1000000); money(line.unitPrice);
    integer(line.unitPrice.amountMinor);
    if (ids.has(line.itemId) || currency && currency !== line.unitPrice.currency) fail("invalid_input");
    ids.add(line.itemId);
    currency = line.unitPrice.currency;
    amountMinor = integer(amountMinor + integer(line.unitPrice.amountMinor * line.quantity));
  }
  return { amountMinor, currency };
}

function order(row) {
  shape(row, ["id", "customerId", "lines", "total", "reference", "status", "revision", "createdAt"]);
  text(row.id); text(row.customerId); text(row.reference); integer(row.revision, 1); instant(row.createdAt);
  money(row.total);
  const total = lines(row.lines);
  if (row.total.amountMinor !== total.amountMinor || row.total.currency !== total.currency
      || !ownStatus(row.status) || !({ new: [1], ready: [2], fulfilled: [3], cancelled: [2, 3] }[row.status].includes(row.revision))) fail("invalid_input");
}

export function validateOrderState(state) {
  shape(state, ["orders"]);
  uniqueRows(state.orders, order);
}

export function createOrders({ store, now = () => new Date().toISOString() }) {
  const outcome = ["orders", order, ["customerId", "lines", "total", "reference", "createdAt"], (result, current, request) => {
    if (["fulfilled", "cancelled"].includes(result.status) && result.status !== current.status) fail("invalid_input", "Invalid recorded order state");
    if (request.operation === "create" && result.status !== "new" || request.operation === "transition" && result.status === "new") fail("invalid_input");
  }];
  const data = domain(store, "orders", () => ({ orders: [] }), validateOrderState, null,
    document => validateOutcomes(document, { create: outcome, transition: outcome }));
  const transitions = { new: ["ready", "cancelled"], ready: ["fulfilled", "cancelled"], fulfilled: [], cancelled: [] };
  return new CapabilityService({
    async create(context, requestKey, input) {
      shape(input, ["customerId", "lines", "reference"]);
      text(input.customerId); text(input.reference);
      const total = lines(input.lines);
      return data.change(context, "create", requestKey, input, state => {
        const row = { id: randomUUID(), ...input, total, status: "new", revision: 1, createdAt: instant(now()) };
        state.orders.push(row);
        return row;
      });
    },
    async get(context, id) { return record((await data.read(context)).orders, id); },
    async list(context) { return (await data.read(context)).orders; },
    async transition(context, requestKey, input) {
      shape(input, ["id", "revision", "status"]);
      text(input.id); integer(input.revision, 1);
      if (!ownStatus(input.status)) fail("invalid_input");
      return data.change(context, "transition", requestKey, input, state => {
        const row = record(state.orders, input.id);
        if (row.revision !== input.revision || !transitions[row.status].includes(input.status)) fail("conflict", "Invalid order transition");
        row.status = input.status; row.revision++;
        return row;
      });
    },
    exportAll: data.exportAll, importAll: data.importAll,
  });
}

const ownStatus = value => ["new", "ready", "fulfilled", "cancelled"].includes(value);

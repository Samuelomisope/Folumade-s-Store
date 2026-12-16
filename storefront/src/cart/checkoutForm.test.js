import test from "node:test";
import assert from "node:assert/strict";
import { checkDetails } from "./checkoutForm.js";

const ok = { name: "Folu Ade", email: "a@b.co", phone: "08012345678", address: "12 Oba Adesida Road", city: "Akure", state: "Ondo" };
test("a complete form passes", () => assert.deepEqual(checkDetails(ok), {}));
test("each field is checked", () => {
  assert.deepEqual(Object.keys(checkDetails({})).sort(), ["address", "city", "email", "name", "phone", "state"]);
});
test("phone formats", () => {
  assert.deepEqual(checkDetails({ ...ok, phone: "+2348012345678" }), {});
  assert.deepEqual(checkDetails({ ...ok, phone: "0801 234 5678" }), {});
  assert.ok(checkDetails({ ...ok, phone: "12345" }).phone);
  assert.ok(checkDetails({ ...ok, state: "Narnia" }).state);
});

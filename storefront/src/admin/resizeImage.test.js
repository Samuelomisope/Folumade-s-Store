import test from "node:test";
import assert from "node:assert/strict";
import { fitWithin } from "./resizeImage.js";

test("large photos are scaled down, small ones are left alone", () => {
  assert.deepEqual(fitWithin(4000, 3000), { width: 1600, height: 1200 });
  assert.deepEqual(fitWithin(3000, 4000), { width: 1200, height: 1600 });
  assert.deepEqual(fitWithin(800, 600), { width: 800, height: 600 });
  assert.deepEqual(fitWithin(1, 5000), { width: 1, height: 1600 });
});

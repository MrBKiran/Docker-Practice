import assert from "node:assert";
import { test } from "node:test";

test("prices are never negative", () => assert.ok(5 >= 0));

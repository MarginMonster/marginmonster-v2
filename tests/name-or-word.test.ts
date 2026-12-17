import { test } from "node:test";
import assert from "node:assert/strict";
import { asName } from "../app/lib/take-elements.ts";

test("'a soft hum of a lullaby' is the word; 'Lullaby stands in the corner' is the creature (12-17, Christmas basement, rounds 7 and 8)", () => {
  const t1 = "A soft, tuneless hum of a lullaby drifts up from the dark";
  assert.equal(asName(t1, t1.indexOf("lullaby"), "lullaby", "Lullaby"), false);
  const t2 = "far behind him stands Lullaby, pale, head tilted";
  assert.equal(asName(t2, t2.indexOf("Lullaby"), "Lullaby", "Lullaby"), true);
  const t3 = "Daniel hums a Lullaby under his breath";
  assert.equal(asName(t3, t3.indexOf("Lullaby"), "Lullaby", "Lullaby"), false, "after 'a' it is the word, capital or not");
  // roles and all-caps names are matched as before
  assert.equal(asName("waves at the client", 12, "client", "THE CLIENT"), true);
  assert.equal(asName("mei laughs", 0, "mei", "MEI"), true);
  assert.equal(asName("grey walls", 0, "grey", "Grey"), false);
});

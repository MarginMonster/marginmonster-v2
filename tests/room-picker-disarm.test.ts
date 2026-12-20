import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

// 12-20, found on the live site: a face tapped once (the warning), Done, the picker opened again — one tap on that face threw the
// written script away with no warning. Closing a picker drops the tap that was waiting for its second.
test("closing the cast picker drops the tap that was waiting for its second", () => {
  const page = read("app/routes/web.film.tsx");
  assert.ok(page.includes(`disarm: () => setWipeArm((a) => (a.startsWith("cast:") ? "" : a)),`), "the page's picker can be disarmed — only a cast tap, never another arming");
  const house = read("app/components/film/HorrorHouse.tsx");
  assert.ok(house.includes("useEffect(() => { if (!tray) casting?.disarm?.(); }, [tray]);"), "the house's picker disarms when it closes");
  const rooms = read("app/components/film/FilmRooms.tsx");
  assert.ok(rooms.includes("useEffect(() => { if (open === null) casting.disarm?.(); }, [open]);"), "a plain room's tray disarms when it closes");
  assert.ok(rooms.includes("disarm?: () => void;"));
});

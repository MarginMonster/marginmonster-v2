/* SCRIPT WRITING IS A BACKGROUND JOB — lib/script-jobs.server.ts + components/film/useScriptJob.ts.
 * The owner, 2026-12-18: "Seriously note that we need to do this… we cannot forget about this" (a script was written
 * inside one open web request: a locked phone lost it, and nothing kept fifty scripts from being written at once). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SCRIPTS_PER_SHOP, _resetScriptJobs, cleanTicket, scriptJobState, scriptJobsBusy, scriptSlots, startScriptJob } from "../app/lib/script-jobs.server.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const here = process.cwd();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "script-jobs-"));
const tick = () => new Promise((r) => setTimeout(r, 15));
const held = () => { let open!: (v: unknown) => void; const p = new Promise((r) => { open = r; }); return { p, open }; };
const answer = (o: unknown) => new Response(JSON.stringify(o), { headers: { "Content-Type": "application/json" } });
const fresh = (slots?: string) => { _resetScriptJobs(); process.chdir(tmp); if (slots) process.env.SCRIPT_SLOTS = slots; else delete process.env.SCRIPT_SLOTS; };

test("Start answers with a ticket at once, and the ticket later holds the very answer the request would have returned", async () => {
  fresh();
  const gate = held();
  const id = startScriptJob("shopA", "script", async () => { await gate.p; return answer({ treatment: { title: "The Fern Situation" } }); }, { error: "failed" });
  assert.equal(cleanTicket(id), id, "a ticket is 24 hex characters");
  assert.equal(scriptJobState("shopA", id).state, "writing");
  assert.deepEqual(scriptJobsBusy(), { running: 1, waiting: 0 });
  assert.equal(scriptJobState("shopB", id).state, "none", "another account's ticket tells it nothing");
  assert.equal(scriptJobState("shopA", "../../etc/passwd").state, "none");
  gate.open(null);
  await tick();
  const done = scriptJobState("shopA", id);
  assert.equal(done.state, "done");
  assert.deepEqual(done.payload, { treatment: { title: "The Fern Situation" } });
  assert.deepEqual(scriptJobsBusy(), { running: 0, waiting: 0 });
  process.chdir(here);
});

test("a few at a time, in the order asked", async () => {
  fresh("1");
  assert.equal(scriptSlots({ SCRIPT_SLOTS: "1" }), 1);
  assert.equal(scriptSlots({}), 3);
  assert.equal(scriptSlots({ SCRIPT_SLOTS: "99" }), 8);
  const gates = [held(), held(), held()];
  const order: number[] = [];
  const ids = gates.map((g, i) => startScriptJob(`shop${i}`, "script", async () => { order.push(i); await g.p; return answer({ n: i }); }, { error: "failed" }));
  assert.deepEqual(ids.map((id, i) => scriptJobState(`shop${i}`, id).state), ["writing", "waiting", "waiting"]);
  assert.deepEqual([scriptJobState("shop1", ids[1]).ahead, scriptJobState("shop2", ids[2]).ahead], [1, 2]);
  assert.deepEqual(scriptJobsBusy(), { running: 1, waiting: 2 });
  gates[0].open(null); await tick();
  assert.deepEqual(ids.map((id, i) => scriptJobState(`shop${i}`, id).state), ["done", "writing", "waiting"]);
  gates[1].open(null); await tick();
  gates[2].open(null); await tick();
  assert.deepEqual(order, [0, 1, 2]);
  assert.deepEqual(scriptJobState("shop2", ids[2]).payload, { n: 2 });
  process.chdir(here);
});

test("a script that throws is told as a failure, and the line moves on", async () => {
  fresh("1");
  const a = startScriptJob("shopA", "script", async () => { throw new Error("the writer is down"); }, { error: "Couldn't write that treatment" });
  const b = startScriptJob("shopB", "scenes", async () => answer({ ok: true }), { error: "x" });
  await tick();
  assert.deepEqual([scriptJobState("shopA", a).state, scriptJobState("shopA", a).payload], ["failed", { error: "Couldn't write that treatment" }]);
  assert.equal(scriptJobState("shopB", b).state, "done");
  process.chdir(here);
});

test("one account cannot fill the line: a fourth unfinished ask gets the newest ticket back", async () => {
  fresh("1");
  const gate = held();
  const ids = Array.from({ length: SCRIPTS_PER_SHOP }, () => startScriptJob("shopA", "script", async () => { await gate.p; return answer({}); }, {}));
  assert.equal(new Set(ids).size, SCRIPTS_PER_SHOP);
  const extra = startScriptJob("shopA", "script", async () => answer({}), {});
  assert.ok(ids.includes(extra), "no new work was started");
  assert.equal(scriptJobsBusy().running + scriptJobsBusy().waiting, SCRIPTS_PER_SHOP);
  gate.open(null); await tick(); await tick();
  process.chdir(here);
});

test("a finished script is found again after a restart; an unfinished one is told as lost", async () => {
  fresh();
  const id = startScriptJob("shopA", "script", async () => answer({ treatment: { title: "kept" } }), {});
  await tick();
  const gate = held();
  const mid = startScriptJob("shopA", "script", async () => { await gate.p; return answer({}); }, {});
  _resetScriptJobs(); // the server restarted: nothing in memory, the files remain
  assert.deepEqual([scriptJobState("shopA", id).state, scriptJobState("shopA", id).payload], ["done", { treatment: { title: "kept" } }]);
  assert.equal(scriptJobState("shopA", mid).state, "lost", "the page asks again by itself");
  gate.open(null); await tick();
  process.chdir(here);
});

test("the Movie Maker's Start is written in the background, and a deploy waits for scripts", () => {
  const ui = read("app/routes/web.film.tsx");
  assert.ok(ui.includes('const treatmentFetcher = useScriptJob<{ treatment?: Treatment; error?: string }>("script", '));
  assert.ok(ui.includes("  const sceneSeedsFetcher = useScriptJob<"));
  assert.ok(ui.includes("BOARD_INTENTS.add(SCRIPT_STATE_INTENT);"), "asking after a ticket never reloads the page");
  assert.ok(ui.includes('return json({ script: scriptJobState(shop.id, form.get("id")) });'));
  assert.ok(ui.includes('return json({ scriptJob: startScriptJob(shop.id, "script", write, {'));
  assert.ok(ui.includes('return json({ scriptJob: startScriptJob(shop.id, "scenes", draw, {'));
  assert.ok(ui.includes("    return write();\n  }") && ui.includes("    return draw();\n  }"), "without bg=1 a request is answered as it always was");
  const hook = read("app/components/film/useScriptJob.ts");
  assert.ok(hook.includes('main.submit({ ...fields, bg: "1" }, { method: "post" });'));
  assert.ok(hook.includes("if (last.current && !again.current) { again.current = true;"), "a lost ticket is asked again once");
  assert.ok(hook.includes('if (s.state !== "lost") return;'), "a ticket this account does not have is dropped, never asked again");
  assert.ok(hook.includes('if (s.state === "waiting" || s.state === "writing" || s.state === "done" || s.state === "lost") setResumed(true);') && hook.includes("else last.current = null;"), "…and puts nothing back on the page");
  assert.ok(!hook.includes("setResumed(true); setJob(kept.id);"), "never resumed before the server has answered");
  assert.ok(hook.includes("window.localStorage.setItem(keptAt.current, ticketNote(id, last.current, Date.now()));"), "what was asked is kept with the ticket");
  // a page that was closed while its script was written comes back the way Start left it
  assert.ok(ui.includes("if (!treatmentFetcher.resumed || resumedOnce.current || entered) return;"));
  assert.ok(ui.includes("const id = window.setTimeout(() => startRoomNow.current(), 350);"));
  assert.ok(hook.includes('const busy = main.state !== "idle" || !!job || (!!main.data?.scriptJob && taken.current !== main.data);') && hook.includes('state: busy ? "submitting" : "idle"'), "the page waits until the answer is in");
  const status = read("app/routes/art-status.tsx");
  assert.ok(status.includes("busy: { running: running + kits + scripts.running, waiting: waiting + scripts.waiting }"));
});

test("a kept ticket is read back with what was asked — while it is young, and only if it is a ticket", async () => {
  const { SCRIPT_TICKET_MS, keptTicket, ticketKey, ticketNote } = await import("../app/components/film/useScriptJob.ts");
  const id = "9c6dfc289767ce52dd25968d";
  const now = 1_800_000_000_000;
  const note = ticketNote(id, { intent: "previewFilmTreatment", filmTopic: "two roommates and the last slice" }, now);
  assert.deepEqual(keptTicket(note, now + 60_000), { id, fields: { intent: "previewFilmTreatment", filmTopic: "two roommates and the last slice" } });
  assert.deepEqual(keptTicket(note, now + SCRIPT_TICKET_MS + 1), { id: "", fields: null }, "too old: not picked up");
  assert.deepEqual(keptTicket('{"id":"../../x","at":' + now + "}", now), { id: "", fields: null });
  assert.deepEqual(keptTicket("not json", now), { id: "", fields: null });
  assert.deepEqual(keptTicket(JSON.stringify({ id, at: now }), now), { id, fields: null }, "an older note, without what was asked");
  assert.ok(!ticketNote(id, { big: "x".repeat(70_000) }, now).includes("fields"), "too big to keep: the ticket alone");
  assert.notEqual(ticketKey("script", "/web/film?room=horror"), ticketKey("script", "/web/film?room=comedy"), "a horror room never opens a comedy's script");
  assert.notEqual(ticketKey("script", "/web/film?room=music"), ticketKey("scenes", "/web/film?room=music"));
});

test("the small makers write in the background too: Soaps, Meme, Texts, Stick", () => {
  for (const [name, kind] of [["soaps", "soap"], ["meme", "meme"], ["texts", "text"], ["stick", "stick"]]) {
    const src = read(`app/routes/web.${name}.tsx`);
    assert.ok(src.includes(`if (form.get("intent") === SCRIPT_STATE_INTENT) return json({ script: (await import("../lib/script-jobs.server")).scriptJobState(shop.id, form.get("id")) });`), `${name}: the ticket is asked after`);
    assert.ok(src.includes(`startScriptJob(shop.id, "${kind}", write, { error: tr(lang, "The story didn't come through. Try again.") })`), `${name}: the writer is started as a job`);
    assert.ok(src.includes("    return write();"), `${name}: an old page (no bg) is still answered in the request`);
    assert.ok(src.includes(`const writer = useScriptJob<Answer>("${kind}", t("We restarted while this was being written — press Start again."));`), `${name}: the page uses the ticket`);
    assert.ok(src.includes(`formData?.get("intent") === SCRIPT_STATE_INTENT ? false : defaultShouldRevalidate`), `${name}: asking after it reloads nothing`);
    // the day's count and every refusal said before writing stay in the request itself
    assert.ok(src.indexOf("WRITES.set(shop.id, { day, n: n + 1 });") < src.indexOf("const write = async (): Promise<Response> => {"), `${name}: counted once, before the job`);
  }
});

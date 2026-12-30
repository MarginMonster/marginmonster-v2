/* SOAP ACTORS IN ACTED FILMS (2026-12-29 — the owner: "Animal cast is compatible with acted cast (if someone wants to cast an
 * animal inside of an acted film) I don't see it being an issue"). app/lib/soap-film-cast.ts: who can be picked, by whom,
 * and how the engine is handed them — as a figure, on the path a maker's own avatar with a finished turn already takes. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SOAP_CAST } from "../app/lib/soap-cast.ts";
import { soapFigureOpen, soapStarWorld } from "../app/lib/soap-film-cast.ts";
import { leanCastOf } from "../app/lib/lean-scenes.ts";
import { isSoapStar, soapElementName, soapFilmFace, soapFilmLook, soapFilmStars, soapIdOfFace, soapInFilms, soapInFilmsMode, soapStarId } from "../app/lib/soap-film-cast.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (p: string) => fs.readFileSync(path.join(root, p), "utf8").replace(/\r\n/g, "\n");

test("operators only until the switch is thrown — and off is off for everyone", () => {
  assert.equal(soapInFilmsMode({}), "on", "open to everyone since 2026-12-29 (the owner: \"Animal cast in film\")");
  assert.equal(soapInFilmsMode({ SOAP_IN_FILMS: "admin" }), "admin");
  assert.equal(soapInFilmsMode({ SOAP_IN_FILMS: " ON " }), "on");
  assert.equal(soapInFilmsMode({ SOAP_IN_FILMS: "off" }), "off");
  assert.equal(soapInFilmsMode({ SOAP_IN_FILMS: "yes" }), "on", "an unknown word is the default");
  assert.equal(soapInFilms(true, {}), true);
  assert.equal(soapInFilms(false, {}), true);
  assert.equal(soapInFilms(false, { SOAP_IN_FILMS: "admin" }), false);
  assert.equal(soapInFilms(true, { SOAP_IN_FILMS: "admin" }), true);
  assert.equal(soapInFilms(false, { SOAP_IN_FILMS: "on" }), true);
  assert.equal(soapInFilms(true, { SOAP_IN_FILMS: "off" }), false);
});

test("a film casts the grown shelf actors who have a turn — no child, no maker's own, nobody a soap invented", () => {
  const all = soapFilmStars(() => true);
  assert.ok(all.length > 100);
  assert.ok(all.every((a) => !a.kid && !a.own && !a.made));
  assert.equal(all.length, SOAP_CAST.filter((a) => !a.kid).length);
  assert.deepEqual(soapFilmStars(() => false), []);
  const asked: string[] = [];
  const some = soapFilmStars((kit) => { asked.push(kit); return kit === "soap-mittens" || kit === "soap-leo"; });
  assert.deepEqual(some.map((a) => a.id).sort(), ["leo", "mittens"]);
  assert.ok(asked.every((k) => k.startsWith("soap-")), "the turn is asked for by its kit's id");
  assert.ok(!asked.includes("soap-peanut"), "a child is never asked after");
});

test("a posted face is matched by its path — any address of ours, any version; nobody else's picture is a soap actor's", () => {
  assert.equal(soapFilmFace("mittens"), "/soaps/mittens.jpg");
  assert.equal(soapIdOfFace("/soaps/mittens.jpg"), "mittens");
  assert.equal(soapIdOfFace("/soaps/mittens.jpg?v=9"), "mittens");
  assert.equal(soapIdOfFace("https://easymodeapp.com/soaps/leo.jpg?v=12#x"), "leo");
  for (const no of ["", null, undefined, "/soaps/nobody.jpg", "/avatars/omar_0.jpg", "/soaps/cut/mittens.webp", "/soaps/mittens.jpg.exe", "/renders/soaps/mittens.jpg", "/soaps/../kits/x.jpg", "/soaps/Mittens.jpg"]) assert.equal(soapIdOfFace(no as string), "", String(no));
  assert.equal(soapStarId("mittens"), "soap-mittens");
  assert.ok(isSoapStar({ id: "soap-mittens" }) && !isSoapStar({ id: "omar" }) && !isSoapStar({ id: "" }) && !isSoapStar(null));
});

test("what they are is said first, their own look after it — a cut at the limit loses only the end of the look", () => {
  const ellie = SOAP_CAST.find((a) => a.id === "ellie")!, glazer = SOAP_CAST.find((a) => a.id === "glazer")!, leo = SOAP_CAST.find((a) => a.id === "leo")!;
  assert.ok(soapFilmLook(ellie).startsWith("An animal-headed woman, upright on a human body (two arms, no tail), dressed, talking and acting as a person: an African elephant"));
  assert.ok(soapFilmLook(leo).startsWith("An animal-headed man, upright on a human body (two arms, no tail), dressed, talking and acting as a person: a lion"));
  assert.ok(soapFilmLook(glazer).startsWith("A food-headed man, upright on a human body, dressed, talking and acting as a person: a chocolate-glazed"));
  for (const a of SOAP_CAST) { const l = soapFilmLook(a); assert.ok(l.length <= 220 && l.length > 90, a.id); assert.ok(!/\s$/.test(l)); }
  assert.ok(soapFilmLook({ world: "animals", sex: "f", look: "x".repeat(400) }).length === 220);
  // (a long one is cut at a word and never inside an open bracket)
  for (const a of SOAP_CAST) { const l = soapFilmLook(a); assert.ok(l.lastIndexOf("(") <= l.lastIndexOf(")"), a.id); assert.ok(!/[,;:(]$/.test(l), a.id); }
  assert.ok(soapFilmLook(ellie).endsWith("big ears"), soapFilmLook(ellie));
});

test("their four pictures are named by actor, by the kit's version and by how the frames were chosen — one dot, as /renders serves", () => {
  assert.equal(soapElementName("mittens", 1, "m", "q-left.jpg"), "el-soap-mittens-1m-q-left.jpg");
  assert.equal(soapElementName("nala2", 3, "c", "front.jpg"), "el-soap-nala2-3c-front.jpg");
  assert.notEqual(soapElementName("leo", 1, "m", "front.jpg"), soapElementName("leo", 2, "m", "front.jpg"), "a re-made turn makes a new set");
  assert.equal(soapElementName("../x", 0, "m", "front.jpg").split(".").length, 2);
});

test("the measured angles: every entry is a shelf actor's, three frames in turn order inside that actor's own turn", () => {
  const angles = JSON.parse(src("app/lib/soap-film-angles.json")) as Record<string, number[]>;
  const kits = JSON.parse(src("app/lib/presenter-kits.json")) as Record<string, { spins?: Array<{ n: number }> }>;
  const ids = Object.keys(angles);
  assert.ok(ids.length > 100);
  for (const id of ids) {
    assert.ok(SOAP_CAST.some((a) => a.id === id), `${id} is on the shelf`);
    const n = kits[`soap-${id}`]?.spins?.[0]?.n || 0;
    const [q1, p, q2] = angles[id];
    assert.equal(angles[id].length, 3, id);
    assert.ok(Number.isInteger(q1) && Number.isInteger(p) && Number.isInteger(q2) && 0 < q1 && q1 < p && p < q2 && q2 < n, `${id}: ${angles[id]} of ${n}`);
  }
});

test("the engine is handed them as figures: listed with the shop's own, their set cut from their own turn, the measured frames first", () => {
  const own = src("app/lib/own-elements.server.ts");
  assert.ok(own.includes("return [...(await customCastFor(shopId)).filter((c) => c.img && ownFigureReady(c, process.env)).map((c) => bare(c.img)), ...soapFigureFaces()];"));
  assert.ok(own.includes("soapInFilmsMode(process.env) === \"off\" ? [] : soapFilmStars((kit) => !!stockSpin(kit)).map((a) => soapFilmFace(a.id));"));
  assert.ok(own.includes("  const soap = soapIdOfFace(face);\n  if (soap) return soapElementSet(soap);\n"), "a soap face never reaches the shop's own cast lookup");
  assert.ok(own.includes("const spin = soapInFilmsMode(process.env) === \"off\" ? null : stockSpin(soapStarId(id));\n  if (!spin) return null;"));
  assert.ok(own.includes("said.every((k) => Number.isInteger(k) && k > 0 && k < spin.n) ? said : null;"), "a list that does not fit this turn is not used");
  assert.ok(own.includes("{ [ELEMENT_PICTURES.front]: 0, \"q-left.jpg\": measured[0], \"profile.jpg\": measured[1], \"q-right.jpg\": measured[2] }"));
  assert.ok(own.includes("const r = await runFfmpeg(elementPictureArgs(src, out, \"turn\"));"), "every one of the four is the whole cut-out body on the actors' grey");
});

test("the page: offered in ONE place — the picker of an acted, photographed film; never recommended, dealt or sung", () => {
  const page = src("app/routes/web.film.tsx");
  assert.ok(page.includes("const soapStars = soapInFilms(isAdminEmail(account.email)) ? soapFilmStars((kit) => !!stockSpin(kit)).map((a) => ({ id: soapStarId(a.id), name: a.name, img: soapImg(a), figure: stockSpin(soapStarId(a.id)), custom: false,"));
  assert.ok(page.includes("look: soapFilmLook(a), card: null })) : [];\n  roster.push(...soapStars);"), "after everyone else, past the cap");
  assert.ok(page.includes("const people = d.roster.filter((r) => r.kind === \"person\" && !isSoapStar(r));"), "not a Music Video's artist");
  assert.ok(page.includes("return order.flatMap((k) => d.roster.filter((r) => r.kind === k && !isSoapStar(r)));"), "not among the stars of any telling");
  assert.ok(page.includes("const soapOffered = isStoryboard && !narrated && !castDrawn && !tmpl?.lipSyncSinger && !tmpl?.cartoon;\n  const pickRoster = soapOffered ? [...starRoster, ...d.roster.filter(isSoapStar)] : starRoster;"));
  assert.ok(page.includes("roster: pickRoster.map(roomFace),") && page.includes("const back = cleanRoomCast(kept, { stars: pickRoster.map((r) => r.id),"), "picked, and still there on the way back");
  assert.ok(page.includes("revolveOrder(starRoster)"), "the recommended pair stays people");
  assert.ok(page.includes("roster: starRoster.filter((r) => (r.kind || \"person\") === \"person\").map((r) => r.id), places: maxPick }, Math.random);"), "Surprise me deals people");
  assert.ok(page.includes("...soapStars.map((a) => a.img.split(/[?#]/)[0])],"), "the page's price reads the same figures the action does");
});

test("the writer is told what a picked soap actor is WEARING, as it is every picked person — the clothes are read off their own picture", () => {
  // (the first one filmed, 2026-12-29: MITTENS was written into a wedding dress while her take was told the crop top and skirt
  //  of her picture — she opened in one and turned into the other. The reader knew /renders and /avatars only.)
  const eng = src("app/lib/film-engine.server.ts");
  assert.ok(eng.includes("if (!/^\\/(?:renders|avatars|soaps)\\/[\\w.-]+$/.test(rel)) return \"\";"));
  assert.ok(eng.includes("const dir = rel.startsWith(\"/soaps/\") ? \"soaps\" : \"avatars\";"));
  assert.ok(eng.includes("[path.join(process.cwd(), \"public\", dir, file), path.join(process.cwd(), \"build\", \"client\", dir, file)].find((p) => fs.existsSync(p))"));
});

test("a picked soap actor comes back with a restored draft, and stays through another acted telling of the room", () => {
  // (2026-12-29, the second film: the draft of "The Tie Thing" was restored after a deploy with OMAR alone — MITTENS was cleaned
  //  out against the people-only list and the page said she would "get a face of their own")
  const page = src("app/routes/web.film.tsx");
  assert.ok(page.includes("const soapBack = !tells && !!nt?.dialogue && !nt?.drawn && !nt?.lipSyncSinger && !nt?.cartoon ? d.roster.filter(isSoapStar).map((x) => x.id) : [];"));
  assert.ok(page.includes("const back = cleanRoomCast({ cast: k.stars, monster: k.monster }, { stars: [...rosterFor(h.tmpl).filter((x) => !mon || x.kind !== \"monster\").map((x) => x.id), ...soapBack],"));
  assert.ok(page.includes("const soapStay = !tells && !!nt?.dialogue && !nt?.drawn && !nt?.lipSyncSinger && !nt?.cartoon ? d.roster.filter(isSoapStar).map((x) => x.id) : [];"));
  assert.ok(page.includes("const kept = cleanRoomCast(stay, { stars: [...rosterFor(next.tmpl).filter((x) => !mon || x.kind !== \"monster\").map((x) => x.id), ...soapStay],"));
});

test("a shelf soap actor rides the fast path by itself — a maker's own avatar still needs LEAN_CUSTOM", () => {
  assert.equal(soapFigureOpen("/soaps/mittens.jpg?v=9", {}), true);
  assert.equal(soapFigureOpen("/soaps/mittens.jpg", { SOAP_IN_FILMS: "admin" }), false, "operators have the figure path already");
  assert.equal(soapFigureOpen("/soaps/mittens.jpg", { SOAP_IN_FILMS: "off" }), false);
  assert.equal(soapFigureOpen("/renders/own-avatar.jpg", {}), false);
  assert.equal(soapFigureOpen("/soaps/nobody-here.jpg", {}), false);
  const soap = leanCastOf([{ name: "OMAR", faceUrl: "/avatars/omar_0.jpg" }, { name: "Mittens", faceUrl: "/soaps/mittens.jpg?v=3" }], { custom: false });
  assert.equal(soap.ok, true);
  if (soap.ok) { const m = soap.people.find((p) => p.name === "Mittens"); assert.equal(m?.own, "/soaps/mittens.jpg?v=3"); assert.ok(String(m?.id).startsWith("own-")); }
  const own = leanCastOf([{ name: "Pat", faceUrl: "/renders/custom-pat.jpg", figure: true }], { custom: false });
  assert.equal(own.ok, false, "a maker's own avatar is not opened by this");
});

test("in a picker the soap cast stands under its own tab, never among the people", () => {
  assert.equal(soapStarWorld("soap-mittens"), "animals");
  assert.equal(soapStarWorld("soap-" + SOAP_CAST.find((a) => a.world === "food" && !a.kid)!.id), "food");
  assert.equal(soapStarWorld("omar"), "");
  assert.equal(soapStarWorld("soap-nobody-here"), "");
  assert.equal(soapStarWorld(null), "");
  const rooms = fs.readFileSync(new URL("../app/components/film/FilmRooms.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(rooms.includes('return has.has("animals") || has.has("food") ? CAST_KINDS.filter((k) => k === "" || has.has(k)) : [];'), "a roster of people only has no tabs");
  assert.ok(rooms.includes("{roster.filter((f) => !kinds.length || castKindOf(f) === kind).map((f) => {"), "the plain tray shows one kind at a time");
  const house = fs.readFileSync(new URL("../app/components/film/HorrorHouse.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.ok(house.includes("faces={c.roster.filter((f) => !kinds.length || castKindOf(f) === kind).map((f) => {"), "the hall's picker shows one kind at a time");
  assert.ok(house.includes("auto={kind ? null : { label: autoWord"), "Auto-cast, Create and Upload stay with the people");
  assert.ok(src("app/routes/web.film.tsx").includes("spin: ((r.card?.spin || r.figure) as RoomPickFace[\"spin\"]) || null, kind: soapStarWorld(r.id) });"), "the page says which tab each face stands under");
  assert.ok(rooms.includes("export const castKindOf = (f: { kind?: CastKind } | null | undefined): CastKind => f?.kind || \"\";"));
});

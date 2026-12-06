/* "DON'T KNOW" — the page (lib/dont-know.ts is the deck; components/DontKnowDeck.tsx draws it).
 *
 * The owner, 2026-12-06: "We also need a 'Don't Know' section, for people who don't know what the fuck they want to do,
 * and it will push and provide ideas for everything".
 *
 * ONE PAGE, ALREADY DEALT: big picture cards that pitch something to make from every part of the app — films in every
 * genre and the houses' specials, kids' cartoons and songs, ads for the shop's own real products, Creator pictures,
 * videos, songs and faceless videos, presenters, channels that post themselves. "Make this" (make, below) puts the idea
 * in this TAB's sessionStorage — the existing ten-minute, read-once handoff (idea-route.ts), never the address, which only
 * ever says `idea=1` — sets the Studio's side where a card is the Studio's (the shell's own switch), and goes. The maker
 * it lands in puts the idea in its own box. NOTHING IS MADE OR SPENT HERE, or on landing: only that maker's own Start or
 * Generate, at its own price, as today. The deck costs nothing — no model is asked anything.
 *
 * AN OPERATOR'S ONLY, behind DONT_KNOW (as Found Footage is — web.found-footage.tsx): to anybody else this page does not
 * exist. `?as=member` (an operator's) shows the deck exactly as a member would be dealt it; `?look=ticket` the cards cut
 * like the sign-in lobby's ticket — the owner's pick between the two looks. The page is the Movie Maker's dark: its shell
 * goes dark while it is up (lib/theater-shell.ts), as a house's does. */
import { json, type LoaderFunctionArgs, type MetaFunction } from "@remix-run/node";
import { Link, useLoaderData, useNavigate, useOutletContext } from "@remix-run/react";
import { useEffect, useMemo, useState } from "react";
import { db } from "../db.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { isAdminEmail } from "../lib/admin.server";
import { capabilitiesFor } from "../lib/capabilities.server";
import { FILM_DRAFT_KEY, filmDraftTitle, readFilmDrafts, switchOn } from "../lib/film-rooms";
import { seedHash } from "../lib/film-seeds";
import { deckFor, draftCard, type DeckCard } from "../lib/dont-know";
import { IDEA_HANDOFF_KEY, packHandoff } from "../lib/idea-route";
import { DONT_KNOW_CSS, IdeasBoard } from "../components/DontKnowDeck";
import { THEATER_SHELL_CSS } from "../lib/theater-shell";
import { useT } from "../lib/ui-lang";

export const meta: MetaFunction = () => [{ title: "Don't know? · EasyMode" }, { name: "theme-color", content: "#0A1C13" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  if (!(isAdminEmail(account.email) && switchOn(process.env.DONT_KNOW))) throw new Response("Not found", { status: 404 });
  const url = new URL(request.url);
  const caps = capabilitiesFor(shop.activePlan);
  // THE SHOP'S OWN PRODUCTS WITH A PHOTO — an ad is made of one (the Movie Maker's own read of the catalogue, fewer)
  const products = (await db.catalogProduct.findMany({
    where: { shopId: shop.id, imageUrl: { not: null } },
    orderBy: { position: "asc" },
    take: 12,
    select: { title: true, imageUrl: true },
  })).map((p) => ({ title: p.title, imageUrl: p.imageUrl as string }));
  return json({
    // (an operator looking at the deck as a member is dealt it — for the proof photographs)
    asMember: url.searchParams.get("as") === "member",
    look: url.searchParams.get("look") === "ticket" ? ("ticket" as const) : ("plain" as const),
    // the Movie Maker's own gate for films, and the Studio's for ads (Starter and up)
    canFilm: caps.has("creatorvideo"),
    ads: caps.has("autopost"),
    // the genre houses' specials — the Movie Maker's own switch (an operator's)
    specials: switchOn(process.env.FILM_SPECIALS),
    products,
    // the deal the page opens on: the server's, so the page the server draws and the browser's are the same hand
    seed: Math.floor(Math.random() * 1_000_000_000),
    // a story kept in this browser leads the hand (film-rooms.ts → FILM_DRAFT_KEY) — only this shop's (its opaque tag)
    draftKeep: switchOn(process.env.FILM_DRAFT_KEEP),
    draftOwner: seedHash(`film-draft:${shop.id}`),
  });
};

export default function Ideas() {
  const d = useLoaderData<typeof loader>();
  const t = useT();
  const navigate = useNavigate();
  const { setMode } = useOutletContext<{ mode: "marketing" | "casual"; setMode: (m: "marketing" | "casual") => void }>() || { setMode: () => {} };
  // WHO IS LOOKING — an operator (or, ?as=member, an operator looking as a member would)
  const cards = useMemo(() => deckFor({ admin: !d.asMember, canFilm: d.canFilm, ads: d.ads, specials: !d.asMember && d.specials, products: d.products }), [d]);
  // THE PERSON'S OWN UNFINISHED STORY, from this browser (a convenience: nothing is read from anywhere else)
  const [first, setFirst] = useState<DeckCard | null>(null);
  useEffect(() => {
    if (!d.draftKeep || !d.canFilm) return;
    try {
      const all = readFilmDrafts(window.localStorage.getItem(FILM_DRAFT_KEY), Date.now());
      const mine = Object.entries(all).filter(([, x]) => x.owner === d.draftOwner).sort((a, b) => b[1].at - a[1].at)[0];
      if (mine) setFirst(draftCard(mine[0], filmDraftTitle(mine[1])));
    } catch { /* a private window: nothing kept, nothing offered */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** MAKE THIS: the idea rides this tab (never the address), the Studio's side is set, and the maker opens. */
  const make = (c: DeckCard) => {
    if (c.handoff && !c.own) { try { window.sessionStorage.setItem(IDEA_HANDOFF_KEY, packHandoff(t(c.idea), Date.now())); } catch { /* the maker still opens */ } }
    if (c.mode) setMode(c.mode);
    navigate(c.href);
  };
  return (
    <div className="dk-page">
      <style dangerouslySetInnerHTML={{ __html: THEATER_SHELL_CSS + DONT_KNOW_CSS + DK_PAGE_CSS }} />
      {d.asMember ? (
        <p className="dk-as" role="status">{t("You're seeing what a member is pitched.")} <Link to="/web/ideas">{t("Show mine")}</Link></p>
      ) : null}
      <IdeasBoard key={d.asMember ? "member" : "mine"} cards={cards} seed={d.seed} first={first} look={d.look} onHome={() => navigate("/web")} onMake={make} t={t} />
    </div>
  );
}

const DK_PAGE_CSS = `
.dk-page{position:relative;}
.dk-page .dk-as{margin:0 0 6px;padding:10px 14px;border-radius:12px;font:600 13px/1.4 Poppins,system-ui,sans-serif;color:#14201A;background:#F3D98C;}
.dk-page .dk-as a{color:#0C7A46;font-weight:800;}
`;

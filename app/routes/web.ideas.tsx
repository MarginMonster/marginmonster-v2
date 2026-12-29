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
import { useT } from "../lib/ui-lang";

export const meta: MetaFunction = () => [{ title: "Don't know? · EasyMode" }, { name: "theme-color", content: "#0A1C13" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { shop, account } = await requireWebIdentity(request);
  if (!switchOn(process.env.DONT_KNOW)) throw new Response("Not found", { status: 404 });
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
      <style dangerouslySetInnerHTML={{ __html: DONT_KNOW_CSS + DK_PAGE_CSS }} />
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
/* THE PAGE IS LIGHT, like the rest of the app (the owner, 2026-12-29: "Fix how don't know is dark"): the dark shell is
   no longer put up here, and what was written in cream for the dark is written in ink and green. The cards were
   always cream. (The deck's other homes — the lobby's card, a house's far door — keep their own colours.) */
.dk-page .dk{color:#14201A;--dk-mute:#55655D;}
.dk-page .dk .dk-back{color:#46564E;}
.dk-page .dk .dk-title,.dk-page .dk .dk-q{background:linear-gradient(180deg,#12A85E 10%,#0C7A46 55%,#075231);-webkit-background-clip:text;background-clip:text;color:transparent;filter:none;}
.dk-page .dk .dk-line{color:#46564E;}
.dk-page .dk .dk-mood{color:#14201A;background:#fff;box-shadow:inset 0 0 0 1px rgba(20,32,26,.16);}
.dk-page .dk .dk-mood.on{color:#fff;background:#0C7A46;box-shadow:0 6px 16px -8px rgba(12,122,70,.7);}
.dk-page .dk .dk-table::before{background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(231,200,121,.34),rgba(12,122,70,.1) 45%,transparent 70%);}
.dk-page .dk .dk-card{box-shadow:0 18px 34px -20px rgba(20,32,26,.45),0 0 0 1px rgba(20,32,26,.1);}
.dk-page .dk .dk-card.is-live{box-shadow:0 24px 44px -20px rgba(20,32,26,.5),0 0 0 1.5px rgba(199,154,46,.75),0 0 30px -8px rgba(231,200,121,.6);}
.dk-page .dk .dk-dots i{background:rgba(20,32,26,.2);}
.dk-page .dk .dk-again{color:#8A6A1C;}
.dk-page .dk .dk-spin-eyebrow{color:#A9B8AE;}
.dk-page .dk .dk-more{color:#14201A;background:#fff;box-shadow:inset 0 0 0 1.5px rgba(20,32,26,.28);}
@media(hover:hover){.dk-page .dk .dk-mood:not(.on):hover{background:#EAF6EE;}.dk-page .dk .dk-more:hover{background:#EAF6EE;}.dk-page .dk .dk-back:hover{background:rgba(20,32,26,.06);}}
`;

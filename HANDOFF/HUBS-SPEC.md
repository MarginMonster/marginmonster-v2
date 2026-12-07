# Genre Hubs + Specials — the owner's asks (2026-12-07)

Everything below is the owner's own words or a direct reading of them. Houses are admin-only today (`FILM_GENRE_HOUSES`, `FILM_SPECIALS`); members see nothing until he says so.

## 1. Each hub gets its own FEEL — "same bones, new layout to fit the themes"
- "comedy hub has the light flicker that horror does (that doesn't make sense here) … comedy needs a different feeling interactive hub — intelligent — same bones new layout to fit the themes. really all of the themes."
- Today every genre house is Horror's house (`app/components/film/HorrorHouse.tsx` → `FilmHouse`) with its own photo, glow and a light **dip** (`lib/film-houses.ts` → `dip`, `moment.dip`; the idle timer and the cast-swap dips in HorrorHouse ~L426–503). Every house is `dark` and flickers.
- Direction: keep the bones (hall photo with hotspot doors, cast standing in it, studio beside it, special door, ideas door). Give each theme its own light behaviour, swap transition, entrance and layout accents. Only Horror, Thriller and Mystery keep a flickering bulb. Comedy should feel bright and playful (pop/bounce swaps, a stage spotlight or applause light, no blackout). Romance: warm bloom. Sci-fi: hologram/scanline. Fantasy: shimmer. Action: whip/slide. Drama: theatre spotlight. Moral: soft dusk.
- ⚠ He said before: "Last restyle fucked everything up." Build behind the admin switch, one house at a time; show him comedy first.

## 2. New SPECIALS (the left door of each house) — "we can do several"
Most are realistic "caught on camera" clips: route them to Found Footage (`/web/found-footage?camera=house|phone|camcorder|bare|bodycam`, kind "plain" for non-scary) with the idea handed over. Each card needs ONE picture that matches its words.

| House | His words | Cards to build |
|---|---|---|
| Fantasy | "Real Magic, Sword duels IRL knights in armor, Jousting IRL armor and horses, competitions" + "dungeon explorer, simulates walking through described or auto gen dungeons" | Real magic (street-magic phone clips) · Knights duel in armour (tournament footage) · Jousting on horseback · Medieval games/competitions · **Dungeon explorer** (first-person walk through a described or generated dungeon) |
| Moral | "a lesson show is weak … come up with something better" | Replace. Proposal: **Instant Karma** — caught-on-camera clips where someone gets what they deserve (non-violent), and kindness paid back |
| Mystery | "weak needs new" | Replace. Proposal: **Unexplained** — doorbell/house-cam clips of things nobody can explain (eerie, not gory) |
| Action | "anime sword fight doesn't belong here. Needs to be simulated action of some kind irl" | Replace. Proposal: **Helmet cam** — POV real-life action: rooftop parkour, mountain-bike cliff trail, ski run, car chase from a dashcam (fiction, nobody hurt) |
| Sci-fi | "Realistic AI technology clips, Robot clips, alien footage, ufo clips irl" + "alien world explorer pov" | Robot clips · AI tech demos · Alien footage (trail cam) · UFO phone clips (keep) · **Alien world explorer POV** |
| Romance | "our song is weak considering this is film section" | Replace. Proposal: **Caught on camera: proposals / meet-cutes** — phone footage |
| Drama | "weak, maybe it can be simulated play Shakespeare style" | **On stage** — a filmed stage play, Shakespearean verse, theatre lighting (acted film with a theatre setting) |
| Horror | "caught on cam, jumpscare, phobia clips inspired by real phobias" | Keep Caught on Cam; add **Jumpscare** and **Phobia** cards (spiders, deep water, tight spaces, heights, the dark) |
| Comedy | "needs simulated comedy show clips" | Add **Comedy show** — stand-up / sketch-show / live-studio clips (keep the house cam) |

## 3. New HUBS
- **Anime** needs a hub.
- **Kids cartoons** and **Music** need hubs.
- **Caught on Cam** has a hero card but should be **tucked into Horror for now** until the layout is better.

## 4. Order (suggested)
1. Comedy: kill the flicker, give it its own feel; show him.
2. Specials data + card art for all houses (cheap: one Replicate still per card).
3. Tuck Caught on Cam into Horror.
4. Anime, Kids, Music hubs (same bones).
5. Roll the per-theme feel to the rest.

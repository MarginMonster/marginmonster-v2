# EasyMode — Fast-Track Launch Plan

_Written 2026-12-07. Sources: memory notes, `LAUNCH-CHECKLIST.md` (10-10), `HANDOFF/NEXT-STEPS-1206.md` (in the parent `Wholesalesite/HANDOFF/`), `app/lib/plan-config.ts`, `app/routes/web.film.tsx`. Anything marked **verify** has not been checked live._

**The short version:** the money plumbing (Stripe, email, webhook self-heal, refunds, worker resume) was built and hardened in Sept–Nov. The real risks now are **(1) films are free and cost us $17–20 each**, **(2) the paid trial has not been run end to end recently**, and **(3) film quality is not yet at his bar.** Launch the parts that are proven (Ads, Creation, Cast, Archive, Auto-post) and launch Film behind a price.

---

## 1. Launch blockers (must be right before taking money)

| # | Blocker | Why | How to verify | Owner | Effort |
|---|---|---|---|---|---|
| B1 | **Film price is ZERO** (`FILM_BASE = 0`, `FILM_PER_SCENE = 0` in plan-config.ts) | Any member with the `creatorvideo` capability can render acted films at our cost (~$0.14/s fal O3 pro; ~$17–20 a finished minute). The code itself says "BUILD-PHASE setting, NOT a launch one". `estimateFilmTokens` doesn't know about the tiers (still vs moving vs acted); it needs to price by tier (film-length.ts `tokensFor(priceWay…)`). | Set the prices, then quote = debit on 1 film per telling (told stills, told moving, acted, Short, MV). Wallet moves by the quoted amount. A failed render refunds. | **Him:** the prices. **Claude:** wire per-tier pricing plus tests | Him 30 min · Claude ½ day |
| B2 | **Stopgap until B1 ships: `FILM_FREE_DAILY_CAP`** | Without it, one account can burn hundreds of dollars a day. | Render env shows a value (e.g. 1). A 2nd film in 24 h on a non-admin test account is refused. **verify:** we don't know if it's set today. | Him (Render env) | 5 min |
| B3 | **One live card-trial, end to end** | Stripe is live, but the last full certified run was the Shopify path (July). The web trial (card required, 7 days, `min(tier, 400)` tokens) needs one real pass. | Sign up as a fresh customer → pick Starter → card → plan active immediately (webhook) or on next load (`resolvePendingCheckout`) → wallet = 300 → cancel in Stripe → access ends correctly. Use a Stripe test clock for the day-7 conversion. | Him (real card / Stripe dashboard). Claude watches `/art-status` + DB | 1 h |
| B4 | **Billing self-service** | Earlier audit: the web app had no card update, invoices or cancel. **verify** whether a Stripe Customer Portal link has shipped since. | Log in as a paid test account → find "Manage billing" → portal opens → cancel works. | Claude to check/add. Him to turn on the portal in Stripe | 1–3 h |
| B5 | **`SESSION_SECRET` set** | Last seen empty. Sessions, reset links and OAuth are signed with the Shopify secret as a fallback. Rotation-safe, so setting it logs nobody out. | `/art-status` → `SESSION_SECRET: true` after a redeploy. | Him (Render env) | 5 min |
| B6 | **`DEV_GRANT_KEY` UNSET, `OPS_ALERT_EMAIL` set** | If DEV_GRANT_KEY is set, it arms a token-granting route. OPS_ALERT_EMAIL is where double-bill, churn-mismatch and owed-refund alerts go. | Check the Render env directly (art-status hides DEV_GRANT_KEY). Boot log `[config-health] 0 issue(s)`. | Him | 5 min |
| B7 | **Board lost on deploy** | Seen 12-06: a deploy while the builder was open showed "EasyMode just updated — reload" and wiped the customer's script and telling. After launch, every deploy hits live customers. | Open a builder with a script → deploy → the board survives the reload. | Claude | ½ day |
| B8 | **Bare domain on a hand-copied A record (216.24.57.16)** | If Render moves that address, the site goes down for everyone. Pakistan and other testers depend on it. | `easymode-dns-watch` runs daily (only while the desktop app is open). Durable fix = Cloudflare / an ALIAS-capable DNS host. | Him (DNS decision). Claude probes | 10 min now · 1 h durable |
| B9 | **Provider balances** | fal and Replicate both bill per call. Replicate under $10 = throttled. An empty fal balance = films fail. | Top both up. Auto-reload on if offered. Note who gets the low-balance emails. | Him | 15 min |
| B10 | **Legal pages match the product** | /terms was rewritten 12-02. Films (AI fiction, real-looking people, horror) and Shorts came after that. | Terms cover: AI-generated content, no likeness of real people, refunds/tokens, acceptable use, an AI-fiction label on realistic clips. **verify** a privacy policy exists and names our processors (Stripe, Resend, fal, Replicate, Anthropic, upload-post). | Him (sign-off). Claude drafts the gaps | 2 h |

---

## 2. Test matrix — every path AS A CUSTOMER, through the app

Rules: a fresh non-admin test account with a fake name and a TEST banner if he's watching. Phone width first (375×812, not the 238-px pane). Watch the output before calling anything a pass. Never deploy mid-test (push-gated.sh).

### 2a. Account and money
| Path | Pass criteria |
|---|---|
| Sign up (`/web/signup`) | Account made, no card, lands on home. Free tier = Helpurr + 2 makes / 24 h. |
| Login / logout / forgot → reset email | The reset mail arrives in the inbox (not spam) from hello@easymodeapp.com, the link works once, and an expired link fails cleanly. |
| Trial start (each tier once, or Starter + Studio) | Card collected. Wallet = min(tier, 400): Starter 300, Studio/Legend 400. The trial can't be taken twice. |
| Trial → paid (test clock) | Day-7 charge, tokens roll to the full tier, receipt email. **verify** that a receipt is sent at all. |
| Upgrade / downgrade | One subscription in Stripe afterwards, never two. An alert fires if the delete fails. |
| Cancel | Access ends at period end. No further charge. |
| Card declined at trial / renewal | Nothing activates. A clear message. A failed renewal → plan lapses with no crash. |
| Token pack (250 / 750 / 2000) | Wallet +N exactly once (refresh the success page twice → no double credit). |
| Out of tokens | A friendly "top up" path, never a half-charged job. |

### 2b. Each house — generate → Archive → edit → download/share
| House | Generate test | Pass criteria |
|---|---|---|
| **Ads (Studio / Ad Maker)** | Import a catalog (Shopify + Woo, plus one "other" platform, which should say clearly that it isn't supported), image ad on a real product, one picked format, product video | Real product, correct spelling, no invented claims or testimonials. The fallback banner shows if a format downgrades. Wallet −5 exactly per image. |
| **Creation (Easel)** | Create, edit, Ultra edit | Costs as listed (5 / 4 / 16). Output in the Archive. |
| **Cast / Presenters** | Pick a stock presenter. Forge one (60 tok) | Voice matches the face (measure — never trust a voice NAME). Forge ≥ break-even. |
| **Film — told (stills)** | One per genre family (comedy, horror, romance, kids) | Story follows the idea, real-looking pictures, narration complete, captions in sync, ends cleanly. |
| **Film — told (moving)** | 1 | Same, plus motion that names nothing wrong. |
| **Film — acted** | 2 genres, stock cast only (OMAR, MEI, HANA, VALENTINA…) | Faces hold against the portraits, right voice per line, no AI text or slop props, natural dialogue, a payoff at the end, end fade. Review = dense frames + transcript + 2 independent reviewers. |
| **Film — Music Video** | 20 s and 1:00 | Exact length, both co-stars seen, the singer holds the mic. |
| **Short** (if made public) | 1 per genre | 8 s, 9:16, sound, a hook in second 1, realistic (a person who is wrong, not a costume). |
| **Archive** | Open each piece | Plays on a phone, cover right, download works, survives a deploy (50 GB disk). |
| **Edit** (filmedit, Trim / Captions / Speed) | Re-roll 1 shot, trim, captions | Edits saved, nothing lost if two edits overlap, re-rolls charged or free as stated. |
| **Auto-post** | Connect a TEST social (never his 975k TikTok) | Default = "approve each drop". An approved post goes out once (no duplicates). The caption has the go-link. |

### 2c. Failure, refund and reliability
| Test | Pass criteria |
|---|---|
| A job fails at the provider (bad prompt / moderation) | Status FAILED, tokens refunded exactly once, the customer is told plainly. |
| Server restart mid-render (deploy on a test account's render, off-hours) | The job resumes and completes. Attempts are not burned. No double charge. |
| 2 customers rendering at once | Lanes work: a picture isn't stuck behind a film. Queue position/ETA is honest. |
| Long film (8+ shots) | Finishes under the 70-min slot. No OOM loop (Render events clean). |
| Provider balance empty (simulate with a bad key on local only) | Fails and refunds. No silent COMPLETED with nothing in it. |

### 2d. Reach and devices
- Phone width 375×812 on every house: no tap blocked by the sticky bar, bottom nav or Helpurr cat. Picking an idea card does NOT pick the telling for you (known bug 12-06, sometimes).
- Non-US: Globalping probe of the bare domain from PK, IN, UK, BR, PH (`gp.mjs`). 12/12 OK.
- Languages: switch UI to es and Urdu (RTL) on home + film builder. No broken layout.
- Safari iOS + Chrome Android: playback, download, upload a product photo.

---

## 3. Things to get right (quality bar)

**Film accuracy and realism (his #1)**
- "Would a viewer believe this was filmed?" Real skin, real light, worn real props (the car-slop fix — one shared realism line beside the pinned line; test-draw first).
- Creatures = a person who is wrong, glimpsed, never horns or glow.
- Plot logic: the setting makes sense, eyelines, the reveal follows the story, the premise pays off.
- No fixes tuned to one film — test across genres.
- Lean engine direction: fewer prompt rules, one good picture, multi-shot calls. **Kling 4 switch = his verdict pending.**

**Legal / FTC**
- Ads: the 9 retired formats stay retired. CLAIMS_GUARDRAIL on every copy generator (including Jingle). No invented reviews/testimonials. The "Viral Post" example = his call, labelled.
- Realistic fiction (found footage, body cam, fake news if ever built): an AI-fiction mark on the video itself.
- No real people's likeness or voices. "My Own Voice" stays admin-only (consent rules).
- Bought TikTok account: against TikTok terms. Secure it first. Nothing weak gets posted on it.

**Content safety**
- Provider moderation is the backstop, not the policy. **verify** we have our own refusal list (sexual content with minors, real people, extreme gore) on idea/script input.
- "Cast sex appeal" ask: adults only, non-explicit, invented cast only — NOT for launch.
- Child characters: allowed when wholesome. Never in danger.

**Costs vs price (≥20% floor, at the cheapest plan that can buy it)**
- Image class binds to Creator $0.014/tok. Video/film binds to Studio $0.0433/tok.
- Acted film at fal O3 pro $0.14/s ≈ 3.2 tok/s break-even at Studio → **≥ 4–5 tok/s** for ≥20–30% (≈ 250–300 tokens per finished minute at Studio rates; Creator needs ~3× — consider gating acted films to Studio+). Re-measure on the current engine (elements + ambience) before locking.
- Avatar forge 60 tok is under cost on annual plans (70 covers) — his call.
- The code comment above `TOKEN_COST.video` has stale prices ($59/$99, "Shopify's cut") — fix it so nobody prices from it.

**Monitoring and alerts**
- `/art-status` (public, booleans + counts) — poll it after every deploy.
- Ops emails (OPS_ALERT_EMAIL) for money anomalies. Boot config-health.
- Add: a daily failure-rate check (image ~8% FAILED baseline; alert if >15%), a provider-balance alert (fal + Replicate), Render OOM/restart events.
- Daily DNS watch (already scheduled — only runs while the desktop app is open).

---

## 4. Cut or hide for launch

Keep admin-only (already gated in code — confirm they stay that way):
- Genre houses + specials + Don't Know (`FILM_GENRE_HOUSES`, `FILM_SPECIALS`, `DONT_KNOW`)
- Found Footage, Lyric Video (rights + YouTube block), MV creatures, drawn/anime acted, engine choice
- Shorts (`FILM_SHORTS`) — unless he prices it and it passes the film bar (strong TikTok hook; see decisions)
- Kling bench `/web/lab/kling`, `/web/qa`, `/web/dev` (404 unless DEV_GRANT_KEY), admin.members
- Character shows (end the paused "TEST Howl" show — his to end), My Own Voice

Parked / not built — don't advertise:
- Email Studio / Klaviyo flows, achievements UI, companion forge, paid-ad Boost, ROI dashboard (Shopify-embedded only)
- `/web/create` (Helpurr Create Hub, parked and unlinked)
- The Store (Ad Maker hub), scene takes, video ladder UI, podcast, cooking channel, body cam, fake news, sex-appeal cast, swap pipeline, face-match

Landing page: claim only what the public account can do on day one (re-run the 12-02 truth audit after any hide).

---

## 5. Fast-track schedule (6 days, highest risk first)

**Day 1 — money safety**
- Him: set `FILM_FREE_DAILY_CAP=1`, `SESSION_SECRET`, `OPS_ALERT_EMAIL`. Confirm `DEV_GRANT_KEY` unset. Top up fal + Replicate.
- Him: decide film prices (or "acted = Studio+ only").
- Claude: per-tier film pricing (quote = debit) + tests. Check/add the Stripe Customer Portal link.

**Day 2 — the paid loop**
- Him + Claude: live card-trial (B3), test-clock conversion, upgrade/downgrade, cancel, token pack, declined card.
- Claude: deploy the pricing (push-gated), then run 1 priced film and check the wallet.

**Day 3 — the houses (non-film)**
- Claude: customer run of Ads, Creation, Cast, Archive, Edit, Auto-post (test social) at 375 px. Log every defect.
- Fix only blockers. Everything else goes on the list.

**Day 4 — film quality pass**
- Claude: 1 told + 1 acted + 1 MV through the app, stock cast, 3 genres. Dense-frame + transcript + 2 reviewers.
- Land the props-realism line (test-draw first). Fix B7 (board survives a deploy).

**Day 5 — failure + reach**
- Restart-mid-render test, two-customer concurrency, refund on a forced failure.
- Non-US probes, iOS/Android, es + Urdu.
- Legal pages (B10) signed off. AI-fiction marks checked.

**Day 6 — soft launch**
- Hide/lock per section 4. Run the landing truth audit.
- Open to a small group (existing testers + 20–50 invites). Watch `/art-status`, the ops inbox and provider spend for 24 h.
- TikTok: only after a film passes the bar AND he connects it himself.

Rules all week: one render in flight; never deploy while busy; push only the verified sha; watch before reporting.

---

## 6. Open decisions — only he can make these

1. **Film prices** per tier (told stills / told moving / acted / MV / Short), and whether acted films are Studio+ only.
2. **Which film tellings go public at launch** (acted? Shorts? MV?) vs admin-only.
3. **Kling 4 vs Kling 3 Omni** as the take engine (bench verdict pending; Kling 4 is ~12% dearer per second).
4. Free daily film cap value until prices ship (suggest 1).
5. Avatar forge price on annual plans (60 vs 70).
6. Creator $6.99 vs "Creator free on every marketing plan" — the Stripe line item is inconsistent.
7. Durable DNS: move to Cloudflare / an ALIAS host, or stay on the hand-copied A record.
8. The "Viral Post" ad example (invented post) — keep or cut for launch.
9. The TikTok account: niche, handle, and whether it posts films, EasyMode ads, or both.
10. Refund policy wording (tokens vs dollars; trial cancellations).
11. Launch size: invite-only soft launch vs open sign-ups.

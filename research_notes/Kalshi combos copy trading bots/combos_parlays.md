# Kalshi combos / parlays / multi-leg markets for a ~$50 API account

Research date: 2026-12-28 (UTC).

**Method caveat (read first).** Page fetching was blocked in this session (docs.kalshi.com, news.kalshi.com, arxiv.org, si.com, covers.com, news.bitcoin.com all failed to resolve), so every web fact below comes from search-result summaries of the linked page, not from reading the full page. Numbers are reported as the summaries gave them; anything marked "secondhand" or "unverified" should be checked against the primary page before it drives a decision. Facts marked "live API" were pulled directly from Kalshi production through the session's Kalshi connector on 2026-12-28 and are first-hand.

## How do Kalshi combos/parlays work mechanically (RFQ process, who quotes, how legs settle, voids, minimum sizes, API endpoints)?

### Takeaway
A combo is its own dynamically created market (ticker `KXMVE...`) built from a "multivariate event collection"; it pays the product of its legs' settlement values and trades almost only through a request-for-quote (RFQ) auction answered by a small set of automated makers, not through a resting order book. There is no guaranteed fill, exit needs a live quote on the whole combo, and voided or partially settled legs shrink the payout instead of refunding it.

### Cited Findings
- RFQ flow per Kalshi's API docs: the requester creates an RFQ with a market ticker, a size, and whether to rest any remainder; the RFQ is broadcast to all makers; makers reply with a quote holding a `yes_bid` and `no_bid`; quotes are for the full RFQ size; each quote is private between requester and that maker (makers cannot see each other's quotes). — [Kalshi docs: RFQs](https://docs.kalshi.com/getting_started/rfqs)
- Lifecycle is create RFQ → create quote → requester accepts → maker confirms. Official REST reference lists Create RFQ (POST), Get RFQ, Delete RFQ, Get RFQ Quote, Accept RFQ Quote (PUT), Confirm RFQ Quote (PUT), Get Quotes, under `/communications/...`; older standalone quote accept/confirm paths are marked deprecated. — [Kalshi API: Accept RFQ Quote](https://docs.kalshi.com/api-reference/communications/accept-rfq-quote), [Kalshi API: Confirm RFQ Quote](https://docs.kalshi.com/api-reference/communications/confirm-rfq-quote)
- Third-party references still show the old paths (`PUT /communications/quotes/{quote_id}/accept`, `POST /communications/quotes`), so client libraries may be out of date. — [apis.io Kalshi Communications API](https://apis.io/apis/kalshi/kalshi-communications-api/)
- FIX has a dedicated RFQ mode: makers "connect via RfqMode", receive QuoteRequest and respond with Quote (35=S). — [Kalshi FIX RFQ messages](https://docs.kalshi.com/fix/rfq-messages)
- Quote and RFQ events arrive over a communications WebSocket channel, not the order-book channel (third-party CLI note). A maximum of 100 open RFQs at a time is reported by the same unofficial source (unverified against official docs). — [printing-press pp-kalshi skill](https://github.com/mvanhorn/printing-press-library/blob/main/cli-skills/pp-kalshi/SKILL.md)
- Confirmation window: one guide says the maker must confirm within 30 seconds after the taker accepts, or 3 seconds on high-volatility markets such as combos; a builder's write-up independently describes a 3-second window on combos. — [Predictefy RFQ API guide](https://blog.predictefy.com/kalshi-rfq-api), [prpr00007 RFQ bot write-up](https://github.com/prpr00007/kalshi-rfq-bot-writeup)
- If no participant answers the RFQ, the combo order does not fill; execution is not guaranteed. — [Action Network: Kalshi combos](https://www.actionnetwork.com/education/kalshi-combos), [BettingUSA: prediction market combos](https://www.bettingusa.com/prediction-markets/combos/)
- "Combos have no order book, so the RFQ is the only way they trade" (builder write-up). — [prpr00007 RFQ bot write-up](https://github.com/prpr00007/kalshi-rfq-bot-writeup)
- Live API, 2026-12-28: four open collections were returned — `KXMVESPORTSMULTIGAMEEXTENDED-R`, `KXMVECROSSCATEGORY-R`, `KXMVECROSSCATEGORY-SHARD1-R`, `KXMVECROSSCATEGORY-1MISS-R` — each with 1,651 associated events. Standard collections: `size_min` 2, `size_max` 0 (no stated cap), `allowed_leg_misses` 0, rule text "The resulting market will only resolve to YES if every associated market resolves to YES. Scalar outcomes are multiplied (rounded down)." The one-miss collection: 3 to 20 legs, one leg may miss. Price ticks: $0.0001 steps below 1c and above 99c, $0.001 steps between. — live Kalshi production API via session connector (endpoint family documented at [Kalshi docs: RFQs](https://docs.kalshi.com/getting_started/rfqs))
- Live API, 2026-12-28: of 40 open `KXMVE` markets sampled, all 40 had zero volume and zero open interest; 37 had no ask at all (yes ask 0, no ask $1.00) and 3 showed a yes ask (0.03c, 0.21c, 15.6c) with a zero yes bid. — live Kalshi production API via session connector
- Settlement: the combo's YES pays the product of the values of each component; a leg that settles between $0 and $1 (for example a player-absence leg settled at a "fair price" Kalshi sets) reduces the payout instead of voiding the combo; a cancelled game settles under that leg's own market rules. — [Kalshi help: Combos](https://help.kalshi.com/en/articles/13823820-combos), [predictionmarketspicks settlement rules](https://predictionmarketspicks.com/kalshi/settlement-rules)
- Exit: a single leg cannot be sold; the only exit is cashing out the whole combo, which needs a live quote and may be unavailable if nobody is quoting. Third-party guides conflict on whether early exit exists at all. — [Kalshi help: Combos](https://help.kalshi.com/en/articles/13823820-combos), [PredictReport combos explained](https://predictreport.io/blog/kalshi-combos-explained)
- "Forgive 1" combos pay $1.00 if exactly one leg misses and the rest win; must be chosen at build time and is offered only on some combos. — [Predictefy: Forgive 1](https://blog.predictefy.com/kalshi-forgive-1-pick)
- Product launch: parlays became available on Kalshi in September 2025. — [SCCG summary of InGame analysis](https://sccgmanagement.com/sccg-articles/2026/11/03/kalshi-parlay-takers-surpass-1-billion-in-losses-with-nfl-driven-growth/)
- The RFQ sent to makers includes a creator ID, letting makers profile how successful a given user's parlays are; makers can see who they trade against. — [Sportico: prediction market oddsmaking](https://www.sportico.com/business/sports-betting/2026/prediction-market-maker-affiliate-odds-1234884140/)

### Inferences
- The live sample (40 of 40 combo markets with no trades and no two-sided book) matches the claim that combos are RFQ-only. A bot that scans combo order books for mispriced resting orders will find essentially nothing to hit.
- Because the requester's ID is visible to makers, a small account that wins as a combo taker can be identified and quoted worse or not at all. This removes the anonymity that protects a taker on a normal order book.
- Rounding scalar products down, and settling absent-player legs at an exchange-set fair price, both work against the YES holder at the margin.

### Gaps
- Minimum contract count or minimum dollar size per RFQ: not found. The API fields (contracts vs target cost) could not be read because docs.kalshi.com was unreachable.
- The exact current confirm window (3 s vs 30 s) is from third parties; not confirmed on the official page.
- Whether the 100-open-RFQ cap is current.

## What fees apply to combos compared with single markets?

### Takeaway
Combo takers pay the standard taker formula on the combo's own price; since 20 August 2026 combo makers also pay a fee equal to 50% of the taker fee, which is double the usual maker rate on fee-bearing single markets. Fees are a large part of taker losses: roughly $400M of the $1.0B lost.

### Cited Findings
- Standard taker fee: round up to the next cent of 0.07 × contracts × price × (1 − price), price in dollars. — [Rotowire: prediction market trading fees](https://www.rotowire.com/prediction-markets/trading-fees)
- A combo is its own market, so it pays the same taker formula on the combo's price; worked example 10 contracts at 30c = 0.07 × 10 × 0.30 × 0.70 ≈ 15c. — [PredictReport combos explained](https://predictreport.io/blog/kalshi-combos-explained)
- Combo maker fee is 50% of the taker fee (multiplier 0.5, i.e. 0.035 × C × P × (1 − P)), about $0.04 to $0.88 per 100 contracts; uncorrelated NFL combos are excluded from the maker fee. — [Bitcoin.com: Polymarket US tests parlays as Kalshi banks fees](https://news.bitcoin.com/polymarket-us-tests-parlays-as-kalshi-banks-25m-in-fees/), [Rivo: Kalshi fees](https://rivo.markets/learn/kalshi-fees)
- Maker fees on combos started 20 August 2026; before that makers paid nothing. — [CasinoBeats, 2026-08-18](https://casinobeats.com/2026/08/18/polymarket-launching-parlays-in-us-as-kalshi-looks-to-cash-in-on-combos/)
- A research repo covering April–June 2026 describes combos as "no maker fees and a variable taker fee" — consistent with the pre-August regime, now out of date. — [jsteng19/kalshi-combos-research](https://github.com/jsteng19/kalshi-combos-research)
- A July 2026 CFTC filing is reported to set quote-trade fees so the trader accepting the quote pays the taker-equivalent fee and the quoter the maker-equivalent fee. — [The Edge Kit: Kalshi fees](https://www.theedgekit.com/guides/kalshi-fees)
- Standard maker fee on designated single markets is cited as 0.0175 × C × P × (1 − P). — [OddsShopper: Kalshi fee schedule by market](https://www.oddsshopper.com/articles/prediction-markets/kalshi-fee-schedule-by-market)
- Revenue: parlay maker fees reportedly top $1M a day on weekends; $88.9M in parlay maker fees collected since 20 August 2026 (as of the early-November InGame analysis). — [Bitcoin.com: parlay maker fee](https://news.bitcoin.com/kalshis-parlay-maker-fee-brought-26-million-four-weeks/), [Phemex summary of InGame](https://phemex.com/news/article/kalshi-parlay-bettors-lose-over-1-billion-since-launch-with-takers-bearing-60-of-trading-losses-102236)
- Conflict: Rotowire states parlay trades typically carry no trading fee, which contradicts every other source and the reported fee revenue. Treat as wrong or stale. — [Rotowire](https://www.rotowire.com/prediction-markets/trading-fees); contradicted by [Bitcoin.com](https://news.bitcoin.com/kalshis-parlay-maker-fee-brought-26-million-four-weeks/)
- Kalshi's downloadable fee-schedule PDF (dated July 7) does not mention combos; the online table carries the combo row. — [Kalshi fee schedule PDF](https://kalshi.com/docs/kalshi-fee-schedule.pdf)

### Inferences
- Per dollar staked, the taker fee is 0.07 × (1 − P). On a 10c parlay that is about 6.3% of stake; on a 2c parlay about 6.9%. Fees alone are comparable to a sportsbook's straight-bet hold before any maker markup. (Calculation from the cited formula.)
- Cent rounding hurts small orders badly: the fee rounds up to a whole cent per order, so a 1-contract order at 5c pays 1c, or 20% of stake. A $50 account trading a few contracts at a time pays far more than the headline rate.
- Maker fee per dollar of taker stake is 0.035 × (1 − P), roughly 3.2% of the taker's stake on a 10c parlay, which now takes a material slice of maker edge.

### Gaps
- The current online combo fee row could not be read directly; whether rates changed between September and December 2026 is unknown.
- Whether the "uncorrelated NFL combos" maker-fee exclusion still applies.

## Is there evidence that combo/parlay buyers lose more than single-market bettors? Quantify the house/maker edge.

### Takeaway
Yes, consistently and at scale: Kalshi parlay takers have lost about $1.0B since September 2025 (about $609M to makers before fees plus about $400M in fees), with reported taker ROI near −18% versus about −12% for sportsbook parlays, and losses concentrate in long, cheap combos. Kalshi disputes some analyses, but no source shows combo buyers as a group breaking even.

### Cited Findings
- InGame analysis (reported early November 2026): Kalshi parlay takers lost $1.004B since launch; $608.9M before fees plus roughly $400M in fees; taker stakes $7.1B; total multi-leg volume reported as $165.6B (face value). After $88.9M of maker fees, makers kept $519.8M net. Secondary coverage; original article not read. — [Phemex summary of InGame](https://phemex.com/news/article/kalshi-parlay-bettors-lose-over-1-billion-since-launch-with-takers-bearing-60-of-trading-losses-102236), [SCCG, 2026-11-03](https://sccgmanagement.com/sccg-articles/2026/11/03/kalshi-parlay-takers-surpass-1-billion-in-losses-with-nfl-driven-growth/), [InGame on X](https://x.com/InGameHQ/status/2117400566284337327)
- Same analysis: takers lost $3.81B lifetime across all Kalshi trade types, and most non-parlay taker losses are attributed to fees alone; takers on Polymarket US and DKeX lost a higher share of stakes than on Kalshi. — [Phemex summary of InGame](https://phemex.com/news/article/kalshi-parlay-bettors-lose-over-1-billion-since-launch-with-takers-bearing-60-of-trading-losses-102236)
- Citizens analyst Jordan Bender: Kalshi combo ROI −18% vs sportsbook parlay ROI −12% (retail losing 45% more); prediction-market users lose 8% of bankroll vs 6% for sportsbook users. Kalshi called the report "misleading and inaccurate" and based on "a flawed subset of data". — [Casino.org](https://www.casino.org/news/prediction-market-combos-bigger-losers-for-bettors-than-sportsbook-parlays/)
- Dune-based analysis: retail app/website users lost about $117M on parlays January–April 2026. — [SI: who is really winning on Kalshi parlays](https://www.si.com/betting/prediction-market/kalshi/who-is-really-winning-on-kalshi-parlays-according-to-the-data)
- Gambling Insider (own analysis, about 325,000 parlay purchases, not independently verified): Kalshi parlay customers lost 35c per dollar 14–27 July 2026 (window includes the World Cup final), 16.6c per dollar on ordinary days, both before fees; parlays priced under 2c lost 92c per dollar over four days in July. The search summary flags that the 92c figure may come from a Polymarket-focused piece, so its venue is uncertain. — [Gambling Insider: penny parlay](https://www.gamblinginsider.com/news/180114/kalshi-penny-parlay-worst-bet-in-america-smallest-bettors-buying-it), [Gambling Insider: losses masked](https://www.gamblinginsider.com/news/185043/kalshi-parlay-bettors-lose-more-than-headline-numbers-show-money-betting-against-them-is-masking-it)
- Academic: Moshrefi, "Prices, Probabilities, and Parlays: Systematic Bias in Sports Prediction Markets" (arXiv 2607.14430, July 2026), about 23M Kalshi sports moneyline trades. Cross-game parlays sell above the product of their contemporaneous leg prices, with the gap growing in leg count; legs themselves are calibrated, so the excess is a markup applied at parlay pricing. — [arXiv 2607.14430](https://arxiv.org/abs/2607.14430)
- Secondhand figures from that paper: median overpricing grows roughly 3% per leg; median price ratio about 1.005 at five legs and 1.223 at ten; two to four legs roughly neutral. Not confirmed against the paper's tables. — [alvaro728 literature notes](https://github.com/alvaro728/prediction-research/pull/14), [Pith summary](https://pith.science/paper/2607.14430)
- Independent crawl of about 8.93M settled combos (3 April – 1 June 2026) reports a systemic edge to selling combos that varies by fill price; a third-party README citing it says takers overpaid about 3c on average (secondhand). — [jsteng19/kalshi-combos-research](https://github.com/jsteng19/kalshi-combos-research)
- Sportsbook benchmarks: Nevada parlay hold 30.97% since 1984 vs 5.6% on other sports bets (UNLV); New Jersey parlay hold about 18.7% in 2025 YTD, parlays 32% of NJ handle but 65% of revenue; Illinois parlay hold about 17.7% in 2025 YTD; straight-bet hold around 4–6%. Gambling Insider uses 19–21c per dollar from NJ and Maryland filings. — [Covers, 2022](https://www.covers.com/industry/sportsbooks-increased-figures-same-game-parlays-october-26-2022), [Legal Sports Report](https://www.legalsportsreport.com/258357/kalshi-parlay-volume-surges-but-sports-prediction-economics-still-lag-sportsbooks/), [InGame state data](https://www.ingame.com/?p=40653)
- Polymarket US comparison: parlays bought on Christmas Day 2026 returned $21.9M but fees left buyers net negative. — [Gambling Insider](https://gamblinginsider.com/news/228965/polymarket-us-parlays-christmas-fees)
- Roosevelt Institute: ordinary Kalshi users lost about half a billion dollars since launch (the search summary's wording of the direction of the transfer was garbled; the article's thesis is that retail takers lose to makers). Kalshi rebuts the figure. Dune moved the underlying data behind a $40,000 paywall, limiting replication. — [Roosevelt Institute](https://rooseveltinstitute.org/blog/since-kalshis-launch-ordinary-users-have-lost-half-a-billion-dollars/), [Casino.org on Kalshi's rebuttal](https://casino.org/news/kalshi-rebuffs-think-tank-claim-regular-traders-lost-584-million-on-platform)

### Inferences
- From the InGame figures: all-in taker loss is about 14% of stakes ($1.004B / $7.1B) and the pre-fee maker markup about 8.6% ($608.9M / $7.1B); fees are about 5.6% of stakes. This sits between the Gambling Insider ordinary-day figure (16.6% pre-fee) and the arXiv "roughly neutral at 2–4 legs" finding, which suggests the average hides a steep gradient: short combos near fair before fees, long cheap combos very bad.
- For a taker, a 2–4 leg cross-game combo priced near the product of its legs still costs the taker fee (about 5–7% of stake) with no offsetting edge, so the baseline expected return is negative even where the markup is near zero.
- The loss estimates use different windows, populations and fee treatment and are not additive or directly comparable.

### Gaps
- No ROI-by-leg-count table from a primary source was readable; the leg-count ratios are secondhand.
- No comparable loss-rate for Kalshi single-market sports takers on the same basis, beyond the statement that most non-parlay taker losses equal fees.
- Same-game (correlated) combo pricing accuracy: the arXiv paper deliberately excludes it; no quantified source found.

## Are there documented strategies that profit (quoting as a maker, combo-vs-legs correlation arbitrage, same-game correlated legs, hedging combos with singles)? What capital and speed do they need?

### Takeaway
The only side with documented, aggregate positive expectancy is selling (laying) combos as an RFQ maker, and it is run by about a dozen automated firms with real correlation models, full-collateral capital and sub-second confirmation. No credible source documents a profitable retail combo-versus-legs arbitrage or a taker strategy with verified results.

### Cited Findings
- Makers net about $519.8M on Kalshi parlays since September 2025 after maker fees (InGame, secondary). — [Phemex summary of InGame](https://phemex.com/news/article/kalshi-parlay-bettors-lose-over-1-billion-since-launch-with-takers-bearing-60-of-trading-losses-102236)
- Oddpool census of production RFQs (May 2026): thirteen automated makers supply the entire RFQ layer; two "backbone" bots respond to half of all requests; combos and singles are quoted by entirely separate crews with no overlap; on non-sports markets tested nobody quoted at all; the authors fired 270 probe requests. — [Oddpool: Mapping Kalshi's RFQ Layer](https://www.oddpool.com/research/kalshi-rfq-market-makers)
- Named liquidity providers: large institutions and professional bettors such as Susquehanna; White Swan is reported to account for as much as 40% of activity on some platforms. Makers have no two-sided obligation on custom parlays. — [iGamingBusiness: White Swan](https://igamingbusiness.com/prediction-markets/meet-sportsboo-white-swan-prediction-market/), [Sportico](https://www.sportico.com/business/sports-betting/2026/prediction-market-maker-affiliate-odds-1234884140/)
- Builder write-up (anecdote, self-reported, source private, no P&L disclosed): a combo RFQ maker pricing correlated parlays with a Gaussian copula fitted on 43,000+ settled windows and 100,000-path Monte Carlo, confirming fills in a median 49 ms inside the 3-second window, reconciling with the exchange every 30 s; "piloted live with real capital". — [prpr00007 RFQ bot write-up](https://github.com/prpr00007/kalshi-rfq-bot-writeup)
- Demo-only lay engine (anecdote, never live): quotes only the NO side (yes bid zero, padded no), rejects combos with P(YES) > 0.35, clamps negative correlation to zero. — [lmaynor/mlb-betting PR #115](https://github.com/lmaynor/mlb-betting/pull/115)
- Taker-side bot (anecdote, no results published): an NBA combo bot requests real quotes and buys only if the quote is still +EV by its own model. — [manwhatopps/kalshi-nba-bot](https://github.com/manwhatopps/kalshi-nba-bot)
- Combos need full collateral on both sides: selling YES at price p locks 1 − p per contract until settlement; the maker edge is described as "driven by risk and capital constraint". — [jsteng19/kalshi-combos-research](https://github.com/jsteng19/kalshi-combos-research)
- Academic maker design: "LOPMM: A Low-Order Parlay Market Maker" (arXiv 2607.18299) notes parlays with more legs get proportionally fewer trades on Kalshi. — [arXiv 2607.18299](https://arxiv.org/pdf/2607.18299)
- Risks named for makers: live sports events (injury, weather, coaching) can swing many open quotes at once; pricing requires computing correlations across outcomes per request. — [Sportico](https://www.sportico.com/business/sports-betting/2026/prediction-market-maker-affiliate-odds-1234884140/)
- Cautionary anecdote on ordinary (non-combo) market making: a bot lost $150 in about 20 minutes in production, attributed to bugs. — [R. Lafuente blog, 2025-03](https://rlafuente.com/posts/2025-3-5-i-lost-150-market-making-on-kalshi)

### Inferences
- Combo-versus-legs arbitrage as a taker does not work in the documented direction: the measured mispricing is combos priced ABOVE the product of legs, so capturing it means selling the combo, i.e. being the maker. Buying a combo and hedging with legs locks in the markup plus taker fees on every leg.
- Hedging a sold combo with singles is not a static hedge: the payoff is a product, so the hedge ratio on each leg changes as other legs resolve, and every adjustment pays single-market taker fees or needs resting orders. With tens of dollars, fee rounding (minimum 1c per order) makes this uneconomic.
- Illustrative maker economics for $50 (assumptions: 10c combo, 8.6% pre-fee maker markup from the InGame aggregate, 0.035 × (1 − P) maker fee): per $1 of taker stake the maker posts about $9 collateral, earns about $0.086 gross and pays about $0.032 in fees, netting about $0.055, or roughly 0.6% of collateral per combo cycle. $50 funds about $5.50 of taker stake at a time, so about $0.30 expected per full turn of the account, before losing any quote auctions and with the whole collateral at risk on each combo. Higher-priced combos need less collateral per dollar of stake but carry thinner markups per the leg-count evidence.
- Quotes must cover the full RFQ size, so a $50 account can only answer the smallest requests, and it competes on price against thirteen bots, two of which answer half of all flow. Winning the auction when the incumbents pass is a sign of adverse selection (the model is wrong or the news is stale), not of edge.
- Same-game correlated combos are where a private correlation model could matter most, but that is also where incumbents' models and data are strongest; no source quantifies a retail edge there.

### Gaps
- No verified P&L from any independent or retail combo maker; all trader write-ups are anecdote without results.
- No maker-profit concentration figures (share of maker profit by top accounts) were retrievable.
- Maker edge by price band and by leg count after the August 2026 maker fee: the one dataset that measures edge by fill price predates the fee.
- No source on realised maker win rate per quote or on how often the best quote wins.

## Can a retail API user respond to RFQs / act as a combo maker on Kalshi, and what are the requirements?

### Takeaway
Sources conflict on eligibility: API documentation and builder repos indicate any API-keyed account can receive RFQs and post quotes subject to a collateral check, while some consumer-facing guides say retail can only be takers. Technically possible is the more likely reading, but a $50 no-co-location account is not a competitive maker.

### Cited Findings
- RFQs are "broadcast to all makers"; requests "go out to API users" and makers compete to quote them. — [Kalshi docs: RFQs](https://docs.kalshi.com/getting_started/rfqs), [prpr00007 RFQ bot write-up](https://github.com/prpr00007/kalshi-rfq-bot-writeup)
- A combo tracker states Kalshi broadcasts RFQs to logged-in users and its quote page needs only an API key. — [capypullup/kalshi-combo-tracker](https://github.com/capypullup/kalshi-combo-tracker)
- Restricted subaccount API keys can run the full REST RFQ lifecycle; on FIX they support only the maker quote lifecycle. — [Kalshi docs: RFQs](https://docs.kalshi.com/getting_started/rfqs)
- Collateral is checked before the taker's acceptance goes through; a developer's demo-exchange quote was refused for insufficient balance. — [Kalshi news: understanding RFQs](https://news.kalshi.com/p/understanding-rfqs-request-for-quote-kalshi), [Synpath PR #37](https://github.com/Synpath-ai/synpath/pull/37)
- Contradicting view: third-party commentary says retail users can only be takers on combos, with makers being institutions and professional bettors. — [BotForKalshi: parlay strategy](https://www.botforkalshi.com/blog/kalshi-parlay-strategy.md)
- Kalshi's own characterisation: parlay takers resemble recreational sports bettors; parlay makers are "often professional bettors or institutions". — [Casino.org](https://www.casino.org/news/prediction-market-combos-bigger-losers-for-bettors-than-sportsbook-parlays/)
- Speed bar set by a working bot: median 49 ms confirm against a 3-second window. — [prpr00007 RFQ bot write-up](https://github.com/prpr00007/kalshi-rfq-bot-writeup)
- This session's Kalshi connector exposes combo collection, combo event, combo leg and combo market-creation tools against production with trading enabled, i.e. the account's API key can at least read collections and list combo markets. — live Kalshi production API via session connector, 2026-12-28

### Inferences
- The 3-second window is not a co-location problem; an ordinary cloud host can confirm in time. The binding constraints for a $50 account are collateral (full-size quotes, 1 − p locked per contract until settlement), model quality on correlated legs, and being profiled by counterparties.
- Realistic expected edge for a ~$50 API account: as a combo TAKER, negative, about −6% of stake from fees on short cross-game combos and about −14% to −18% on average, far worse on long cheap combos. As a combo MAKER, a small positive expectancy exists in aggregate but capacity is cents per account turn, with tail risk of losing the full locked collateral on a single combo and no evidence that a new entrant wins quotes on good flow.
- The cheapest way to test eligibility is a single small quote on production or the demo exchange; that is an account action, not research, and was not attempted here.

### Gaps
- No official Kalshi statement was readable on whether quoting requires a market-maker agreement, minimum balance, or approval. The official RFQ page must be read directly to settle the conflict.
- Whether rate limits or API tier restrict quote submission for basic-tier keys.
- Whether Kalshi applies any quality or uptime rules to RFQ makers.

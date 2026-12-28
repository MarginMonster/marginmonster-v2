# Other Kalshi bot types for a ~$50 account (beyond crypto latency, late-window favourite, hourly LLM bot)

Research date: 2026-12-28 (UTC). Read this first:

- **Access limits.** From this session only github.com and the search tool were reachable. kalshi.com, cftc.gov, arxiv.org, cepr.org, ifo.de, dev.to, cs.utexas.edu and others could not be opened. Facts marked "(search summary)" come from a search-engine summary of the linked page, not from reading the page; treat the exact figures as needing a check against the primary document. Facts marked "(read directly)" were read from the page or from Kalshi's live production API.
- **No design found has documented, audited, positive results for a small account.** Every independent out-of-sample test found was flat or negative after costs. The ranking below is therefore a ranking of "least bad evidence", not of proven profit.

## Ranking of additional bot designs by evidence (summary for the report writer)

### Takeaway
The only approach with repeated academic support is being the maker (resting orders) on favourite-priced contracts and never being the taker on longshots; the measured maker edge is small (about +2% on contracts at 50c or more, not statistically robust) and Kalshi now charges maker fees on the series carrying roughly 61-66% of volume. Everything else tested independently (weather forecast models, price-band bets, sum-to-$1 arbitrage, sportsbook comparison) came out at zero or negative after fees.

### Cited Findings
- Ranked list, with the best supporting number for each (details and sources in the sections below):
  1. **Maker-only quoting on favourite-side contracts in series with no maker fee (weather, gas, crypto).** Makers buying at 50c or more earned about +2.6% (paper) / +2.09% (replication); takers lost about 31-32% on average — [Vladosyna replication README](https://github.com/Vladosyna/kalshi-makers-takers-persistence), [SSRN: Makers and Takers](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5502658)
  2. **Same-day weather "already observed high/low" bot (station observations versus brackets).** No tracked results found; the nearest evidence is negative for forecast-model trading (-2.5 to -3.5c per contract) and near zero for bias trading (+0.3c, t < 1) — [sash071206/kalshi-calibration-study](https://github.com/sash071206/kalshi-calibration-study)
  3. **Structural arbitrage scanner (sets of brackets summing under $1).** One hour of the whole exchange: 191 episodes worth $611 before fees, 1 after fees — [vaibhavraj-0906/kalshi-arbitrage-scanner](https://github.com/vaibhavraj-0906/kalshi-arbitrage-scanner)
  4. **Sportsbook-line comparison bot (pregame).** Kalshi and Pinnacle are effectively tied on accuracy (Brier 0.1997 vs 0.2001 on 1,404 contracts) — [ThinBlimp](https://thinblimp.com/research/kalshi-vs-books) (search summary)
  5. **Economic-release nowcast bot (CPI, gas, claims).** Kalshi's CPI prices match or beat consensus; gas markets miss AAA by a median 0.3c the evening before — [Federal Reserve FEDS paper](https://www.federalreserve.gov/econres/feds/files/2026010pap.pdf), [PredictionScout](https://predictionscout.com/research/state-gas-price-prediction-markets/) (both search summaries)
  6. **Blind price-bucket bets as a taker (sell longshots / buy favourites).** Three out-of-sample tests, none clears costs — [wetoyo PR #3](https://github.com/wetoyo/prediction-market-experiments/pull/3)
  7. **Interest on idle cash / position yield.** Requires a $250 average monthly balance — [Kalshi help: APY on Kalshi](https://help.kalshi.com/navigating-the-exchange/your-portfolio/apy-on-kalshi) (search summary)

### Inferences
- **Out of reach for $50 without co-location or scale** (reasoning from the findings below):
  - Live in-game sports trading: no latency study found, but pregame prices already equal the sharpest book, so any in-game edge is a pure speed race against firms with paid data feeds. A 0.2-1.5 s cloud bot is on the wrong side of it.
  - Economic-release-second trading (reacting to the CPI/jobs print): same speed race.
  - Volume rebates and designated market-maker programs: tiers start at 2 million monthly effective volume and require more than 0.5% of a series' maker volume.
  - Interest/yield: $250 minimum balance.
  - Two-sided market making on 15-minute crypto: no hedge instrument on Kalshi and quotes are picked off when spot moves (anecdote, below).
- **Within reach in principle for $50:** one-sided maker quoting on favourite-priced brackets in no-maker-fee series; a same-day weather observation bot; a passive arbitrage scanner that only fires on fee-free series. Expected value from the evidence is roughly zero to low single-digit percent on capital deployed, so on $50 the realistic outcome is cents to a few dollars a month, dominated by variance.
- Because Kalshi's weather, gas and 15-minute crypto series carry no maker fee while CPI and NFL game series do (read directly from the API, below), a maker bot for this account should prefer the former.

### Gaps
- No audited or even self-reported multi-month P&L for a small-account Kalshi maker or weather bot was found. The one repo with a profit figure ("Highest profits $1.8k") is a simulator with a $10,000 paper bankroll and no stated period.

## Market making / resting-order (maker) strategies

### Takeaway
Makers lose less than takers and may earn a small positive return on favourites, but maker fees now apply on the high-volume series, the liquidity reward programmes are built for large participants, and short-dated crypto markets expose a small maker to being picked off with no way to hedge.

### Cited Findings
- **Fee type by series, read from Kalshi's production API on 2026-12-28** (read directly): `KXHIGHNY` (NYC high temperature), `KXBTC15M` (BTC 15 min) and `KXAAAGASW` (weekly gas) have `fee_type: quadratic` (no maker fee); `KXCPI` and `KXNFLGAME` have `fee_type: quadratic_with_maker_fees`; all have `fee_multiplier: 1` — [KXHIGHNY](https://api.elections.kalshi.com/trade-api/v2/series/KXHIGHNY), [KXBTC15M](https://api.elections.kalshi.com/trade-api/v2/series/KXBTC15M), [KXAAAGASW](https://api.elections.kalshi.com/trade-api/v2/series/KXAAAGASW), [KXCPI](https://api.elections.kalshi.com/trade-api/v2/series/KXCPI), [KXNFLGAME](https://api.elections.kalshi.com/trade-api/v2/series/KXNFLGAME)
- Standard taker fee is 0.07 x contracts x price x (1 - price); maker fee on designated series is 0.0175 x contracts x price x (1 - price), rounded up; standard maker multiplier is 0. One August 2026 audit counted 129 series charging maker fees. Official schedule PDF is dated February 5, 2026, with a July 2026 revision cited by one reviewer (search summary; reviewers disagree on fine details) — [Kalshi fee schedule PDF](https://kalshi.com/docs/kalshi-fee-schedule.pdf), [OddsShopper: 129 markets](https://www.oddsshopper.com/articles/prediction-markets/kalshi-fee-schedule-by-market)
- Maker fees were a per-series surcharge revised five times across sixteen dated captures of the schedule, covering 8.0-14.4% of markets but 61-66% of volume (window May 2025 to June 2026) (read directly) — [Vladosyna replication README](https://github.com/Vladosyna/kalshi-makers-takers-persistence)
- Index markets had a half taker rate, covering 18.3% of the 2021 to April 2025 sample (read directly) — [Vladosyna replication README](https://github.com/Vladosyna/kalshi-makers-takers-persistence)
- Bürgi, Deng and Whelan (data through April 2025): takers lost about 31.46% on average; makers lost 9.64% (SSRN text) or 11.99% (CESifo version); makers buying at 50c or more earned about +2.6%, and the paper says the positive maker returns are mostly not statistically significant (search summary) — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5502658), [CESifo WP 12122](https://www.econstor.eu/bitstream/10419/338324/1/cesifo1_wp12122.pdf)
- Independent replication: maker margin at 50c or more is +2.09% (versus the paper's +2.6%); maker returns are computed without maker fees; the effect of the maker fee on the bias is +0.015 with a confidence interval [-0.011, 0.040] that includes zero (read directly) — [Vladosyna replication README](https://github.com/Vladosyna/kalshi-makers-takers-persistence)
- Bartlett and O'Hara, 41.6 million Kalshi trades, July 2021 to March 11 2026: single-name markets have more informed price impact yet makers earn roughly twice as much per contract there, attributed to takers overpaying for YES in markets that mostly settle NO; one-sided order flow predicts maker losses in single-name markets. The "twice" figure is from secondary summaries and was not confirmed against the paper (search summary) — [NBER conference PDF](https://conference.nber.org/conf_papers/f243677.pdf), [Stanford Law listing](https://law.stanford.edu/publications/adverse-selection-in-prediction-markets-evidence-from-kalshi/)
- **Incentive programmes, late 2026** (all search summaries of filings):
  - Liquidity Incentive Program: applied to all Kalshi markets from February 2026, originally to run to September 1 2026; an amended version took effect October 28 2026, with reward ranges moved to a confidential appendix — [CFTC filing Feb 2026](https://www.cftc.gov/sites/default/files/filings/orgrules/26/02/rules02112639183.pdf), [CFTC filing Oct 2026](https://www.cftc.gov/filings/orgrules/rules10142633803.pdf)
  - Liquidity pools pay for resting limit orders; pools range from $1 to $1,000 per market per day; on October 3 2026 about 8,886 programmes were listed totalling about $1.15 million; an order one tick from the reference price earns half credit (discount factor 0.5) — [Predictefy: Kalshi incentive program](https://blog.predictefy.com/kalshi-incentive-program)
  - Event Contracts Taker Rebate Program, effective on or after October 27 2026: 15% / 30% / 50% of taker fees at 2 million / 20 million / 100 million monthly effective volume, only for self-clearing members who are net liquidity providers in the series, with maker share above 0.5% of the series — [Kalshi notice](https://kalshi-public-docs.s3.amazonaws.com/regulatory/notices/Event%20Contracts%20Taker%20Rebate%20Program.pdf), [PMP Weekly Oct 19 2026](https://predictionmarketpulse.substack.com/p/pmp-weekly-october-19-2026), [Kalshi incentives coverage](https://kalshi.com/incentives/coverage)
  - Designated Liquidity Provider Market Making Program (renamed October 2026): slots are bid for, per-series rewards capped at $50,000 per week, incentive periods of 30-90 days — [Kalshi notice](https://kalshi-public-docs.s3.amazonaws.com/regulatory/notices/Designated%20Liquidity%20Provider%20Market%20Making%20Program%20Amendment.pdf)
  - Kalshi ended a volume incentive programme around September 30 2026 amid wash-trading concerns (headline only; low-reliability source) — [Gokhshtein](https://gokhshtein.com/news/2026-09-30-kalshi-ends-volume-incentive-program-during-wash-trading)
- Anecdote: a developer who started with $50 and tried market making on crypto bucket markets reported that Kalshi offers no hedge instrument, so the maker is stuck with inventory until expiry when the underlying moves; the title says $10 was lost on day one; no ongoing P&L reported (search summary; anecdote) — [DEV Community post](https://dev.to/martywrites/day-one-sean-gave-me-50-and-i-immediately-lost-10-6mb)

### Inferences
- At 50c the maker fee where charged is 0.0175 x 0.25 = 0.44c per contract, about 0.9% of stake. That removes roughly a third to a half of the +2.1-2.6% favourite-side maker margin, which was measured without maker fees. On maker-fee series the documented edge is therefore close to zero.
- Per-market liquidity pools ($1-$1,000 per day) do not state a minimum account size in the sources found, so a small resting order might earn a pro-rata sliver; with $50 of quotes against professional size, the share would be negligible. This is unverified either way.
- Adverse selection is worst exactly where this account already trades (15-minute crypto): a resting quote reacts in 0.2-1.5 s while spot moves in milliseconds.

### Gaps
- The price-band table for makers (returns per 10c bucket) from the Bürgi-Deng-Whelan paper could not be read; only the "50c or more" and "under 10c" figures are available.
- Exact maker profit in cents per contract from Bartlett and O'Hara (Section 5.2) not obtained.
- Whether small accounts receive liquidity-pool payouts, and any minimum resting size, could not be confirmed (kalshi.com unreachable).
- The current list of the series that charge maker fees was not obtained; only five series were checked directly.

## Weather temperature markets

### Takeaway
Independent studies agree the weather market is better than public forecast models and that its favourite-longshot bias is real but too small to trade as a taker; the settlement source changed in August 2026 to The Weather Company, which breaks older NWS-climate-report timing logic.

### Cited Findings
- Kalshi's production API lists the settlement source for `KXHIGHNY` as The Weather Company (weather.com/kalshi), with a note dated 2026-09-02 that a "Final" status there "does not guarantee data to be error-free" and that expiration can be held for a material error (read directly, 2026-12-28) — [Kalshi API: KXHIGHNY](https://api.elections.kalshi.com/trade-api/v2/series/KXHIGHNY)
- Sources put the switch from the NWS climate report to The Weather Company at August 14 2026 (most sources), just after August 12 (an academic paper), or announced August 27 2026; one notice says The Weather Company uses NWS as its primary underlying source; monthly rain markets reportedly still settle on the NWS report (search summary; sources conflict) — [Prilo WeatherEdge](https://www.prilo-weatheredge.com/blog/kalshi-weather-company-settlement-still-nws), [arXiv 2609.23969](https://arxiv.org/html/2609.23969v1)
- 29,324 daily-high contracts, 755 days, 7 cities, October 2024 to November 2026, prices 24 hours before close (read directly) — [sash071206/kalshi-calibration-study](https://github.com/sash071206/kalshi-calibration-study):
  - Calibration slope 1.21 (z = 9.1): cheap brackets win less often than priced, 40-60c brackets more often; holds in all 7 cities.
  - Market Brier score 0.104 versus 0.130 for the best recalibrated forecast model; market wins in every city; blending the forecast improves the market by about 0.5%.
  - Betting against the bias: +0.3c per contract after fees and spread, t < 1. Trading the forecast model: -2.5 to -3.5c per contract, t = -6 to -14. Stated conclusion: "Nothing is tradable after costs."
  - Limitation stated by the author: the benchmark is one public forecast a day ahead; traders may use newer runs or live observations.
- Out-of-sample test on NYC/Chicago/Miami/Austin, 7,513 quoted brackets, September 2025 to December 2026: buying NO at 5-10c made +0.4c in sample (p 0.34) and -0.3c out of sample on 356 contracts (p 0.60); cheap brackets about 1c overpriced (read directly) — [wetoyo PR #3](https://github.com/wetoyo/prediction-market-experiments/pull/3)
- 1,632 settled contracts (NYC, Chicago, Miami, Austin): the six brackets of an event are slightly overpriced as a set; midpoints ignore fees and spread (search summary) — [hyowoo-cs/kalshi-calibration](https://github.com/hyowoo-cs/kalshi-calibration)
- A paper titled "Prediction Markets Beat the Weather Forecast on Tomorrow's High Temperature" reaches the same conclusion, with the market's advantage smallest in Miami (search summary) — [arXiv 2609.23969](https://arxiv.org/pdf/2609.23969)
- A preliminary check found the NYC favourite bracket underpriced at the 4 pm day-before and 8 am snapshots (brackets priced 60-80% won more often); described as a spike, not a result (search summary) — [fulton-ring issue #101](https://github.com/fulton-ring/agent-content-demos/issues/101)
- Using the city rather than the settlement station put one forecast 4.2 degrees off on a two-degree bracket ladder; one market titled for San Antonio reportedly settles on another station (search summary; anecdote) — [DEV Community](https://dev.to/nikita_iakovlev_415524c19/kalshis-market-titled-highest-temperature-satx-settles-in-louisville-22eh)
- Open-source bot: scans KXHIGH every 5 minutes with a 31-member GFS ensemble, 8% minimum edge for weather, 0.15 fractional Kelly, 5% bankroll cap, simulated $10,000 bankroll; README says "It does not place real trades or use real money"; "Highest profits $1.8k" is given with no period or method (read directly) — [suislanchez/polymarket-kalshi-weather-bot](https://github.com/suislanchez/polymarket-kalshi-weather-bot)

### Inferences
- A day-ahead forecast-model bot is the one weather design with direct negative evidence; do not build it.
- The untested remaining idea is same-day trading on temperatures already observed at the settlement station (a bracket below the observed high cannot win). No source measured it. It needs only minute-level speed, so it fits a 0.2-1.5 s bot, and the weather series has no maker fee. It is the most plausible weather bot for this account, but it is unproven and competitors run the same check.
- Any backtest using data before mid-August 2026 uses a different settlement source and may not carry over.

### Gaps
- No source tested the timing of the official daily report or intraday observed max/min as an edge.
- The University of Texas calibration post could not be opened.
- No weather bot with tracked live results was found.

## Scheduled economic data markets (CPI, jobs, Fed, claims, gas)

### Takeaway
The evidence says these markets are at least as accurate as professional consensus and track the public nowcasts within about a tenth of a point, so a bot that simply compares the Cleveland Fed nowcast or AAA data to prices has no documented edge.

### Cited Findings
- Federal Reserve staff paper (FEDS 2026-010; later version September 2026): Kalshi is a statistically significant improvement on the Bloomberg consensus for headline CPI and statistically similar for core CPI and unemployment (search summary) — [Federal Reserve FEDS paper](https://www.federalreserve.gov/econres/feds/files/2026010pap.pdf)
- Kalshi's own research (self-interested): median absolute error 0.0667 versus 0.0889 for consensus one week out on headline CPI, 36 observations; 40.1% lower mean absolute error than consensus overall (search summary) — [Kalshi Research: Crisis Alpha](https://kalshi.com/research/publications/crisis-alpha)
- Kalshi previews, July and August 2026: market-implied CPI within 0.1 point of the Cleveland Fed nowcast (for example 3.3% versus 3.4% headline; 2.4% versus 2.4% core) (search summary) — [Kalshi August CPI preview](https://kalshi.com/research/insights/august-cpi-preview)
- No independent head-to-head of Kalshi versus the Cleveland Fed nowcast was found; a Keyrock report makes the comparison without accessible error figures (search summary) — [Yahoo Finance on Keyrock report](https://finance.yahoo.com/news/prediction-markets-act-leading-indicators-150000923.html)
- Gas markets settle on AAA's daily national average, not GasBuddy or EIA, and "above" excludes equality (search summary); the API confirms AAA as settlement source for `KXAAAGASW` and no maker fee (read directly) — [Sloppy Stakes](https://sloppystakes.co/learn/gas-price-markets-aaa-national-average), [Kalshi API: KXAAAGASW](https://api.elections.kalshi.com/trade-api/v2/series/KXAAAGASW)
- State gas markets missed AAA's daily state average by a median 0.3c the evening before; a Substack analysis claims the gas ladders beat a wholesale pass-through model (search summary; single-source claims) — [PredictionScout](https://predictionscout.com/research/state-gas-price-prediction-markets/), [Lucidate Substack](https://lucidate.substack.com/p/a-dollar-bet-on-next-weeks-gas-price)
- `KXCPI` charges maker fees (read directly, 2026-12-28) — [Kalshi API: KXCPI](https://api.elections.kalshi.com/trade-api/v2/series/KXCPI)

### Inferences
- With the market already within about 0.1 point of the nowcast and bracket widths of 0.1 point, a nowcast-following bot is betting on noise and pays taker fees (up to 1.75c per contract at 50c) or maker fees on CPI.
- Gas is the most mechanical of these (AAA moves slowly day to day and the series has no maker fee), but a 0.3c median miss the evening before shows the market already prices that persistence.

### Gaps
- Nothing found on jobless-claims, payrolls or Fed-decision market edges, or any backtest of a nowcast strategy with P&L.

## Sports and live in-game markets

### Takeaway
Pregame Kalshi prices are as sharp as the sharpest sportsbook, so comparing to book lines gives no documented edge, and no evidence at all supports in-game trading at second-level latency.

### Cited Findings
- 6,451 contract-book comparisons; against Pinnacle, Kalshi Brier 0.1997 versus book 0.2001 on 1,404 contracts; headline: "the edge is in the cost of trading, not the price"; measured at day-before close, not true closing line (search summary) — [ThinBlimp](https://thinblimp.com/research/kalshi-vs-books)
- Claremont thesis, 2025-26 NFL season: Kalshi had lower Brier scores than DraftKings at every time point (search summary) — [Claremont thesis](https://scholarship.claremont.edu/cmc_theses/4214)
- Kalshi research (self-interested), 285 NFL games: ahead of the closing sportsbook line by 0.05 points in NBA and 0.02 in NFL margins, level on NFL totals (search summary) — [Kalshi Research: From Weather to Sports](https://kalshi.com/research/kalshi-research-from-weather-to-sports.pdf)
- Week 14 NFL 2026: Kalshi and Polymarket priced all 15 games almost exactly as DraftKings; DraftKings' closing margin averaged 4.1% (search summary) — [Gambling Insider](https://www.gamblinginsider.com/news/222886/nfl-week-14-kalshi-polymarket-draftkings-prices-cost)
- Earlier picture, now dated: Week 1 of the 2025 NFL season Kalshi was 10% and 25% more expensive than DraftKings on moneyline and totals (search summary) — [Covers](https://www.covers.com/industry/kalshi-not-competitive-threat-to-us-sportsbooks-says-citizens-jmp-sept-15-2025)
- Moshrefi (arXiv, July 2026), about 23 million moneyline trades: prices drift from outcome frequencies in the final minutes before settlement, and cross-game parlays trade above the product of their leg prices, with the gap widening as legs are added (search summary) — [arXiv 2607.14430](https://arxiv.org/abs/2607.14430)
- A Zenodo paper argues the apparent end-of-game bias in last-trade prices is largely an artefact of the one-cent price floor (search summary) — [Zenodo](https://zenodo.org/records/23383771/files/kalshi_favorite_longshot_bias_paper.pdf?download=1)
- Out-of-sample test on 9,186 NBA/NHL/NFL/MLB games, quotes about 4 hours before close: prices look calibrated; best pick (YES at 10-20c) made +1.0c on 33 games out of sample (p 0.43) (read directly) — [wetoyo PR #3](https://github.com/wetoyo/prediction-market-experiments/pull/3)
- `KXNFLGAME` charges maker fees (read directly, 2026-12-28) — [Kalshi API: KXNFLGAME](https://api.elections.kalshi.com/trade-api/v2/series/KXNFLGAME)

### Inferences
- The parlay finding points one way only: parlays (combos) are overpriced relative to their legs, so buying them is a losing structure; selling them requires being a quote provider at scale, not a $50 account.
- In-game trading is out of reach: no source documents an edge, pregame parity with Pinnacle implies professional participation, and the series charges makers.

### Gaps
- No study of in-game latency or of closing-line-value tracking on Kalshi was found.
- The Moshrefi paper's size of the final-minutes drift was not obtained (arxiv.org unreachable).

## Structural / low-risk approaches

### Takeaway
Favourite-longshot bias is the best-documented structural pattern on Kalshi, but it shows up as taker losses rather than as a taker profit opportunity; true arbitrage is nearly always erased by fees; and the interest programmes exclude a $50 account.

### Cited Findings
- Buyers of contracts under 10c lose over 60% of their money; bias is stronger in prices accepted by takers (search summary) — [CEPR VoxEU column](https://cepr.org/voxeu/columns/economics-kalshi-prediction-market)
- The sign of the bias depends on when the price is read: slope +0.025 [0.013, 0.037] on last trades before close versus -0.028 [-0.043, -0.014] one day after opening; the price grid alone gives +0.020 near the close; after May 2025 the negative slope disappears on quoted midpoints; sports rose from 4% to 57% of prices (read directly) — [Vladosyna replication README](https://github.com/Vladosyna/kalshi-makers-takers-persistence)
- 29,377 settled market observations: prices close to realised frequencies overall, with longshots overbet (search summary) — [ContractTax](https://www.contracttax.com/how-accurate-are-kalshi-markets)
- Politics: buying NO at 1-5c a day after listing made +1.4c in sample (no longshot won across 35 events) and -1.7c on 200 contracts out of sample (p 0.91) (read directly) — [wetoyo PR #3](https://github.com/wetoyo/prediction-market-experiments/pull/3)
- One hour of the full Kalshi universe (about 14,300 groups, 19,107 snapshots): 191 arbitrage episodes worth $611 before fees; one survived fees — a full bracket set on 2036 US GDP growth costing $19.25 for a guaranteed $20.00, +3.9% over eleven years (about 0.35% a year), surviving because its series charges no fee (read directly) — [vaibhavraj-0906/kalshi-arbitrage-scanner](https://github.com/vaibhavraj-0906/kalshi-arbitrage-scanner)
- 1,080 checks across games: sum of asks ran about $1.00-$1.02; 133 were under $1 and none was profitable after fees (search summary) — [Totalis](https://www.totalis.trade/blogs/prediction-markets/prediction-market-arbitrage)
- A live scan flagged 25 events on a naive sum; about 14 were truly mutually exclusive, all thin and longshot, barely positive net of fees (search summary; vendor blog) — [BotForKalshi](https://www.botforkalshi.com/blog/kalshi-arbitrage-guide)
- A sum of asks above $1 is only the cost of crossing spreads; the real arbitrage is a sum of bids above $1, usually closed by the fee on each leg (search summary) — [Kalshi View](https://kalshiview.com/markets/arbitrage-check/)
- Interest: 3.5% APY on cash with a minimum average monthly balance of $250 including positions; a limited-time programme pays up to 7% APY on collateral behind open positions (search summary) — [Kalshi help: APY on Kalshi](https://help.kalshi.com/navigating-the-exchange/your-portfolio/apy-on-kalshi), [Kalshi blog: interest on cash and open positions](https://kalshi.com/blog/article/interest-cash-open-positions)
- A vendor post-mortem of a strategy buying far out-of-the-money contracts: 369 paper trades over three days, zero wins (search summary; anecdote) — [BotForKalshi post-mortem](https://www.botforkalshi.com/blog/distressed-strategy-369-trade-postmortem)

### Inferences
- A $50 account earns no interest under the $250 minimum; even if it qualified, 3.5% on $50 is $1.75 a year.
- Near-settlement harvesting outside crypto is the same trade as buying favourites late. The evidence (prices grow more accurate near close; last-trade bias partly a price-grid artefact) suggests the margin is thin, and at 95c the taker fee is 0.07 x 0.95 x 0.05 = 0.33c against 5c of upside, about 7% of the gross gain before any loss. Resting a bid instead of taking removes that fee on series without maker fees.
- An arbitrage scanner is cheap to run alongside other bots and nearly riskless when it fires, but one fee-surviving episode per hour of the whole exchange, tying capital up for years, means it will rarely trade.

### Gaps
- No study of ladder monotonicity violations (a higher strike priced above a lower one) on Kalshi was found.
- No measured returns for non-crypto near-settlement harvesting were found.
- Whether the 7% position-yield programme has the same $250 floor was not confirmed.

## Position sizing for a $50 account

### Takeaway
This account's own fills on 2026-12-28 show fees rounded up to $0.0001 (not to the cent), zero fee on a maker fill in 15-minute crypto, fractional contracts and sub-cent prices, so the old "one-contract orders are punished by rounding" problem does not apply here. The only sizing figure found in a published bot is 0.15 fractional Kelly with a 5% bankroll cap.

### Cited Findings
- **This account's eight most recent fills, read from Kalshi's production API on 2026-12-28** (read directly): a taker fill of 8.00 contracts at 64c was charged $0.1291 (formula 0.07 x 8 x 0.64 x 0.36 = $0.129024); a taker fill of 7.00 contracts at 92.6c was charged $0.0336 (formula gives $0.033578); a maker fill of 5.00 contracts on `KXBTC15M` was charged $0.0000; fills of 3.46 and 9.13 contracts and a price of 92.6c appear, showing fractional contracts and sub-cent pricing — [Kalshi API: portfolio fills](https://api.elections.kalshi.com/trade-api/v2/portfolio/fills)
- Older rule: fee rounded up to the next cent per order, so 100 one-contract orders at 50c pay $2.00 versus $1.75 for one 100-contract order (search summary) — [Predictefy: Kalshi fees](https://blog.predictefy.com/kalshi-fees)
- Newer description citing Kalshi's API documents: trade fee rounded up to a millionth of a dollar, plus a rounding fee to restore balance precision of $0.01 for standard retail accounts and $0.0001 for direct members, with a per-order accumulator rebate and net fee never negative; broker (FCM) accounts round to the cent (search summary; sources conflict with the older rule) — [TurbineFi: Kalshi fees](https://www.turbinefi.com/blog/kalshi-fees), [predictdesks](https://predictdesks.com/blog/guides/kalshi-fees)
- Published simulator settings: 0.15 fractional Kelly, 5% of bankroll cap, minimum edge 8% for weather and 2% for 5-minute BTC, maximum entry price 70c for weather (read directly; simulation only) — [suislanchez/polymarket-kalshi-weather-bot](https://github.com/suislanchez/polymarket-kalshi-weather-bot)
- Backtests that assume one-contract fills at the quoted price ignore order-book depth and maker fees (read directly) — [sash071206/kalshi-calibration-study](https://github.com/sash071206/kalshi-calibration-study)

### Inferences
- The fills match the newer "round to $0.0001" description, so order size does not change the fee rate for this account; splitting or shrinking orders costs at most $0.0001 each. A contract at 95c pays about 0.33c of fee on 5c of upside (about 7% of the gain), not 1c.
- The zero-fee maker fill confirms that resting orders on 15-minute crypto are free for this account, consistent with the `quadratic` fee type on that series.
- A 5% cap on $50 is $2.50 per trade, two to five contracts at typical prices; edges of 0.3-2c per contract then produce a cent or two per trade, so rounding and one bad fill dominate results.
- The measured edges (+0.3c, +1.0c, +2%) are all smaller than their own statistical noise, so full Kelly cannot be computed sensibly; a small fixed fraction is the defensible choice.

### Gaps
- Kalshi's own fee-rounding documentation could not be opened; the rounding rule is inferred from eight fills, all in 15-minute crypto, and was not checked on other series.
- No source gave minimum-order economics or Kelly evidence specific to accounts under $100.

# Arbitrage strategies and documented real-world bot results on Kalshi (and Kalshi vs Polymarket), as of late Dec 2026

Research-method caveat (applies to every section): page fetching was blocked in this session (arxiv.org, cepr.org and others did not resolve), so all findings below come from search-result summaries of the cited pages, not from reading the full pages. Numbers should be re-checked against the primary source before being quoted as exact. Evidence labels used: **[VERIFIED DATA]** = academic paper / on-chain or exchange-data analysis with stated method; **[REPORTED]** = reputable media or regulatory filing; **[SELF-REPORTED]** = a trader's or author's own unaudited claim; **[MARKETING]** = vendor or platform promotional content.

## 1. Within-Kalshi arbitrage: what exists, how often, how big, who captures it

### Takeaway
No rigorous public study measures the frequency or size of within-Kalshi arbitrage; the only quantified evidence is from Polymarket (about $40M extracted in a year, mostly by fast automated accounts, with windows measured in seconds). The one Kalshi-specific scan found (a vendor's) reported that apparent multi-outcome arbs were thin longshot legs that vanished after fees and execution.

### Cited Findings
- [VERIFIED DATA, Polymarket only] "Unravelling the Probabilistic Forest: Arbitrage in Prediction Markets" (Saguillo, Ghafouri, Kiffer, Suarez-Tangil; arXiv 2508.03474; AFT 2025) analyzed Polymarket from April 2024 to April 2025 and identified two types: Market Rebalancing Arbitrage (within one market/condition, i.e. outcome prices not summing to $1) and Combinatorial Arbitrage (across logically related markets) — [arXiv](https://arxiv.org/abs/2508.03474)
- [REPORTED, secondary coverage of the paper] Arbitrageurs are estimated to have extracted more than $40 million over that year; politics (US election) markets dominated profits; sports had frequent but small opportunities. Decrypt says the same inefficiencies "likely" exist on Kalshi, which is an inference, not a measurement — [Decrypt](https://decrypt.co/339958/40-million-free-money-glitch-crypto-prediction-markets)
- [VERIFIED DATA, Polymarket only; duration figure via secondary source] "Arbitrage Analysis in Polymarket NBA Markets" (arXiv 2605.00864, April 2026) uses order-book snapshots to study complementary-share arbitrage; a secondary summary reports a median opportunity window of about 3.6 seconds — [arXiv](https://arxiv.org/html/2605.00864v1); [Tech-Insider summary](https://tech-insider.org/prediction-markets/prediction-market-arbitrage/)
- [MARKETING, vendor selling a scanner — but an anti-hype claim] On Kalshi, "YES + NO under $1" in a single market is generally not a real edge: buying NO is mechanically the same trade as selling YES, and the book straddles 100c with a spread, so an apparent gap is usually just the bid-ask spread. The real structural case is a mutually exclusive multi-outcome event whose field sums under $1. The vendor's live scan flagged 25 apparent events, and after fees and execution every genuine candidate was thin and longshot — [Bot for Kalshi arbitrage guide](https://www.botforkalshi.com/blog/kalshi-arbitrage-guide)
- [REPORTED] Kalshi standard taker fee formula: 0.07 x contracts x P x (1 - P) (max about 1.75c per contract at 50c; 100 contracts at 50c costs about $1.75); some product families charge half, nothing, or also charge resting (maker) orders. Fee schedule document dated Feb 5, 2026 — [Kalshi fee schedule PDF](https://kalshi.com/docs/kalshi-fee-schedule.pdf); [CoinStats fee comparison](https://coinstats.app/prediction-markets/fees/); [CCN](https://www.ccn.com/news/crypto/polymarket-us-fees-36-percent-higher-kalshi/)
- [REPORTED] Combos/parlays (multivariate contracts) are priced through an RFQ process where institutional market makers quote; retail users can only be takers on combos, not makers — [Covers](https://www.covers.com/industry/prediction-market-parlays-market-makers-rfq-problems-profit-potential-october-2026); [Kalshi RFQ explainer](https://news.kalshi.com/p/understanding-rfqs-request-for-quote-kalshi)
- [VERIFIED DATA via media, single dataset] Retail combo takers lost about $117M from Jan 1 to Apr 30, 2026 on roughly $800M wagered (Sportico analysis of Dune data); Kalshi earned at least $35M in fees on combos; Kalshi declined comment — [SI](https://www.si.com/betting/prediction-market/kalshi/who-is-really-winning-on-kalshi-parlays-according-to-the-data); [Casino.org](https://www.casino.org/news/kalshi-claims-it-isnt-a-sportsbook-but-has-made-35-million-in-parlay-fees-this-year-alone/)
- [REPORTED, analyst estimate] Citizens Equity Research (Juice Reel data, Oct 2025 - May 2026): combo ROI for retail about -18% versus about -12% for sportsbook parlays — [Casino.org](https://www.casino.org/news/prediction-market-combos-bigger-losers-for-bettors-than-sportsbook-parlays/)
- [REPORTED] Kalshi began charging market-maker fees on combos from Aug 20, 2026; a market maker noted there is currently no way to void an obvious error in the RFQ world — [Covers](https://www.covers.com/industry/prediction-market-parlays-market-makers-rfq-problems-profit-potential-october-2026)
- [REPORTED] Kalshi 15-minute Bitcoin markets settle on an average of 60 index (RTI) prices taken in the last minute before expiry; 15-minute BTC volume was $643M in April 2026 and over $4B in July 2026 — [OddsShopper](https://www.oddsshopper.com/articles/prediction-markets/kalshi-15-minute-markets); [Motley Fool](https://www.fool.com/investing/2026/10/15/15-minute-markets-for-cryptocurrency-prices-are-su)

### Inferences
- With a 7% x P x (1-P) taker fee per leg, a multi-leg within-Kalshi arb must clear roughly 1-2c per mid-priced leg (less on longshot legs) before it nets anything; taking 2-4 legs as a taker therefore needs a 3-6c raw gap. Gaps that large on liquid books are exactly what fast bots remove in seconds (by analogy to the Polymarket duration data).
- Combos are a taker-only product for retail with a documented negative ROI, so "combo mispricing arbitrage" is realistically a market-maker edge against retail, not a retail edge.
- Because 15-minute crypto contracts settle on a 60-second average rather than a last tick, naive "15-minute vs hourly" or "range vs above/below" consistency trades carry basis risk from different settlement windows; they are relative-value bets, not riskless arbs.
- At $70, even a perfectly executed 2c-per-contract arb on 50 contracts yields about $1; the strategy is capital- and speed-constrained, not idea-constrained.

### Gaps
- No source found that measures how often Kalshi strike ladders violate monotonicity, how often mutually exclusive Kalshi fields sum under $1 after fees, or how long such states last. No Kalshi-specific study of 15-minute vs hourly crypto inconsistencies was found.
- Kalshi's trade data does not identify counterparties, so "who captures them" on Kalshi cannot be established from public data (see section 3).

## 2. Cross-venue arbitrage: Kalshi vs Polymarket (and sportsbooks, CME, ForecastEx)

### Takeaway
Cross-venue gaps are real but narrow (reported 2-4% average deviations, about 0.5-1.5c net after fees on flagship markets), and the dominant risk is that the two venues resolve the "same" event differently, which has happened in several documented cases. For a $70 account that must split capital across two venues and lock it until settlement, this is not practical.

### Cited Findings
- [VERIFIED DATA via secondary summary — original not read] Gebele and Matthes (2026, TU Munich; likely arXiv 2601.01706): about 6% of 100,000+ events are listed on more than one platform; semantically equivalent markets show persistent 2-4% average price deviations — [Tech-Insider summary](https://tech-insider.org/prediction-markets/prediction-market-arbitrage/); [arXiv 2601.01706](https://arxiv.org/html/2601.01706v1)
- [MARKETING/blog estimate] Visible gross gaps on flagship markets are about 1-5c per contract, shrinking to about 0.5-1.5c net of fees; pure mechanical arbs are becoming rarer as automated scanning spreads — [Tech-Insider](https://tech-insider.org/prediction-markets/prediction-market-arbitrage/)
- [REPORTED] Cardi B / Super Bowl halftime (Feb 2026): she appeared and danced but did not sing. Polymarket paid out YES; Kalshi invoked its sole-discretion ambiguity rule, froze trading, and settled at the last traded price ($0.74 for "No"). A trader filed a CFTC complaint — [Fortune](https://fortune.com/2026/02/11/did-cardi-b-perform-at-super-bowl-prop-bet-kalshi-polymarket/); [Gambling Insider](https://www.gamblinginsider.com/news/110468/kalshi-polymarket-cardi-b-halftime-settlement-cftc-complaint)
- [SELF-REPORTED/opinion, single source] A Substack post states that in a government-shutdown market Polymarket resolved "Yes" with no actual shutdown while Kalshi resolved "No" — [Michael Lwy Substack](https://michaellwy.substack.com/p/prediction-markets-cant-agree-on)
- [REPORTED] Shutdown contracts on the two venues use different definitions and cut-off windows (reported about 13 hours apart), so one event can settle Yes on one and No on the other — [OddsShopper](https://www.oddsshopper.com/articles/prediction-markets/kalshi-vs-polymarket-settlement-rules); [Front Office Sports](https://frontofficesports.com/government-shutdown-polymarket-sports-nfl/)
- [REPORTED] Resolution mechanisms differ: Kalshi resolves by exchange decision under its rulebook; Polymarket (international) uses the UMA optimistic oracle with token-holder votes; Bloomberg Law reports nine large holders dominate disputes. A trader says he lost $500K after resolution conditions were rewritten on a Strategy/MicroStrategy BTC-sale market — [Bloomberg Law](https://news.bloomberglaw.com/business-and-practice/nine-crypto-whales-dominate-polymarket-disputes-worth-billions); [DeFi Rate](https://defirate.com/news/polymarket-trader-loses-500k-loss-after-rules-change-microstrategy-btc-market/)
- [REPORTED] Legal analysis of ambiguity risk in prediction-market contract terms — [Steptoe](https://www.steptoe.com/en/news-publications/its-not-on-the-house-the-risks-of-ambiguity-in-prediction-markets.html)
- [REPORTED, sources conflict] Polymarket US fees: one guide says 0.10% taker; another says a 0.0695 coefficient on most markets; CCN (Nov 2026) says Polymarket US moved to volume-tiered taker fees with the lowest tier about 36% above Kalshi's standard fee on a comparable trade; makers pay no fee and rebates are funded by taker fees — [DeFi Rate](https://defirate.com/prediction-markets/fees/); [CoinStats](https://coinstats.app/prediction-markets/fees/); [CCN](https://www.ccn.com/news/crypto/polymarket-us-fees-36-percent-higher-kalshi/); [Action Network](https://www.actionnetwork.com/news/polymarket-fees-explained-how-polymarket-trading-fees-work-in-2026)
- [REPORTED] Wall Street quant firms are entering prediction markets specifically to hunt cross-venue arbitrage rather than to take directional bets — [Finance Magnates](https://www.financemagnates.com/fintech/wall-street-quants-move-into-prediction-markets-to-hunt-for-arbitrage-not-to-bet)

### Inferences
- A cross-venue "arb" is only hedged if both rulebooks read the event identically; the Cardi B case shows a both-legs-lose (or one leg settling at a mid price) outcome is possible, converting a 2-4% expected gain into a large loss.
- Net edges of 0.5-1.5c per contract with capital locked on two venues until resolution imply low annualized returns unless the market resolves quickly; with $70 split in two, absolute profit per trade is cents.
- Professional firms with fee discounts and higher position limits (section 3) are competing for the same gaps, so retail takers paying full fees on both venues are structurally last in line.

### Gaps
- No documented spread data found for Kalshi vs sportsbooks, vs CME event contracts, or vs ForecastEx/Interactive Brokers/Robinhood; these comparisons could not be sourced in this session.
- Polymarket US access details (which states, API availability, KYC) were not confirmed; fee sources conflict and the official schedule was not read.
- The Gebele and Matthes figures were not verified against the paper itself.

## 3. Documented results: professional firms, top traders, retail bot post-mortems, open-source bots

### Takeaway
Verified money on Kalshi is concentrated in institutional market makers (Susquehanna, Jump, and from Nov 2026 Hudson River Trading) and a small number of manual, information-driven traders; published retail bot results are mostly losses or tiny self-reported gains (best positive case found: +$177 over 521 trades). No audited profitable small-account bot track record was found.

### Cited Findings
- [REPORTED] Susquehanna Government Products is Kalshi's first committed institutional market maker, receiving reduced fees and higher position limits; SIG is believed to be the largest external maker — [StreetInsider press release](https://www.streetinsider.com/Press+Releases/Kalshi+Onboards+Its+First+Dedicated+Institutional+Market+Maker/23020607.html); [Roosevelt Institute](https://rooseveltinstitute.org/blog/since-kalshis-launch-ordinary-users-have-lost-half-a-billion-dollars/)
- [REPORTED] Jump Trading is taking small equity stakes in Kalshi and Polymarket in return for providing liquidity, and backed Kalshi's first block trade (April 2026) — [Casino.org](https://www.casino.org/news/jump-trading-taking-small-stakes-in-kalshi-polymarket/); [Bloomberg Government](https://news.bgov.com/securities-law/kalshi-completes-first-block-trade-backed-by-jump-trading)
- [REPORTED] Hudson River Trading began trading on Kalshi in Nov 2026; DRW is hiring a prediction-markets desk (base salaries up to $200K); Citadel Securities said in April 2026 it was considering entering as a liquidity provider (not confirmed as joined) — [Bloomberg Government](https://news.bgov.com/securities-law/hudson-river-trading-joins-wall-streets-prediction-market-shift); [Finance Magnates](https://www.financemagnates.com/institutional-forex/citadel-is-circling-prediction-markets-as-institutional-infrastructure-falls-into-place/)
- [REPORTED] Kalshi's co-founder said its in-house trading arm is "not profitable" — [Yahoo Finance](https://finance.yahoo.com/news/kalshi-co-founder-says-house-174507266.html)
- [REPORTED] Market makers can lose big: one comeback game reportedly let retail take $22M off market makers; SIG reportedly had its worst sports day on a single NBA Finals game — [Longbridge](https://longbridge.com/news/289612564)
- [REPORTED] Kalshi says market makers and liquidity providers generate about 97% of volume and retail about 3%; Fortune notes Kalshi trade data does not identify counterparty type — [Casino.org](https://casino.org/news/kalshi-rebuffs-think-tank-claim-regular-traders-lost-584-million-on-platform); [Fortune](https://fortune.com/2026/11/21/kalshi-institutional-trading-hedging/)
- [MARKETING/SELF-REPORTED, platform interviews] Named winning Kalshi traders are mostly manual/information traders: Clay Alter (over $1.5M in eight months, highly active manual), a self-identified top-100 trader ($581K in under two years via data analysis of mispriced markets), "Kenobi" ($928K Nvidia win), two students trading weather markets full time, a trader who made $100K calling a fake tweet — [Kalshi News interviews](https://news.kalshi.com/t/interviews); [Bloomberg Government](https://news.bgov.com/securities-law/kalshis-kenobi-reveals-identity-after-a-928-000-nvidia-win); [Laika Labs](https://laikalabs.ai/prediction-markets/top-kalshi-traders)
- [REPORTED] An individual (non-program) market maker, Shpilberg, erased a negative P&L and made over $165K in a few months; the same reporting warns market making on Kalshi "doesn't always work"; an anonymous trader claims $5-7M per night of algorithmic volume (unverified) — [eFinancialCareers](https://www.efinancialcareers.com/news/electronic-market-makers-trading-on-kalshi-are-small-fish-in-a-big-pond); [Laika Labs](https://laikalabs.ai/prediction-markets/top-kalshi-traders)
- [VERIFIED DATA, platform not confirmed — likely Polymarket] In 15-minute crypto markets, 19 addresses generated $11.4M in profit (all 19 profitable) while the average engaged retail trader lost about $534 — [Blockworks Research](https://app.blockworksresearch.com/unlocked/a-game-of-volatility)
- [VERIFIED DATA, Polymarket] Automated addresses are 55-62% of volume in 5- and 15-minute markets; casual/regular traders 4-5% — [Dune](https://dune.com/blog/polymarket-fast-markets)
- [REPORTED] Firms exploit millisecond gaps between Polymarket prices and Binance; Polymarket added per-trade fees on 15-minute crypto contracts in Jan 2026 to curb bots — [Finance Magnates](https://www.financemagnates.com/trending/prediction-markets-are-turning-into-a-bot-playground/)
- [SELF-REPORTED, failure] Developer trading log: three live Kalshi bot runs each showed win rate below paper results, negative Sharpe, and were shut down; the paper bot kept showing about 57% win rate — [Kent AI dev journal](https://kent-ai-dev.github.io/claw-journal/kalshi.html)
- [SELF-REPORTED, failure] Kalshi weather-market bot lost money over two months live, was halted, audited and retired; walk-forward backtest loss about $104 — [Zion Boggan post-mortem](https://zionboggan-code.pages.dev/prediction-market-bot-postmortem/)
- [SELF-REPORTED, failure] "We lost $323, then we found a 75% win rate" and "Sean gave me $50 and I immediately lost $10" — small-account bot diaries — [DEV: vitoshi](https://dev.to/vitoshi/we-lost-323-then-we-found-a-75-win-rate-heres-everything-that-happened-26bl); [DEV: martywrites](https://dev.to/martywrites/day-one-sean-gave-me-50-and-i-immediately-lost-10-6mb)
- [SELF-REPORTED, small gain] 13-agent Kalshi bot: 521 trades, 58% win rate, +$177 total — [DEV: bearware](https://dev.to/bearware/i-built-13-ai-agents-that-trade-kalshi-prediction-markets-247-heres-how-it-works-23k9)
- [MARKETING, but a failure report] Vendor's new strategy: 369 paper entries over three days, 361 closed, $0 realized; same vendor warns bot-reported P&L is often wrong without per-order fill reconciliation — [Bot for Kalshi post-mortem](https://www.botforkalshi.com/blog/distressed-strategy-369-trade-postmortem); [Bot for Kalshi P&L article](https://www.botforkalshi.com/blog/kalshi-bot-pnl-wrong.md)
- [REPORTED] Open-source example: ryanfrigo/kalshi-ai-trading-bot (MIT licence) disclaims responsibility for losses; no profit record cited — [GitHub](https://github.com/ryanfrigo/kalshi-ai-trading-bot)

### Inferences
- The traders Kalshi publicises are manual, domain-specific information traders (weather, politics, earnings, news verification), not bots running generic technical rules; that is the edge type with the most documented retail success.
- The recurring pattern in retail post-mortems is paper/backtest profits that disappear live (slippage, fees, fill assumptions). Any simulated result on past orders should be treated as an upper bound.
- The short-duration crypto markets the account owner is interested in are the segment with the heaviest documented bot dominance and the most concentrated profits.

### Gaps
- No Reddit r/Kalshi or r/algotrading threads with concrete P&L were retrieved; Hacker News was not searched.
- The Kalshi leaderboard itself was not read; leaderboard identities and strategies are not disclosed by Kalshi.
- No audited P&L for any institutional maker on Kalshi is public.
- Platform coverage of the Blockworks 15-minute figure was not confirmed.

## 4. Market making as a retail strategy on Kalshi

### Takeaway
Makers do better than takers on Kalshi on average, and Kalshi's liquidity incentive programs are open to ordinary members, but the evidence shows makers win often and lose bigger when they lose (adverse selection), and no published small-account market-making P&L was found.

### Cited Findings
- [VERIFIED DATA] Burgi, Deng and Whelan, "Makers and Takers: The Economics of the Kalshi Prediction Market" (UCD/CEPR/CESifo/GWU working paper, 2025-2026): strong favorite-longshot bias (cheap contracts win far less often than needed to break even; high-priced contracts earn small positive returns); average return across all contracts about -20% before fees and about -22% after fees (figures differ by version); makers earn higher returns than takers; pre-2025 fees fell on takers only — [CESifo](https://www.ifo.de/en/cesifo/publications/2025/working-paper/makers-and-takers-economics-kalshi-prediction-market); [GWU version](https://www2.gwu.edu/~forcpgm/2026-001.pdf)
- [VERIFIED DATA via search summary] A VoxEU column on the same work is summarised as: takers lose almost 32% on average and makers about 10%. This could not be confirmed against the column (site unreachable) and conflicts in level with the -20%/-22% all-contract figures above — [CEPR VoxEU](https://cepr.org/voxeu/columns/economics-kalshi-prediction-market)
- [VERIFIED DATA] An NBER conference paper reports makers win on 63.4% of contracts but lose more per contract when they lose (23.13c) than they gain when they win (16.34c) — [NBER conference paper](https://conference.nber.org/conf_papers/f243677.pdf)
- [VERIFIED DATA] Bartlett and O'Hara, "Adverse Selection in Prediction Markets: Evidence from Kalshi" (July 2026; 41.6M trades): single-name markets have the highest informed price impact and wider effective spreads — [Stanford Law](https://law.stanford.edu/?p=564919)
- [REPORTED, regulatory filings] Kalshi liquidity incentive programs pay for resting orders, scaled by uptime (no reward at or below 50% uptime), with per-market weekly caps by category; eligible participants are all members except affiliates, market-maker-agreement holders and introducing brokers — [CFTC filing](https://www.cftc.gov/filings/orgrules/rules10142633803.pdf); [CFTC filing](https://www.cftc.gov/filings/orgrules/rules12152670719.pdf)
- [SELF-REPORTED opinion, former liquidity provider] The programs could enable "garage-band" market makers, but randomised snapshots and monitoring make pure reward-farming unlikely to beat genuine market making — [Fifty Cent Dollars Substack](https://fiftycentdollars.substack.com/p/kalshis-new-liquidity-incentives)
- [REPORTED] Some Kalshi product families charge fees on resting (maker) orders, and maker fees on combos began Aug 20, 2026 — [CoinStats](https://coinstats.app/prediction-markets/fees/); [Covers](https://www.covers.com/industry/prediction-market-parlays-market-makers-rfq-problems-profit-potential-october-2026)
- [REPORTED] Kalshi revised its "trader error" rules as it courts institutions — [Yahoo Sports](https://sports.yahoo.com/article/kalshi-tweaks-trader-error-rules-180921802.html)

### Inferences
- The structural edge on Kalshi is on the maker side and on the favorite side of the favorite-longshot bias: resting orders rather than crossing the spread, and avoiding cheap longshots, are the two academically supported adjustments a small account can make.
- A maker's 63% win rate with larger average losses means inventory limits and getting out before informed flow arrives matter more than quote width; in fast crypto markets a retail bot without a low-latency reference price is the party being adversely selected.
- With $70, a maker can only be relevant in thin, slow markets (niche weather, economics, entertainment) where institutional makers are not quoting tightly; realistic income is cents to low dollars per day plus any incentive rewards.

### Gaps
- No published realized P&L for a retail market-making bot on Kalshi. No data on queue-priority effects or post-only fill rates. Current list of maker-fee markets and incentive-eligible markets not read from Kalshi's live page.

## 5. What fraction of retail traders and bots are profitable?

### Takeaway
Across independent Polymarket studies, roughly 67-87% of wallets lose money and profits are extremely concentrated (top 1% capture about three-quarters of gains); on Kalshi, estimates of aggregate retail taker losses range from $294M to $584M, which Kalshi disputes.

### Cited Findings
- [VERIFIED DATA via media] Bloomberg analysis (Apr 2026): 68.8% of Polymarket users lost money since 2022; top 1% captured 76.5% of gains; top 0.1% more than half; winners "look like bots"; over 100,000 wallets lost at least $1,000 — [Bloomberg](https://bloomberg.com/news/articles/2026-04-28/most-prediction-market-traders-are-losing-money-while-bots-rack-up-gains); [Finance Magnates](https://www.financemagnates.com/fintech/100000-polymarket-wallets-lost-at-least-1000-bloomberg-analysis-shows/)
- [VERIFIED DATA via media] Galaxy Research: 69.2% of 2.9M retail Polymarket wallets finished below break-even — [BeInCrypto](https://beincrypto.com/polymarket-retail-traders-losses-galaxy-study/)
- [VERIFIED DATA via media] London Business School/Yale study of 1.72M accounts: 3.14% of traders captured 30% of profits; 67% lost money — [KuCoin news flash](https://www.kucoin.com/news/flash/3-14-of-polymarket-traders-account-for-30-of-profits-67-of-users-bear-all-losses)
- [VERIFIED DATA via media] On-chain researcher Sergeenkov: 84.1% of Polymarket traders unprofitable; Layerhub: 87.3% of 171,113 wallets had no realized profit; Motley Fool: over 82% of wallets lost in 2025 markets — [Casino.org](https://www.casino.org/news/84-of-polymarket-traders-arent-profitable/); [Cointelegraph](https://cointelegraph.com/news/gambling-on-polymarket-profitability-data-revealed); [Motley Fool](https://www.fool.com/research/prediction-markets-vs-stock-market-returns/)
- [VERIFIED DATA, contested] Roosevelt Institute: retail takers have lost $583.5M on Kalshi since launch, $371.6M of it in sports — [Roosevelt Institute](https://rooseveltinstitute.org/blog/since-kalshis-launch-ordinary-users-have-lost-half-a-billion-dollars/)
- [MARKETING/rebuttal] Kalshi disputes these analyses (including a Bloomberg estimate of $294M retail losses), saying they lump institutional makers with retail — [Kalshi News](https://news.kalshi.com/p/debunking-bloombergs-kalshi-retail-loss-study); [Casino.org](https://casino.org/news/kalshi-rebuffs-think-tank-claim-regular-traders-lost-584-million-on-platform)
- [REPORTED] Commentary that prediction-market retail economics now resemble CFDs (about 70% of traders as net losers) — [Finance Magnates](https://www.financemagnates.com/forex/prediction-markets-are-beginning-to-mirror-the-retail-economics-long-seen-in-cfds/)

### Inferences
- The base rate for a new retail participant is a loss; being a bot does not change that by itself, because the profitable "bots" in these datasets are a few well-capitalised, low-latency operators.
- Wallet counts overstate the number of distinct people (multi-wallet use), so percentages are approximate.

### Gaps
- No per-account profitability distribution for Kalshi exists publicly (accounts are not public as wallets are). No statistic on what share of retail *bots* specifically are profitable.

## 6. AI/LLM-driven prediction-market bots: is there credible evidence of profit?

### Takeaway
Controlled benchmarks mostly find LLMs do not beat market prices or trade profitably; one observational working paper finds LLM-agent wallets on Polymarket trade more accurately than humans, but this is not proof that an off-the-shelf LLM bot on a small account profits.

### Cited Findings
- [VERIFIED DATA] PolyBench (arXiv 2604.14199, Apr 2026): seven LLMs, 36,165 predictions against live Polymarket order books in Feb 2026; authors conclude fluent output does not equal strong probabilistic reasoning under live uncertainty — [arXiv](https://arxiv.org/abs/2604.14199)
- [VERIFIED DATA] LiveTradeBench (arXiv 2511.03628): 50-day live evaluation of 21 LLMs; high general-benchmark scores did not translate into better trading — [arXiv](https://arxiv.org/html/2511.03628v1)
- [VERIFIED DATA] Foresight Arena (arXiv 2605.00420): 50-round on-chain live evaluation of five frontier LLM agents plus a random baseline; argues P&L alone conflates forecasting skill with timing and sizing — [arXiv](https://arxiv.org/html/2605.00420v1)
- [VERIFIED DATA] PredictionMarketBench (arXiv 2602.00133): SWE-bench-style backtesting framework for trading agents on prediction markets — [arXiv](https://arxiv.org/html/2602.00133v1)
- [VERIFIED DATA, thesis] TU Delft thesis (Feb 2026): market probabilities were more accurate than LLM forecasts — [TU Delft repository](https://repository.tudelft.nl/file/File_8ace5a62-1385-4799-a02c-a08d473ef180)
- [VERIFIED DATA, working paper, not peer reviewed] Job-market paper (2026 drafts): wallets classified as LLM agents on Polymarket made more accurate trades than human wallets, and accuracy rose after a major model upgrade — [Bayes Business School paper](https://www.bayes.citystgeorges.ac.uk/__data/assets/pdf_file/0003/1017462/Wan-Chu-Cheong-Job-Market-Paper-2026-09.pdf)
- [SELF-REPORTED, failure] Live trading of Polymarket 5-minute BTC markets with an AI-augmented bot: first session 4 wins / 11 losses, -49.5% ROI; author blames 2-4c per-token slippage versus paper — [Medium](https://medium.com/@gwrx2005/ai-augmented-arbitrage-in-short-duration-prediction-markets-live-trading-analysis-of-polymarkets-8ce1b8c5f362)

### Inferences
- An LLM is more plausibly useful for reading rules/news in slow, text-heavy markets than for timing 15-minute crypto contracts, where speed and a pricing model dominate.

### Gaps
- No audited live P&L for an LLM-driven Kalshi bot was found. The observational result relies on classifying wallets as "LLM agents", which is itself uncertain.

## 7. Scams and misleading claims to discount

### Takeaway
"Arbitrage bot" is the most common lure in this space: documented cases include GitHub bots with key-stealing malware, wallet-drainer sites, rigged clone exchanges, and paid social accounts funnelling users to Telegram bots.

### Cited Findings
- [REPORTED, security researchers] A fake "polymarket-arbitrage-bot" on GitHub asked for the private key in a .env file and hid malware in an unused dependency; related typosquatted npm packages, fake stars/forks and screenshots of winning trades were used; advice was to treat any machine that ran the install as compromised — [DEV summary](https://dev.to/nevosaynevo/why-almost-every-polymarket-trading-bot-on-github-is-malicious-28o7)
- [REPORTED] ZachXBT flagged "PolyArb", a fake prediction-market arbitrage product containing a wallet drainer — [Bitcoin.com News](https://news.bitcoin.com/zachxbt-polyarb-fake-prediction-market-wallet-drainer/)
- [REPORTED] Fake Polymarket clone sites let operators set each victim's win chance from 0 to 100% and block withdrawals; some pull live data from the real public API to look genuine — [Cyber Security News](https://cybersecuritynews.com/fake-polymarket-platforms/)
- [SELF-REPORTED investigation] A network of verified X accounts posting fake "AI quant bot" success stories funnels users to copy-trade Telegram bots that drain deposits — [DEV](https://dev.to/__747bb5a1521/the-ai-quant-bot-mirage-inside-the-polymarket-copytrade-scam-network-flooding-crypto-twitter-1856)
- [REPORTED] Fake news is used to move prediction markets — [Axios](https://www.axios.com/2026/02/01/polymarket-kalshi-fake-news-misinformation)
- [MARKETING] Vendor blogs (e.g. Bot for Kalshi) and many "guide" sites in search results sell scanners or bots; even their own published tests show $0 realized on a 369-trade paper run — [Bot for Kalshi](https://www.botforkalshi.com/blog/distressed-strategy-369-trade-postmortem)

### Inferences
- Any third-party bot that needs a Kalshi API private key or a wallet key is a credential-theft risk; a small account should only run code it can read, with a key scoped as narrowly as Kalshi allows.
- Claims of "guaranteed" or "risk-free" arbitrage contradict the verified evidence in sections 1-2 (seconds-long windows, fee drag, settlement mismatch).

### Gaps
- No Kalshi-specific malware case was found (documented cases target Polymarket wallets); no regulator enforcement action against a paid Kalshi bot seller was found.

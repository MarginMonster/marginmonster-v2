# Academic and Empirical Evidence on Kalshi Pricing Efficiency, Biases, and Which Trading Styles Earn Money (as of 27 Dec 2026)

**Read this first (method limits).** Full-text fetching was blocked in this session (arxiv.org, www2.gwu.edu, www.karlwhelan.com failed to resolve; those hosts would have to be allowed in the session's network settings). Every number below was therefore taken from search-result extracts of abstracts, working-paper text and secondary summaries, not from tables I read myself. Numbers I could only see through a secondary source are labelled "(secondary)". Per-bucket and per-category tables of the main papers were NOT retrieved; they are listed under Gaps. Nearly all sources are working papers or preprints, not peer-reviewed.

---

## 1. What does "Makers and Takers: The Economics of the Kalshi Prediction Market" (Bürgi, Deng, Whelan) find?

### Takeaway
On Kalshi from 2021 to April 2025, both sides lost money on average but takers lost about three times as much as makers (about -32% vs -10% per contract), losses were concentrated in cheap contracts (10c and below), and the only positive-return cell reported is makers buying contracts at 50c or more (+2.6% before commission, +1.9% after). The sample stops just before Kalshi introduced maker fees and before sports dominated volume, so the numbers describe a regime that no longer exists.

### Cited Findings
- Authors: Constantin Bürgi, Wanying Deng, Karl Whelan (University College Dublin). Versions: UCD WP25/19 (July 2025), CESifo WP 12122 (Sept 2025), CEPR DP 20631, MPRA 126350, SSRN 5502658, GWU forecasting WP 2026-001 (Feb 2026, titled "Makers or Takers" in one listing) — [CESifo page](https://www.ifo.de/en/cesifo/publications/2025/working-paper/makers-and-takers-economics-kalshi-prediction-market); [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5502658); [UCD WP](https://www.ucd.ie/economics/t4media/WP2025_19.pdf); [MPRA](https://mpra.ub.uni-muenchen.de/126350/1/MPRA_paper_126350.pdf)
- Data: over 300,000 Kalshi contracts; Kalshi's records identify which side of each trade was the maker and which the taker, so no trade-classification algorithm is needed — [CESifo page](https://www.ifo.de/en/cesifo/publications/2025/working-paper/makers-and-takers-economics-kalshi-prediction-market)
- Sample period 2021 to April 2025; the authors ended the sample in April 2025 because Kalshi began charging fees to makers after that (secondary) — [Vladosyna replication repo](https://github.com/Vladosyna/kalshi-makers-takers-persistence); [Integrity Ledger](https://theintegrityledger.substack.com/p/prediction-markets-institutional-traders-retail-losses)
- Average returns: takers lose almost 32% on average; makers lose about 10% — [VoxEU column](https://cepr.org/voxeu/columns/economics-kalshi-prediction-market). Exact figures quoted elsewhere: -31.46% takers, -9.64% makers per contract (secondary) — [Integrity Ledger](https://theintegrityledger.substack.com/p/prediction-markets-institutional-traders-retail-losses)
- Average return across all contracts: -20% before fees; -22% after fees (the two figures appear in different versions/extracts) — [MPRA](https://mpra.ub.uni-muenchen.de/126350/1/MPRA_paper_126350.pdf); [UCD WP](https://www.ucd.ie/economics/t4media/WP2025_19.pdf)
- Cheap contracts: investors buying contracts costing less than 10c lose over 60% of their money; the paper describes "large and statistically significant loss rates for the prices of 10c and below" — [UCD WP](https://www.ucd.ie/economics/t4media/WP2025_19.pdf); [MPRA](https://mpra.ub.uni-muenchen.de/126350/1/MPRA_paper_126350.pdf)
- Expensive contracts: high-price contracts win more often than their price implies and "yield small positive returns"; makers buying at 50c and above earned about 2.6% before commission and 1.9% including commission — [SSRN abstract](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5502658); [CESifo WP (econstor)](https://www.econstor.eu/bitstream/10419/338324/1/cesifo1_wp12122.pdf)
- Favorite-longshot bias exists for contracts bought by both makers and takers but is more pronounced at prices accepted by takers, who bear larger losses on longshots — [CESifo page](https://www.ifo.de/en/cesifo/publications/2025/working-paper/makers-and-takers-economics-kalshi-prediction-market)
- Prices are informative and become more accurate as markets approach closing — [SSRN abstract](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5502658)
- The bias persists across categories such as politics, entertainment and economic data releases; there is some evidence it is getting smaller over time — [VoxEU column](https://cepr.org/voxeu/columns/economics-kalshi-prediction-market)
- Fee regime in the sample: takers paid $0.07 x P x (1-P) per contract (P = price in dollars); makers paid nothing — [MPRA](https://mpra.ub.uni-muenchen.de/126350/1/MPRA_paper_126350.pdf)
- Authors' explanation: belief disagreement, modest overweighting of small probabilities, and the taker-only fee structure — [GWU WP 2026-001](https://www2.gwu.edu/~forcpgm/2026-001.pdf)
- The sample included little sports trading (Bürgi, quoted), so returns are likely not representative of sports markets (secondary) — [Integrity Ledger](https://theintegrityledger.substack.com/p/prediction-markets-institutional-traders-retail-losses)
- Replication disputes: one independent replication got about -4% for the maker average (vs -9.64%) while matching the taker figure within tolerance — [Savi-Swar repo](https://github.com/Savi-Swar/prediction-markets); another replication on public data reports 1-10c contracts "losing 24% at that price", a different measure from the paper's 60% — [daru.finance review](https://daru.finance/research-review/burgi-deng-whelan-kalshi)

### Inferences
- Returns here are per contract (equal-weighted across contracts), which overweights the many tiny illiquid longshot markets. Becker's trade-weighted numbers (section 3) are far smaller (about 1% per trade). The -32%/-10% headline should not be read as the expected loss on a typical dollar traded.
- The single positive number (+1.9% for makers at 50c+) was earned with zero maker fee. Where a maker fee now applies, it eats part or all of that margin (see section 3 fee arithmetic).
- "Both makers and takers lose on average" means posting limit orders is not automatically profitable; where and at what price you post matters more than being a maker.

### Gaps
- Full price-bucket table (win rate and return for each of 1-10c, 10-20c ... 90-99c, split by maker/taker) was not retrieved. In particular I could not confirm the after-fee return for 80-99c contracts bought by takers.
- Year-by-year and category tables were not retrieved; no sports or crypto split exists in the extracts.

---

## 2. Other calibration / favorite-longshot studies: do high-priced contracts (80-99c) earn positive returns after fees? By category and time to expiry?

### Takeaway
Every study found agrees on the direction (longshots overpriced, favorites slightly underpriced), but the favorite-side edge is small (roughly 0 to +1% per trade, and negative for takers in at least one venue), it varies strongly by category and horizon, and I found no study that reports a clean, positive, after-fee return for takers buying 80-99c Kalshi contracts.

### Cited Findings
- Becker, "The Microstructure of Wealth Transfer in Prediction Markets" (SSRN 7217640): 72.1 million Kalshi transactions, June 2021 to Nov 2025. An exact decomposition of taker losses attributes about three-quarters to execution within price-direction cells and the rest to accommodating directionally tilted flow; "selection across price levels, the longshot bias proper, contributes essentially nothing" — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7217640); [author site](https://www.jbecker.dev/research/prediction-market-microstructure)
- Becker: YES contracts underperform equivalent-cost NO contracts, especially at longshot prices ("optimism tax") (secondary) — [AiCoin summary](https://www.aicoin.com/en/article/513564); [WebProNews](https://www.webpronews.com/prediction-markets-like-kalshi-transfer-wealth-to-informed-contrarians/)
- Becker by category: the maker-taker transfer ranges from 0.17 percentage points in financial contracts to more than 7 points in media and geopolitical categories — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7217640)
- Blog analysis of 2.3 million Kalshi trades (not academic): contracts at 1-15c underperform their price by 0.8 percentage points on average; makers outperformed takers in all 11 categories, with World Events (+3.7% maker edge) and Media (+3.6%) the largest — [Kalshi Longshot newsletter](https://kalshilongshot.beehiiv.com/p/we-analyzed-2-3-million-kalshi-trades-here-s-what-we-found)
- Polymarket (arXiv 2609.12878): equal-weighting child markets, longshot buyers earn about -3.5% when they posted the offer but about -31% when they accepted one; favorite buyers earn about +0.6% when posting and about -0.5% when accepting. Pooled by dollars, the pricing error is about -0.23 points for longshots and +0.82 points for favorites. Returns are negative over most of the lower half of the price range, worst around 20-25c. Longshot returns turn positive when related contracts are grouped into equal-weighted events — [arXiv 2609.12878](https://arxiv.org/abs/2609.12878)
- Le, "Decomposing Crowd Wisdom" (arXiv 2602.19520): 353 million trades, 429,000 binary contracts on Kalshi and Polymarket. Most robust result is underconfidence in political markets (prices too close to 50%), replicated on Polymarket. Markets resolving within one hour are on average nearly perfectly calibrated; for events more than a month away the average calibration slope rises to 1.32 (prices too compressed). A large-trade calibration gap on Kalshi does not replicate on Polymarket. About half of raw slope variation is estimation noise under conservative standard errors — [arXiv 2602.19520](https://arxiv.org/abs/2602.19520)
- Sports (arXiv 2607.14430, "Prices, Probabilities, and Parlays"): Kalshi sports markets show the favorite-longshot pattern, but calibration is non-monotonic once stratified by time to expiry; cross-game parlays are overpriced relative to the product of their leg prices, with median overpricing growing geometrically in the number of legs — [arXiv 2607.14430](https://arxiv.org/abs/2607.14430)
- "Who Profits in Binary Prediction Markets?" (Kalshi; ResearchGate preprint): sports are 74% of volume; maker edge within sports ranges from +0.18 points (MLB) to +3.43 points (UFC/Boxing), with no significant decay as resolution approaches — [ResearchGate](https://www.researchgate.net/publication/407236789_Who_Profits_in_Binary_Prediction_Markets_Maker-Taker_Dynamics_Behavioral_Bias_and_Sentiment_Arbitrage_on_Kalshi)
- A July 2026 study of 95 Kalshi CPI contracts found no strong favorite-longshot bias once zero-price contracts were excluded (secondary) — [EyewitnessNewsTV summary](https://www.eyewitnessnewstv.com/gaming/prediction-market-pricing-bias-meets/)
- Kalshi 15-minute BTC markets (practitioner, not academic): over 27,834 settlements the ask tracked each side's actual win frequency bucket by bucket, with no hour showing a gap beyond chance — [DegenHedge](https://degenhedge.com/research/are-kalshi-bitcoin-15-minute-markets-rigged/)
- Illustrative arithmetic only (not data): a 95c contract with a true 96% chance returns about +0.69% after fees; at 96c it is about -0.3% — [Arbitrage Advantage strategy lab](https://arbitrageadvantage.market/strategy-lab/favorite-longshot-bias/)

### Inferences
- Favorite edge is thin enough that the fee decides the sign. My arithmetic from the published formula: taker fee 0.07 x P x (1-P) is 0.63c at 90c, 0.33c at 95c, 0.07c at 99c per contract before rounding. A 95c favorite needs a true win rate above roughly 95.3% just to break even as a taker, and one loss wipes out about 19 wins.
- The edge is largest where flow is emotional (media, world events, combat sports, politics far from resolution) and close to zero where prices are anchored to an external market (financial contracts 0.17 points; sub-hour markets nearly perfectly calibrated). Short-dated crypto markets sit in the efficient group.
- Polymarket evidence says favorites pay only if you post the bid (+0.6%), not if you lift the offer (-0.5%). That matches Bürgi et al.'s positive cell being makers, not takers.

### Gaps
- No retrieved study gives after-fee returns for the 80-99c band on Kalshi by category. This is the single most decision-relevant missing number.
- No crypto-specific or weather-specific Kalshi calibration figures from an academic source. A Polymarket weather paper (arXiv 2610.13593, "Time-Varying Favorite-Longshot Bias in Polymarket Weather Markets") exists but its results were not retrieved.
- I found nothing new of substance on PredictIt.

---

## 3. Maker profitability, adverse selection, and whether it survived professional market makers (2024-2026)

### Takeaway
Trade-weighted, makers earn about +1.12% per trade and takers -1.12% over 2021-Nov 2025, but this edge appeared only after professional liquidity providers arrived post-October 2024 (before that, takers won), it is tiny in financial-type contracts (0.17 points), and since mid-2025 Kalshi charges maker fees on many of the busiest series. Nobody retrieved measures adverse selection on Kalshi directly, and small-account maker backtests on 15-minute crypto are weak and unreliable.

### Cited Findings
- Becker: takers earn -1.12% mean excess return per trade, makers +1.12% (72.1M trades, June 2021-Nov 2025) — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7217640)
- Becker: maker returns are statistically and economically indistinguishable across position directions, interpreted as accommodating biased flow rather than superior forecasting — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7217640)
- Becker: in Kalshi's early period the pattern was reversed (takers earned positive excess returns, makers lost); the transfer emerged only after post-election volume growth attracted professional liquidity providers, with the maker-taker gap reversing by 5.3 percentage points. The shift is tied to volume growth after Kalshi's October 2024 legal win — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7217640); [author site](https://www.jbecker.dev/research/prediction-market-microstructure)
- "Who Profits in Binary Prediction Markets?": maker alpha trends upward at +8.21 basis points per month (R2 = 0.70) as retail participation grows — [ResearchGate](https://www.researchgate.net/publication/407236789_Who_Profits_in_Binary_Prediction_Markets_Maker-Taker_Dynamics_Behavioral_Bias_and_Sentiment_Arbitrage_on_Kalshi)
- Bürgi et al.: makers lose about 10% per contract on average, positive only at 50c+ (+2.6% gross, +1.9% net) — [VoxEU](https://cepr.org/voxeu/columns/economics-kalshi-prediction-market); [CESifo WP](https://www.econstor.eu/bitstream/10419/338324/1/cesifo1_wp12122.pdf)
- Post-fee persistence (unreviewed research repo): about 41% of the aggregate change in the favorite-longshot slope at the 2025 fee boundary is composition, not behaviour; sports went from 0.009% of the in-scope sample in 2024 to 58.8% after May 2025 — [Vladosyna repo](https://github.com/Vladosyna/kalshi-makers-takers-persistence)
- Current fees (secondary sources; verify against Kalshi's schedule): taker fee round-up(0.07 x C x P x (1-P)); maker fee, where charged, round-up(0.0175 x C x P x (1-P)), one quarter of the taker rate; most markets charge no maker fee; series with maker fees are in a non-standard table that third parties count as 129 or 157 series and say includes Fed funds, CPI, jobs, GDP and major sports (NFL, NBA) — [Kalshi fee schedule PDF](https://kalshi.com/docs/kalshi-fee-schedule.pdf); [OddsShopper](https://www.oddsshopper.com/articles/prediction-markets/kalshi-fee-schedule-by-market); [DeFi Rate](https://defirate.com/prediction-markets/fees/)
- 15-minute crypto, practitioner backtests (vendor or hobbyist, treat as unverified): a resting early-candle maker bid earned +$0.80 per $100 with a 68% fill rate vs +$0.09 for the taker version (Aug-Oct test) — [Strike15](https://strike15.com/kalshi-btc-15m-backtest); another tester reports no maker fee on the series "but in our tests the orders filled on the wrong trades" — [DegenHedge](https://degenhedge.com/kalshi-btc-15-minute-strategy/); a GitHub project reports maker backtests "mildly positive (+1% to +7% per dollar on a few series)" after an earlier result turned out to be a caching bug — [GitHub repo](https://github.com/forcescreenconceal83/znehwf)
- Polymarket mean-reversion study: signals produce substantial alpha under passive limit-order (zero-spread) execution but degrade significantly once market-order execution is assumed — [Quantpedia summary](https://quantpedia.com/exploiting-mean-reversion-in-decentralized-prediction-markets-evidence-from-polymarket-binary-contracts/)

### Inferences
- The two headline maker numbers conflict only on weighting: -10% per contract (Bürgi, equal-weight, dominated by dead longshot markets) vs +1.12% per trade (Becker, trade-weight). For a bot that quotes liquid markets, Becker's number is the relevant one, and it is about one cent per dollar.
- "Orders filled on the wrong trades" is adverse selection in practice: a resting bid in a 15-minute crypto market gets hit mainly when the underlying has already moved against it. No source quantifies this; a bot must measure its own fill-conditional outcome.
- Maker edge is a payment for absorbing biased retail flow. It should be largest in sentiment-heavy categories and close to zero where the counterparty is another bot arbitraging against spot (crypto, financials).
- Maker fee of 0.0175 x P x (1-P) is 0.44c per contract at 50c before rounding; on a 1-contract order rounding up to a whole cent would cost 1c (about 2% of stake), which exceeds Becker's average 1.12% edge. Fee rounding penalises very small order sizes. (My arithmetic; check Kalshi's rounding rule for the specific series.)

### Gaps
- No direct adverse-selection measure (e.g. post-fill price drift against makers, realized vs quoted spread) for Kalshi was found.
- No academic post-April-2025 estimate of maker returns net of the new maker fees, by category.
- Whether the 15-minute crypto series currently carries a maker fee was not confirmed from Kalshi's own schedule.

---

## 4. Price efficiency near settlement and speed of news incorporation (macro / Fed / CPI)

### Takeaway
Kalshi macro markets are about as accurate as professional forecasts and were perfect on Fed decisions the day before meetings, and markets within an hour of resolution are nearly perfectly calibrated. That leaves no documented systematic edge in late, near-settlement macro prices; inefficiency shows up instead far from resolution (compressed prices, excess volatility).

### Cited Findings
- Diercks, Katz, Wright, "Kalshi and the Rise of Macro Markets", FEDS 2026-010 (Feb 2026) — [Fed Board](https://www.federalreserve.gov/econres/feds/files/2026010pap.pdf)
- Fed funds rate: about 150 days (three FOMC meetings) ahead, Kalshi's forecast error is roughly the same as the Bloomberg consensus; the NY Fed primary dealer survey performs about the same (secondary) — [National Law Review](https://natlawreview.com/article/federal-reserve-researchers-find-prediction-markets-deliver-forecasting-value)
- Headline CPI: Kalshi gives a statistically significant improvement over the Bloomberg consensus — [Fed Board](https://www.federalreserve.gov/econres/feds/files/2026010pap.pdf)
- Day before FOMC meetings: Kalshi median and mode had a perfect record, statistically significantly better than fed funds futures (secondary) — [Gambling Insider](https://www.gamblinginsider.com/news/113897/fed-study-kalshi-economic-forecasting)
- Bürgi et al.: Kalshi prices improve in accuracy as markets approach closing — [SSRN abstract](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=5502658)
- Le: events resolving within one hour are on average nearly perfectly calibrated; slope 1.32 for events more than a month out — [arXiv 2602.19520](https://arxiv.org/abs/2602.19520)
- Adrian, Camerer, Camerer, "Excess Volatility in Prediction Markets" (SSRN 7705802; 2.6 million Polymarket and Kalshi markets resolved by 19 July 2026): at hourly sampling prices move more than resolved uncertainty implies, 39% excess on Polymarket and 23% on Kalshi; excess rises steeply with market lifetime, and in markets lasting 90+ days prices can move four to five times as much as the uncertainty they resolve; noise corrections reduce but do not remove it — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7705802)
- Crypto contracts as digital options (Lee, Lee, Lee; 113,338 BTC/ETH binary contracts on Kalshi and Polymarket): implied variance exceeds realized variance in every contract series (positive variance risk premium), about 16 times larger on Polymarket than Kalshi — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6748186); [journal version](https://www.sciencedirect.com/science/article/abs/pii/S1057521926003601)

### Inferences
- The variance-premium result means Kalshi crypto contracts are priced as if the coin will move more than it does. That is consistent with out-of-the-money (longshot) strikes being overpriced, and is much weaker on Kalshi than on Polymarket.
- Excess volatility on Kalshi (+23%) implies some mean reversion in hourly price moves in aggregate, strongest in long-lived markets, not in 15-minute ones. No source converts this into a tested, after-fee rule.

### Gaps
- No retrieved study times how many seconds/minutes Kalshi prices take to absorb a CPI or FOMC release.
- The FEDS paper's exact error statistics (RMSE values, sample of meetings) were not retrieved.

---

## 5. Intraday momentum, mean reversion, under/over-reaction

### Takeaway
Live Kalshi sports prices underreact to in-game news and then drift, but the authors report the drift is not profitable once bid-ask costs are counted; 15-minute BTC windows show a slight reversal tendency (about 48% repeat) that is smaller than the fee; aggregate prices are excessively volatile at hourly horizons. No study found documents an after-cost momentum or mean-reversion profit on Kalshi for a taker.

### Cited Findings
- "When Do Markets Fully Process Public Information?" (arXiv 2606.07811, live Kalshi NBA contracts): underreaction is present throughout the game; underreaction gaps tied to salient states (three-pointers, lead changes, scoring runs) predict subsequent drift toward the benchmark; underreaction is larger in thin markets — [arXiv 2606.07811](https://arxiv.org/abs/2606.07811)
- Same paper (secondary): a one-unit one-minute change in the benchmark probability moved price only about 0.64; the drift does not appear to be simple arbitrage once bid-ask costs are counted — [Glypse summary](https://glypse.ai/blog/how-prediction-markets-work). A critical review says the paper gives too little detail on benchmark construction and robustness — [Pith](https://pith.science/paper/2606.07811)
- Lee, Lee, Lee (SSRN 6964226), Kalshi NBA and NFL: gradual, incomplete adjustment to scoring news; no evidence of hot-hand extrapolation — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6964226)
- Kalshi 15-minute BTC serial dependence (practitioner): after an Up window the next was Up 48.05% of the time, after a Down window 51.45% (one study); 48.03% and 51.69% (another). Both conclude the tilt is smaller than the fee at 50c — [Strike15](https://strike15.com/kalshi-btc-15m-backtest); [DegenHedge](https://degenhedge.com/kalshi-btc-15-minute-strategy/)
- Kalshi 15-minute BTC taker strategies (27,353 settled KXBTC15M markets, 10 months, out-of-sample): standard taker strategies drift to break-even or negative after the 7% taker-fee formula and 1c slippage; in a separate 6,298-window analysis the leading-side edge was +0.67c per contract before costs against an average taker fee of about 1.09c — [Strike15](https://strike15.com/kalshi-btc-15m-backtest); [Strike15 research](https://strike15.com/research)
- Excess hourly volatility: +23% on Kalshi, +39% on Polymarket — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7705802)
- Theory: with bounded trader wealth, prices underreact to information, producing momentum first and reversal in the long run (Ottaviani and Sørensen 2015, AER; seen only via a review note) — [GitHub review note](https://github.com/8W9aG/open-familyoffice/issues/1682)
- Unverified blog claim: news overreactions reverse 3-7% within 24 hours, attributed to 1999 and 2014 studies of older betting markets — [Prediction Pilot](https://predictionpilot.io/blog/mean-reversion)

### Inferences
- Implication for "buy at about 50c early in a 15-minute window, sell on a swing": a round trip as a taker pays the fee twice. At 50c that is about 1.75c in and up to 1.75c out per contract (0.07 x 0.5 x 0.5), roughly 3.5c or 7% of a 50c stake, plus the spread, before any edge. The only measured directional edge found (+0.67c per contract) is a fraction of one leg's fee. A price swing is not a profit opportunity in itself: the price moved because the win probability moved, and selling after an adverse swing realises a loss. The evidence found does not support this as positive expected value when executed with market orders.
- If any version works, the evidence points to entering and exiting with resting limit orders (no or lower fee) and to markets where prices demonstrably underreact (thin live sports), not to liquid crypto windows.

### Gaps
- No academic study of intraday momentum or reversal in Kalshi 15-minute crypto markets; all evidence there is from vendors and hobbyists, some of whom sell bots.
- No after-cost profitability test of the NBA drift signal with maker execution.

---

## 6. Arbitrage and no-arbitrage violations

### Takeaway
Arbitrage exists and has been harvested at scale (about $40M on Polymarket in one year), but mostly by bot-like accounts; cross-venue Kalshi-Polymarket gaps after fees are typically under one cent and many apparent gaps are stale quotes or contracts that do not resolve identically.

### Cited Findings
- Saguillo, Ghafouri, Kiffer, Suarez-Tangil, "Unravelling the Probabilistic Forest: Arbitrage in Prediction Markets" (arXiv 2508.03474; AFT 2025). Polymarket markets resolved 1 Apr 2024 to 1 Apr 2025. Two types: market rebalancing arbitrage (within one market/condition) and combinatorial arbitrage (across related markets). Realized estimate of about $40 million extracted across both types — [arXiv](https://arxiv.org/abs/2508.03474); [AFT proceedings](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.AFT.2025.27)
- Press summary of the same paper: "bot-like" bettors took millions from Polymarket users by exploiting mispriced bets — [Yahoo Finance](https://finance.yahoo.com/news/polymarket-users-lost-millions-dollars-143016473.html)
- Ng, Peng, Tao, Zhou, "Price Discovery and Trading in Prediction Markets" (2024 election; Polymarket, Kalshi, PredictIt, Robinhood): Polymarket led Kalshi in price discovery, especially when liquidity and activity were high; meaningful cross-platform price disparities persisted (seen via secondary listings) — [ResearchGate](https://www.researchgate.net/publication/393278261_Price_Discovery_and_Trading_in_Prediction_Markets)
- "Semantic Non-Fungibility and Violations of the Law of One Price in Prediction Markets" (arXiv 2601.01706): cross-platform prices failed to converge even in the 2024 election because of differing resolution wording, institutional segmentation and limits to arbitrage; annualized returns range from single digits to several hundred percent depending on the capital lock-up assumption — [arXiv 2601.01706](https://arxiv.org/abs/2601.01706)
- Kalshi-Polymarket Fed and CPI pairs, 2024-2026 (GitHub research project, unreviewed): after both venues' taker fees, 26% of usable pair-hours show a positive executable-style gap, typically 0.87c per $1 contract; a gap halves in about 5 hours (median); Kalshi tends to lead on Fed markets — [wtcan repo](https://github.com/wtcan/pm-arbitrage-public)
- Blog audit (not academic): real cross-venue gaps have a median of 0.78c; the fat tail is almost entirely stale quotes — [PredictMarketCap](https://predictmarketcap.com/analysis/prediction-market-arbitrage-study)
- Kalshi sports parlays are overpriced relative to the product of leg prices, growing with leg count — [arXiv 2607.14430](https://arxiv.org/abs/2607.14430)

### Inferences
- A Kalshi-only small account cannot run cross-venue arbitrage without a second funded venue, and sub-1c typical gaps leave little after fee rounding. The within-Kalshi analogue (YES prices of mutually exclusive outcomes summing above or below $1, or parlay vs legs) is the reachable version; the parlay finding implies the profitable side is selling parlays (being the maker), not buying them.

### Gaps
- Saguillo et al. details not retrieved: share of markets with opportunities, split of the $40M by type, profit per opportunity, duration, concentration among top accounts.
- No academic measurement of within-Kalshi no-arbitrage violations (e.g. bracket sums) was found.

---

## 7. Summary: which simple rules have documented positive expected value after Kalshi fees?

### Takeaway
The documented edges are small and all on the liquidity-providing side: do not buy longshots as a taker, post rather than cross, prefer sentiment-driven categories over price-anchored ones. No retrieved study shows a positive after-fee return for a taker strategy on Kalshi, and none supports buy-then-cash-out swing trading in 15-minute crypto markets.

### Cited Findings
Rules with evidence, strongest first:
- **Do not buy cheap contracts with market orders.** Contracts under 10c lose over 60% per contract (2021-Apr 2025) — [UCD WP](https://www.ucd.ie/economics/t4media/WP2025_19.pdf). Polymarket longshot buyers who accept offers earn about -31% vs -3.5% when posting — [arXiv 2609.12878](https://arxiv.org/abs/2609.12878). Caveat: Becker finds price-level selection explains almost none of taker losses once trade-weighted — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7217640)
- **Be the maker, not the taker.** +1.12% vs -1.12% per trade, 72.1M trades to Nov 2025 — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7217640). Makers buying at 50c+ earned +1.9% after commission to Apr 2025 — [CESifo WP](https://www.econstor.eu/bitstream/10419/338324/1/cesifo1_wp12122.pdf). Caveats: makers lose about 10% per contract overall — [VoxEU](https://cepr.org/voxeu/columns/economics-kalshi-prediction-market); maker fees now apply on many major series — [Kalshi fee schedule](https://kalshi.com/docs/kalshi-fee-schedule.pdf)
- **Prefer NO over YES at the same cost, especially at longshot prices** (YES underperforms; "optimism tax") (secondary) — [AiCoin summary of Becker](https://www.aicoin.com/en/article/513564)
- **Provide liquidity where flow is emotional.** Transfer is 0.17 points in financial contracts vs more than 7 in media/geopolitical — [SSRN](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7217640); +0.18 (MLB) to +3.43 (UFC/Boxing) points within sports — [ResearchGate](https://www.researchgate.net/publication/407236789_Who_Profits_in_Binary_Prediction_Markets_Maker-Taker_Dynamics_Behavioral_Bias_and_Sentiment_Arbitrage_on_Kalshi)
- **In long-dated political markets, prices are too close to 50%** (slope 1.32 beyond one month), so the favorite side is underpriced — [arXiv 2602.19520](https://arxiv.org/abs/2602.19520). Caveat: capital is locked for the duration; no after-fee return reported.
- **Do not buy parlays; they are overpriced vs their legs** — [arXiv 2607.14430](https://arxiv.org/abs/2607.14430)

Rules with evidence against, or no support:
- **Taker strategies in 15-minute BTC markets**: break-even or negative out-of-sample after fees and 1c slippage; leading-side edge +0.67c vs about 1.09c fee — [Strike15](https://strike15.com/kalshi-btc-15m-backtest)
- **Trading the previous window's direction in 15-minute BTC**: 48% repeat rate, smaller than the fee — [DegenHedge](https://degenhedge.com/kalshi-btc-15-minute-strategy/)
- **Chasing in-game sports drift with market orders**: drift exists but is not profitable after bid-ask costs (secondary) — [Glypse summary](https://glypse.ai/blog/how-prediction-markets-work)
- **Near-settlement macro prices**: nearly perfectly calibrated within an hour of resolution; Kalshi was perfect on FOMC the day before — [arXiv 2602.19520](https://arxiv.org/abs/2602.19520); [Gambling Insider](https://www.gamblinginsider.com/news/113897/fed-study-kalshi-economic-forecasting)
- **Cross-venue arbitrage**: typical after-fee gap 0.87c per $1, median real gap 0.78c, tail mostly stale quotes — [wtcan repo](https://github.com/wtcan/pm-arbitrage-public); [PredictMarketCap](https://predictmarketcap.com/analysis/prediction-market-arbitrage-study)

### Inferences
- Candidate bot rules consistent with the evidence, in order of support: (1) never cross the spread to buy anything under about 15c; (2) enter and exit with resting limit orders only, and check per series whether a maker fee applies; (3) size orders so the fee's round-up to a whole cent is small relative to the stake; (4) quote the favorite/NO side in sentiment-heavy categories rather than crypto or financial ones; (5) log every fill and the settlement outcome to measure adverse selection on the bot's own fills before scaling.
- Expected edge for a well-run maker bot is on the order of 1-2% of traded notional in the published data, earned before 2025's maker fees and before recent competition. For a small account that is cents per trade, with high variance, and a single bug or a few adversely selected fills can exceed it.
- The user's "buy at 50c, cash out on any swing" idea has no supporting evidence in anything retrieved. Kalshi has no separate cash-out product in these studies; exiting early means selling the contract at the current market price, which pays a second fee and the spread.

### Gaps
- No study retrieved reports after-fee returns for a small-size, post-2025, maker-only strategy on Kalshi; the positive numbers are market-wide averages dominated by professional market makers with better queue position and speed.
- No peer-reviewed evidence at all on Kalshi 15-minute crypto markets.
- Several cited papers carry inconsistent dates across listings (Becker: Jan vs Aug 2026; Adrian et al.: 14 vs 19 Nov 2026); versions should be checked before quoting.
- Full texts should be read to fill the price-bucket and category tables once arxiv.org, www2.gwu.edu, www.karlwhelan.com (and likely ssrn.com, jbecker.dev, federalreserve.gov) are reachable.

# Short-term crypto prediction markets (Kalshi 15-minute / hourly ladders, Polymarket comparison): mechanics and documented strategies

Research date: 2026-12-27. Access caveat that applies to the whole file: in this session only github.com pages could be opened directly. help.kalshi.com, arxiv.org, theblock.co, chudi.dev, turbinefi.com, moltbook.com and the Pantera report page were blocked by the session's network settings, so findings from those hosts come from search-result summaries, not from a full read of the page. Each bullet is tagged with an evidence grade:

- [PRIMARY] exchange document, regulator filing or academic paper
- [INDEP] independent analysis with stated method and data (GitHub repo, working paper summary), self-reported and not replicated by me
- [PRESS] news coverage
- [VENDOR] site that sells bots, signals or tools (commercial interest)
- [UNVERIFIED] social media, forum or promotional claims
- (snippet) = seen only as a search summary, full text not read

## How exactly do Kalshi's 15-minute and hourly crypto markets settle, and what does that imply for pricing in the last minutes?

### Takeaway
Kalshi crypto contracts settle on a simple average of the CF Benchmarks real-time index (BRTI for BTC) over the 60 seconds before the close, and the 15-minute "up/down" target is the same 60-second average taken just before the window opened. Because the settlement value is an average of about sixty one-second prints, the outcome is progressively locked in during the final minute, so the book's effective clock stops roughly 40 seconds before the nominal close.

### Cited Findings
- [PRIMARY] (snippet) Kalshi's BTC contract terms define the underlying as "the spot price of one Bitcoin in U.S. dollars... according to a simple average of the CF Bitcoin Real-Time Index ('BRTI') for the minute (60 seconds) prior to the stated time", with CF Benchmarks as the source agency. — [Kalshi BTC contract terms](https://kalshi-public-docs.s3.amazonaws.com/contract_terms/BTC.pdf)
- [PRIMARY] (snippet) Kalshi's help center says a 15-minute market compares the average from the minute before it closes with the average from the minute before it opened. — [Kalshi Help: market rules](https://help.kalshi.com/en/articles/13823838-market-rules)
- [PRIMARY] (snippet) Kalshi's own help page for 15-minute markets says the underlying "can cross the target several times in one window, and the book reprices every time it does." — [Kalshi Pro Help: 15-minute markets](https://kalshi.com/pro/help/fifteen-minute-markets)
- [VENDOR] (snippet) Kalshi market metadata, as quoted by a bot-vendor site, says that in the last minute before expiration 60 RTI prices are collected; a different blog adds that they are one per second and rounded to two decimals. The rounding detail was not confirmed from a Kalshi document. — [botforkalshi.com](https://www.botforkalshi.com/blog/kalshi-15-minute-bitcoin-markets)
- [PRIMARY] (snippet) Kalshi's general BTC terms allow Kalshi "at its sole discretion" to initiate the Market Outcome Review Process before settlement. — [Kalshi BTC contract terms](https://kalshi-public-docs.s3.amazonaws.com/contract_terms/BTC.pdf)
- [PRIMARY] (snippet) Some older CF Benchmarks-referencing contract filings at the CFTC trim the top and bottom 20% of values before averaging; nothing found confirms that KXBTC15M uses trimming. — [CFTC filing](https://cftc.gov/filings/orgrules/rules1112248606.pdf)
- [INDEP] An analysis of the hourly ladder (1,432 hourly events, 8 Aug to 7 Oct 2026) states the contract "settles on the mean of sixty one-second CF Benchmarks index prints before the hour" and models it as an option on an average whose effective clock stops about 40 seconds early (time-to-expiry term `tau − 39.5` seconds). — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] The settlement index is not any single exchange's price: over 61 noon fixings, Binance BTC/USDT ran a median $23 above the CF index and Coinbase BTC-USD sat a median $5 below the ladder-implied level. On 26 Aug 2026 the $78,000 strike paid on Polymarket (Binance close 78,028.02) but not on Kalshi (index average 77,993.34). — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [PRIMARY] (snippet) A Stanford / Singapore Management University paper finds settlement-price manipulation in Polymarket's five-minute BTC contract (which settled on a Chainlink point price), finds it "largely absent in the fifteen-minute contracts", and reports that it disappeared from the five-minute contract once Polymarket began settling on a 60-second average. — [arXiv 2606.31675](https://arxiv.org/abs/2606.31675)
- [PRESS] (snippet) Coverage of that paper gives conflicting dollar figures: one report says 821 suspected traders earned $8.2M, another cites $1.28M. Polymarket denies manipulation occurred. — [Yahoo Finance](https://finance.yahoo.com/markets/crypto/articles/stanford-study-finds-signs-bitcoin-134715897.html); [Cointelegraph via TradingView](https://www.tradingview.com/news/cointelegraph:dd5fb582a094b:0-stanford-study-says-5-minute-bitcoin-prediction-markets-enable-settlement-manipulation/)
- [PRESS] (snippet) Pantera Research Lab's "Crypto on the Clock" reports Binance spot volume spiking 12-17x in the final seconds of still-even Polymarket cycles, consistent with settlement-driven strategies. — [Pantera Research Lab](https://panteraresearchlab.xyz/research/crypto-on-the-clock/)

### Inferences
- A 60-second average is much harder to push than a point price, which is why the academic evidence of manipulation sits on Polymarket's old five-minute point-settled contract and not on Kalshi-style averaged contracts.
- In the final minute the remaining uncertainty shrinks faster than the clock suggests: after 30 seconds, half of the settlement average is already fixed. A "last seconds snipe" is therefore not a bet on where spot will be at the close; it is a race to compute a partially known average faster than the market makers, who read the same index.
- A bot that prices from a Binance or Coinbase feed carries basis risk against the CF index (tens of dollars on BTC at times), which is enough to flip near-the-money outcomes. A strategy for these markets must reference the CF index or an accurate reconstruction of it.
- "Last-second flips" that retail users describe as rigging are an expected result of averaged settlement: the last print can be on one side of the target while the 60-second mean is on the other.

### Gaps
- The KXBTC15M-specific contract terms PDF was not read directly (kalshi.com hosts blocked). Tie handling, the exact sampling cadence and rounding for the 15-minute series, and whether any trimming applies should be confirmed from the series' own terms.
- The exact CF Benchmarks constituent exchanges and weighting for each coin's real-time index (ETH, SOL, XRP, DOGE and so on) were not retrieved.

## What do documented profitable bots do in these markets, and what evidence exists for each method?

### Takeaway
The only method with strong documentary support is latency arbitrage against spot exchanges on Polymarket in late 2025, and the venue's own response (dynamic taker fees from January 2026, removal of the 500ms taker delay in February 2026) confirms it existed and then curtailed it; after that the documented profit moved to fee-free or rebated market making by fast firms. For Kalshi, no verified record of a profitable retail bot in the 15-minute crypto markets was found: every independent test located reports zero or negative edge after fees.

### Cited Findings

Latency arbitrage against spot (Polymarket, 2025 to early 2026)
- [PRESS] (snippet) Polymarket moved its 15-minute crypto markets from zero fees to dynamic taker fees; the stated purpose was to fund the Maker Rebates Program, and coverage describes the aim as neutralising latency arbitrage by firms exploiting millisecond gaps against Binance. — [The Block, 6 Jan 2026](https://www.theblock.co/news/business/2026-01-06-polymarket-adds-taker-fees-to-15-minute-crypto-markets-to-fund-liquidity-rebates-384461); [Finance Magnates](https://www.financemagnates.com/cryptocurrency/polymarket-introduces-dynamic-fees-to-curb-latency-arbitrage-in-short-term-crypto-markets/)
- [PRESS/VENDOR] (snippet) Sources disagree on the fee level: about 3.15% peak on a 50-cent contract (Finance Magnates); about 1.56% peak (developer blog); rate 0.07, equal to 3.5% of money spent at 50 cents (polbots); rate 0.05 in `fee = shares × rate × p × (1 − p)` with makers never charged (NYC Servers). These probably reflect different schedules at different dates. — [Finance Magnates](https://www.financemagnates.com/cryptocurrency/polymarket-introduces-dynamic-fees-to-curb-latency-arbitrage-in-short-term-crypto-markets/); [DEV Community](https://dev.to/lkto1m/february-2026-changed-polymarket-forever-heres-what-happened-to-my-bots-numbers-2fi5); [polbots](https://polbots.com/guides/polymarket-crypto-minute-markets); [NYC Servers](https://newyorkcityservers.com/blog/polymarket-server-location-latency-guide)
- [UNVERIFIED] (snippet) The widely repeated wallet "0x8dxd" appeared in December 2025 with $313 and is described as reaching $414k in a month, or about $438k by 6 Jan 2026, or $2,382,780.80 over 26,738 trades in four months, with a 98% win rate on BTC/ETH/SOL 15-minute contracts. The figures conflict across outlets and none was checked against on-chain data; several of the articles are promotional or AI-generated and repeat each other. — [Yahoo Finance](https://finance.yahoo.com/news/arbitrage-bots-dominate-polymarket-millions-100000888.html); [X post](https://x.com/0xPhilanthrop/status/2037846757447458964); [web3bet](https://web3bet.com/blog/claude-ai-bots-on-polymarket/)
- [UNVERIFIED] (snippet) Bot-developer blogs date the removal of Polymarket's 500ms taker delay to 18 Feb 2026 and say makers who take more than about 200ms to cancel-replace face adverse selection; one claims "half the bots" stopped working. One unofficial post claims the delay was later cut to 250ms (June 2026) and 50ms (August 2026). No primary Polymarket source was found for these. — [HTX repost](https://www.htx.com/news/polymarket-new-rules-released-how-to-build-a-new-trading-bot-mkPMdTD8/); [DEV Community](https://dev.to/almachquant/how-to-build-a-polymarket-trading-bot-after-50-ms-taker-delay-edition-13po)
- [VENDOR] (snippet) After the changes, guides say strategies moved to maker-only order placement and that "the top bots now profit just from rebates". — [polbots](https://polbots.com/guides/polymarket-crypto-minute-markets)

Bot share of volume
- [VENDOR] (snippet) Dune data cited by a guide: bots made about 62% of trading in Polymarket 15-minute markets and 55% in the 5-minute ones. — [polbots](https://polbots.com/guides/polymarket-crypto-minute-markets)
- [PRESS] (snippet) Pantera's report: about 86% of Polymarket 5-minute taker volume came from bot-like wallets (one secondary summary describes the 86% as a share of wallets, so the metric is not pinned down). About $7.8B of near-term crypto volume traded across both venues in Jan to June 2026, with Kalshi's share rising monthly. — [Pantera Research Lab](https://panteraresearchlab.xyz/research/crypto-on-the-clock/); [Bitget summary](https://www.bitget.com/news/detail/12560605498971)
- [UNVERIFIED] (snippet) One analysis says on-chain data shows 92.4% of Polymarket wallets lose money. — [casatrick Substack](https://casatrick.substack.com/p/polymarket-trading-bot-leaderboard-dominance)

Settlement manipulation (Polymarket five-minute)
- [PRIMARY] (snippet) The Stanford/SMU paper concludes the five-minute contract moved wealth from ordinary traders to a small group of manipulators who pushed spot before the close; the effect ended with 60-second average settlement. — [arXiv 2606.31675](https://arxiv.org/abs/2606.31675)

Market making on Kalshi
- [INDEP] On the Kalshi hourly BTC ladder, makers pay no fee on the series and "ended level with takers" at settlement before fees, so the roughly 0.5c half-spread "is not maker profit. It goes to faster flow." The quote moved 0.08c in the taker's favour over the following 1-2 minutes (s.e. 0.03). — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] (snippet) A developer recorded Kalshi order books from July 2026 and replayed three maker strategies on the 15-minute crypto markets over 34 to 90 days each: none showed an edge; a paper replay of one had zero winning days and lost about 2 cents per fill; after a brief live probe the bot was stopped. — [chudi.dev](https://chudi.dev/blog/kalshi-trading-bot)
- [VENDOR] (snippet) A 10-month KXBTC15M backtest (27,353 settled markets, Dec 2025 to Oct 2026) found naive taker strategies break-even or negative out-of-sample after the taker fee and 1c slippage; its one positive result was a resting post-only maker approach with a no-chase filter, +$0.80 per $100 in a single Aug to Oct test at a 68% fill rate. The site sells a related product. — [strike15](https://strike15.com/kalshi-btc-15m-backtest)

Buying favourites late / favourite-longshot bias
- [INDEP] On the hourly ladder the closest takers came to breaking even was buying 85c-95c favourites: these paid 1.7c above quote (s.e. 0.6), about 0.6c after half-spread and fee, "indistinguishable from zero". — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] An open-research bot bought the favoured side at about 90-93c with 8 to 4 minutes left across BTC, SOL, DOGE, XRP, NEAR and BNB. Backtest on about 111k markets (Dec 2025 to Oct 2026) showed about 1 point of edge per trade; live, 19-28 Oct 2026, 993 real trades and $11,937 traded lost $240 (about −2% of volume). — [Kalshibot98/kalshi15](https://github.com/Kalshibot98/kalshi15)
- [VENDOR] (snippet) A signal feed of 13,082 KXBTC15M signals won 91.05% at a 91.60c average entry, 0.55 points below breakeven before fees. — [degenhedge](https://degenhedge.com/research/kalshi-btc-15-minute-fees-breakeven/)
- [PRIMARY] (snippet) Bürgi, Deng and Whelan, using over 300,000 Kalshi contracts (all categories, not crypto-specific): prices are fairly accurate but show a favourite-longshot bias; average return across all contracts about −20% before fees and −22% after; makers earn higher returns than takers. — [CESifo working paper](https://www.ifo.de/en/cesifo/publications/2025/working-paper/makers-and-takers-economics-kalshi-prediction-market); [UCD WP2025/19](https://www.ucd.ie/economics/t4media/WP2025_19.pdf)

Volatility-model mispricing
- [INDEP] A spot-only volatility model with a taker rule (trade when the model disagrees with the quote by fee plus 2c), fixed before the outcomes were examined, was run once on a three-week final window: the disagreement had no information content (coefficient −0.03, t = −0.4) and the rule lost 2.8c per contract after fees (t = −4.6) over 7,976 orders. — [henryz0827/kfv](https://github.com/henryz0827/kfv)

Buying both sides below $1 / cross-venue arbitrage
- [INDEP] Kalshi and Polymarket BTC contracts resolve on different fixings. At the same strike and minute Polymarket priced 3.0c above Kalshi on average, but after repricing onto Polymarket's fixing the gap was 0.6c (s.e. 0.8). With $100 strike spacing at least one strike would have resolved differently on 22 of 61 days. — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] Combos of four coins (BTC+ETH+SOL+XRP) on Kalshi: real quotes ran 2-10c above the product of the legs, so paper results overstated the edge. — [Kalshibot98/kalshi15](https://github.com/Kalshibot98/kalshi15)

Vendor backtest batches (weak evidence)
- [VENDOR] (snippet) Turbine reports 2,154 of 5,732 KXBTC15M backtest variants with positive simulated P&L. Its April 2026 study ranked "panic fade" best (93 of 96 variants profitable); the later study found all 100 completed panic-fade variants lost money. A documented example bot lost $126.38 in a 30-day backtest, $61.51 of it fees. A "late-momentum" candidate lost $39.52 despite an 85.0% win rate. Turbine sells the software it benchmarks and labels these as backtests, not live results. — [Turbine 5,732 backtests](https://www.turbinefi.com/blog/5732-backtests-kalshi-bitcoin-15-minute-bots-2026); [Turbine BTC 15-minute bot](https://www.turbinefi.com/blog/kalshi-btc-15-minute-bot)

### Inferences
- The strategy family that reversed from best to worst between two 30-day samples (panic fade) is direct evidence that single-window backtests of these markets do not generalise.
- The profitable method that is actually documented (stale-quote sniping on Polymarket) depended on a venue design that has since been changed specifically to stop it. There is no evidence that the same window exists on Kalshi, where the makers are professional firms quoting off the settlement index.
- On Kalshi the pre-fee game between makers and takers is close to zero-sum and close to fair (takers +0.07c per contract before fees on the hourly ladder). The taker fee is the dominant cost, so a taker needs an informational edge of more than about 1-2c per contract at mid prices merely to break even, and no independent test found one.
- "Buying both sides for under $1" is not available as a locked-in profit on a single Kalshi book in the evidence found; the cross-venue version is a basis trade with real resolution risk, not an arbitrage.
- An "early cash-out" is not a separate product on Kalshi: it is selling the position back into the order book at the bid. It therefore pays the spread a second time and, if done with a marketable order, a second taker fee. Nothing in the evidence suggests that exiting early changes the expected value of a position; it only changes variance and adds cost.

### Gaps
- No independent wallet-by-wallet or account-level P&L analysis of bots in Kalshi 15-minute crypto markets exists in what was found. Kalshi accounts are not public, unlike Polymarket wallets.
- The Dune dashboards behind the bot-share figures were not opened; figures are second-hand.
- Realised profits of the professional market makers on these series are not disclosed anywhere found.
- The full text of the Pantera report, the chudi.dev post and the arXiv paper could not be read in this session, so finer numbers (fill rates, per-strategy results, manipulation profit estimate) are missing or unreconciled.

## How fast do these markets reprice after a spot move, and is a cloud bot polling every few seconds competitive?

### Takeaway
No measured benchmark of Kalshi's repricing latency was found, but every source agrees that the makers reprice off the settlement index within seconds at most, and probably much faster; the one hard number is that Kalshi hourly quotes drift only 0.08c in the taker's favour over the following 1-2 minutes. A bot polling REST every few seconds cannot win a speed contest, and the evidence says the residual stale-quote edge is far smaller than the taker fee.

### Cited Findings
- [INDEP] After a taker trade on the Kalshi hourly ladder the quote moved 0.08c in the taker's favour over the next 1-2 minutes (s.e. 0.03), against 1.03c of taker fees paid per contract. — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [VENDOR] (snippet) OddsShopper's check of 200 windows: "the market makers in these books reprice off the same real-time indexes the contracts settle on, within seconds, around the clock. By the time a human sees a gap between the book and the spot feed, the book has moved." — [OddsShopper](https://www.oddsshopper.com/articles/prediction-markets/are-kalshi-15-minute-bitcoin-markets-rigged)
- [VENDOR] (snippet) A trading-education site says automated makers watch the index, spot prices and order books in real time and "can reprice contracts in milliseconds" (assertion, not a measurement). — [kalshisignals.net](https://kalshisignals.net/blog/kalshi-15-minute-markets-pros-and-cons)
- [PRESS] (snippet) A study by Synth reports that Kalshi's 15-minute Bitcoin contracts increasingly anticipated later moves on Binance and other exchanges; the same coverage cautions that clock differences, feed latency and the chosen price series can create an apparent lead. — [NextPredict](https://nextpredict.io/market-news/industry/kalshi-bitcoin-study-raises-price-discovery-questions/)
- [UNVERIFIED] (snippet) Commentary on the Polymarket latency bots cites price-feed latencies under 50ms and Polymarket infrastructure in AWS London. — [NYC Servers](https://newyorkcityservers.com/blog/polymarket-server-location-latency-guide); [Medium](https://medium.com/@weare1010/claude-ai-trading-bots-are-making-hundreds-of-thousands-on-polymarket-2840efb9f2cd)
- [UNVERIFIED] (snippet) On Polymarket after the taker-delay removal, makers needing more than about 200ms to cancel-replace are described as exposed to adverse selection. — [HTX repost](https://www.htx.com/news/polymarket-new-rules-released-how-to-build-a-new-trading-bot-mkPMdTD8/)
- [INDEP] (snippet) A developer notes a $6 DigitalOcean droplet is sufficient infrastructure for most (non-latency) Kalshi strategies and that throttled requests return HTTP 429. — [chudi.dev](https://chudi.dev/blog/kalshi-trading-bot)

### Inferences
- The Synth lead-lag result, if real, means Kalshi's book is sometimes ahead of the spot exchange a retail bot would use as its signal. That is the opposite of the condition latency arbitrage needs.
- A few-second polling loop is adequate for slow strategies (resting maker orders with wide safety margins, model-based entries minutes before close) and useless for stale-quote sniping. As a maker, a slow bot is the one being sniped: its resting orders are the stale quotes.
- Competitive infrastructure for the speed game is a websocket feed of the exchange plus a direct low-latency spot/index feed and sub-100ms reaction; that is an inference from the Polymarket evidence, since nothing Kalshi-specific was published.

### Gaps
- No published measurement of Kalshi matching-engine latency, websocket delay, hosting region or colocation offering was found.
- No tick-level study of how many milliseconds or seconds Kalshi 15-minute quotes lag the CF index after a jump.

## Who are the market makers on Kalshi crypto markets and what does that mean for a retail bot's edge?

### Takeaway
Susquehanna has been Kalshi's publicly confirmed institutional market maker since 2024 and Jump Trading has made markets there since late 2025 with an equity-for-liquidity deal; Kalshi does not publish a full list, and the names attached specifically to the crypto 15-minute books come from an unverified forum post. The counterparty to a retail order in these books is, in practice, a professional firm with better data and speed.

### Cited Findings
- [PRIMARY] (snippet) Kalshi's help center says its market "operates with the valuable support of a designated group of market makers" and that the program "is highly selective and requires participants to meet stringent criteria." — [Kalshi Help: Market Maker Program](https://help.kalshi.com/markets/market-maker-program)
- [PRESS] (snippet) Kalshi publicly confirmed Susquehanna International Group as its first dedicated institutional market maker in 2024 (several sources say April 2024; one says SIG built its desk in 2023). — [tradermath.org](https://www.tradermath.org/articles/prediction-markets-trading-at-quant-firms); [eFinancialCareers](https://www.efinancialcareers.com/news/electronic-market-makers-trading-on-kalshi-are-small-fish-in-a-big-pond)
- [PRESS] (snippet) Jump Trading began making markets on Kalshi's sports contracts in November 2025 and, per Bloomberg in February 2026, is to receive small equity stakes in Kalshi and Polymarket in exchange for liquidity. — [DeFi Rate](https://defirate.com/news/equity-for-liquidity-jump-trading-set-to-take-stakes-in-kalshi-and-polymarket/)
- [PRESS] (snippet) Bloomberg (April 2026) reported Citadel Securities, IMC and Hudson River Trading had stayed away; Hedgeweek (July 2026) reported Citadel Securities was still not a direct market maker on either venue. — [Bayes Group summary](https://www.bayes-group.com/insights/prediction-markets-desk-hiring-2026)
- [PRESS] (snippet) Kalshi and other prediction markets "mostly don't disclose who their market makers are." — [The American Prospect, 26 Aug 2026](https://prospect.org/2026/08/26/house-always-wins-kalshi-prediction-markets/)
- [UNVERIFIED] (snippet) A forum post names Susquehanna, DL Trading and Keyrock as active makers "on these exact contracts" (15-minute crypto). — [Moltbook post](https://moltbook.com/post/70f293e0-b887-410b-a9cc-fafa6bd9083a)
- [PRESS] (snippet) An InGame analysis found short-duration markets were 13% of Kalshi volume but 20% of its fees in one week of October data. — [Yahoo Sports](https://sports.yahoo.com/article/kalshi-tweaks-trader-error-rules-180921802.html)
- [INDEP] On the hourly BTC ladder, taker fees were about $24M over two months (scaled from a one-in-five sample of 287 events, 476M contracts). — [henryz0827/kfv](https://github.com/henryz0827/kfv)

### Inferences
- Short-duration crypto is a high-fee product for the exchange: fees per dollar traded are highest near 50c, which is where up/down contracts spend most of their life. The structural winner is the venue, then fee-exempt or low-fee makers.
- Since makers on the hourly ladder end roughly level with takers before fees, the professional makers are not extracting a wide spread; they are competing it down to about half a cent. A retail maker would be quoting against them with slower cancels, which is where the reported "only the wrong side fills" losses come from.

### Gaps
- No authoritative 2026 list of designated market makers for the KX*15M or KXBTCD/KXETHD series, and no confirmation of whether Kalshi's affiliate (Kalshi Trading) quotes these books.
- Terms of the market-maker program (fee rebates, position limits, any latency advantages) were not retrieved.

## Is there evidence of persistent mispricing (volatility, momentum or mean reversion, time of day, smaller coins)?

### Takeaway
The best-documented anomaly is that the hourly BTC ladder's implied variance ran about 16% below realised variance over two months, yet quotes were close to calibrated and a pre-registered model-versus-market taker rule lost money, so the anomaly was not tradable by taking. No reliable evidence was found for exploitable momentum, mean reversion, time-of-day or small-coin effects.

### Cited Findings
- [INDEP] 3,800 fitted hourly BTC ladders (Aug to Oct 2026): implied variance was 16% below realised (ratio 0.84, 95% CI 0.80-0.88); quotes were close to calibrated (probit coefficient 1.06, s.e. 0.02). Hourly moves are fat-tailed: kurtosis 9.4 in implied-SD units, 44% of moves inside half an SD (normal 38%), 1.6% beyond three SDs (normal 0.27%). — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] Mean half-spread on the hourly BTC ladder was 0.55c. — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] (snippet) A student-style project comparing KXBTCD with Deribit-implied volatility through a Black-Scholes pricer reports a statistically significant gap (p ≈ 5.6×10⁻⁹, n = 162); small sample, not peer reviewed, and no evidence that the gap is tradable after costs. — [milanroundraise/kalshi-mispricing](https://github.com/milanroundraise/kalshi-mispricing)
- [INDEP] (snippet) Another project on 468 hourly events over about three weeks concludes "Kalshi's hourly BTC ladder is priced better than every volatility model I built", with the 30-day implied vol input (DVOL) performing worst. — [skandra08/kalshi-edge-research](https://github.com/skandra08/kalshi-edge-research) (probable source: the claim appeared in a search summary without a clear attribution, this repo returned HTTP 404 when opened, and the other candidate, arjankang4/Kalshi_BTC, was opened and does not contain it. Treat as unconfirmed.)
- [INDEP] (snippet) A Medium analysis of settled BTC, ETH, SOL and XRP 15-minute Kalshi logs (26 Apr to 25 Jun 2026) tested whether thinner liquidity in smaller assets gives worse pricing and found no edge, including in XRP. — [Medium, "the edge that isn't there"](https://medium.com/@gk_/kashi-and-trading-rigs-the-edge-that-isnt-there-7ce2af14c357)
- [PRIMARY] (snippet) A Kalshi listing snapshot showed about $34,235 of volume on an XRP 15-minute market against about $1,036,915 on a BTC one (no timestamp). — [Kalshi 15-minute crypto listing](https://kalshi.com/category/crypto/frequency/fifteen_min)
- [VENDOR] (snippet) One stats page, covering a single 24-hour period, showed XRP with the highest share of coin-flip windows (12%) and its most volatile hour at 03:00 ET. One day of data. — [directionalbot.com](https://directionalbot.com/data/)
- [VENDOR] (snippet) Momentum versus reversion results from vendor backtests conflict between samples: a Coinbase-signal run found momentum beat reversion (78 of 100 strategies positive), while the panic-fade (reversion) family went from 93 of 96 profitable in April 2026 to all 100 losing in the later study. — [Turbine](https://www.turbinefi.com/blog/5732-backtests-kalshi-bitcoin-15-minute-bots-2026); [Turbine Coinbase study](https://www.turbinefi.com/blog/coinbase-spot-edge-kalshi-btc-100-strategies)
- [INDEP] The favourite-longshot backtest edge of about 1 point per trade on about 111k 15-minute markets across six coins did not survive live trading (−2% of volume over 993 trades). — [Kalshibot98/kalshi15](https://github.com/Kalshibot98/kalshi15)

### Inferences
- Under-priced variance with calibrated quotes means the market's probabilities are right even though a Gaussian fit to them looks too tight: the fat tails account for the difference. A bot that plugs realised or implied volatility into a normal model will see "mispricing" that is an artefact of its own model.
- If any structural edge exists in the hourly ladder it would be in the tails (cheap far-from-money strikes), but takers there face the worst fee-to-price ratio and the favourite-longshot literature says cheap contracts are, if anything, overpriced. The evidence does not support a tradable tail strategy.
- Small-coin books trade roughly 1/30th the volume of BTC in the one snapshot found. Wider spreads there are plausible, but the single test of that hypothesis found no edge, and wider spreads raise a taker's cost as much as they raise a maker's theoretical income.

### Gaps
- No spread-by-hour or spread-by-coin dataset for KXSOL15M, KXXRP15M, KXDOGE15M or KXZEC15M was found. This is measurable from Kalshi's own order-book API and would need original data collection.
- No peer-reviewed calibration study of Kalshi's 15-minute crypto series; the calibration evidence is for the hourly BTC ladder only.
- No evidence either way on intra-window autocorrelation (momentum within the 15 minutes) from an independent source with out-of-sample testing.
- The Project Polyshi cross-venue calibration study publishes methods but no results yet. — [rxmarks/project-polyshi](https://github.com/rxmarks/project-polyshi)

## What do people who tried and failed report, and how do retail bots typically lose money here?

### Takeaway
The recurring failure pattern is a high win rate with negative P&L: bots buy 90c-plus favourites or cross the spread on model signals, and the fee, the spread and rare full losses consume more than the apparent edge; maker bots instead get filled mainly when they are wrong. Backtests that looked profitable failed live in every documented case found.

### Cited Findings
- [INDEP] Live result: 993 trades, $11,937 traded, −$240 over 19-28 Oct 2026, after a backtest showing about +1 point per trade; the author reports later versions "roughly flat" and that real combo quotes were 2-10c worse than the paper assumption. — [Kalshibot98/kalshi15](https://github.com/Kalshibot98/kalshi15)
- [UNVERIFIED] (snippet) The same project's forum log reports the follow-up combo variant lost $56.53 of the author's own money. — [Moltbook post](https://www.moltbook.com/post/825aee07-3d26-41dd-88a7-c2f2510e3132)
- [INDEP] (snippet) Three maker strategies on Kalshi 15-minute crypto over 34-90 days of recorded books: no edge or losses, zero winning days in one paper replay, about −2c per fill; bot stopped. — [chudi.dev](https://chudi.dev/blog/kalshi-trading-bot)
- [INDEP] Hourly ladder: takers lost 0.96c per contract net (gross +0.07c, fees 1.03c); the pre-registered model-driven taker rule lost 2.8c per contract. — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [VENDOR] (snippet) "One bot won 97.8% of the time and still lost money"; a late-momentum candidate lost $39.52 with an 85.0% win rate; fees were $61.51 of a $126.38 loss in a 30-day example. — [predictionmarketspicks](https://predictionmarketspicks.com/articles/kalshi-15-minute-bots-fee-math); [Turbine](https://www.turbinefi.com/blog/kalshi-btc-15-minute-bot)
- [VENDOR] (snippet) Breakeven arithmetic: a 96c contract must win 96% of the time before fees, and the taker fee on a small order at that price adds about 1c, lifting the bar to 97%. — [degenhedge](https://degenhedge.com/research/kalshi-btc-15-minute-fees-breakeven/)
- [VENDOR] (snippet) One test concludes "you can only trade at the ask, plus a fee, and that gap is larger than the model's advantage"; another reports resting orders "filled on the wrong trades". — [degenhedge strategy page](https://degenhedge.com/kalshi-btc-15-minute-strategy/)
- [VENDOR] (snippet) A guide describes the main failure of liquidity provision as only one side filling, just before the price moves. — [predictionsmarket.com](https://predictionsmarket.com/articles/kalshi-bot-strategy-five-approaches-compared)
- [VENDOR] (snippet) Kalshi taker fee is `0.07 × contracts × price × (1 − price)`, rounded up to the next cent; where a series charges a maker fee the coefficient is 0.0175. KXBTC15M was listed as taker-only (quadratic fee, multiplier 1, no maker fee) as of 7 Dec 2026 according to one third-party site. Kalshi's own fee schedule was not read. — [learnkalshi](https://learnkalshi.com/kalshi-fees/); [degenhedge fees](https://degenhedge.com/kalshi-fees/); [Turbine fees](https://www.turbinefi.com/blog/kalshi-fees)

### Inferences
- Ways retail bots lose, in order of how often they appear in the evidence: (1) taker fees larger than the edge; (2) backtests that assume fills at mid or at displayed prices that were not obtainable; (3) adverse selection on resting orders; (4) overfitting to a short sample; (5) pricing off a spot exchange instead of the settlement index; (6) for multi-leg ideas, real quotes worse than the product of the legs.
- Fee rounding penalises very small orders. A one-contract order at 50c owes 1.75c, which rounds up to 2c (4% of the 50c stake); a one-contract order at 95c owes 0.33c, which rounds up to 1c, three times the formula amount. This is arithmetic from the fee formula above, not a quoted figure.
- A strategy of buying near 50c and selling after a favourable swing pays two fees and two half-spreads. From the formula: about 1.75c to enter at 50c plus about 1.68c to exit at 60c, plus roughly 1c of spread in total on a liquid book, so about 4.4c of costs against a 10c gross gain when right, and the same costs plus the loss when the swing goes the other way. With calibrated prices the expected gross gain is zero, so the expected result is the cost.

### Gaps
- Reddit (r/Kalshi, r/algotrading) and Hacker News post-mortems did not surface in search results, so the failure reports here come from blogs and GitHub. That does not mean none exist.
- No source quantified slippage or fill rates for market orders in the smaller-coin 15-minute books.

## What edge per contract and capacity are realistic for a tiny (about $70) account?

### Takeaway
On the evidence found, the realistic expected edge for a retail taker in Kalshi short-term crypto is negative by roughly 1c to 3c per contract, and for a retail maker it is about zero before adverse selection and negative after it in the tests that exist. No source documents a positive, repeatable edge at this scale, so $70 should be treated as a budget for measurement, not as capital expected to grow.

### Cited Findings
- [INDEP] Average taker outcome on the Kalshi hourly BTC ladder: −0.96c per contract after fees (two months, 476M contracts sampled). — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] Model-driven taker rule on the same market: −2.8c per contract after fees (7,976 orders). — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] Best-case taker niche (85-95c favourites): about +0.6c per contract after half-spread and fee, statistically indistinguishable from zero. — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] Live multi-coin 15-minute favourite-buying bot: about −2% of volume. — [Kalshibot98/kalshi15](https://github.com/Kalshibot98/kalshi15)
- [INDEP] (snippet) Maker replay on 15-minute crypto: about −2c per fill. — [chudi.dev](https://chudi.dev/blog/kalshi-trading-bot)
- [VENDOR] (snippet) Best published maker backtest: +$0.80 per $100 over one Aug to Oct period at a 68% fill rate (single sample, vendor). — [strike15](https://strike15.com/kalshi-btc-15m-backtest)
- [INDEP] The author of the hourly-ladder study, who recommends "do not take" and suggests making may be preferable, sized his own maker tool at a 20-contract order cap and at most $25 per run, cancelling five minutes before close, and names adverse selection as the main risk. — [henryz0827/kfv](https://github.com/henryz0827/kfv)
- [INDEP] The open-research project's planned public test uses a flat $5 per trade with a stop if the balance falls to $250 from $500. — [Kalshibot98/kalshi15](https://github.com/Kalshibot98/kalshi15)
- [PRIMARY] (snippet) Across over 300,000 Kalshi contracts in all categories, average returns were about −22% after fees, with makers doing better than takers. — [CESifo working paper](https://www.ifo.de/en/cesifo/publications/2025/working-paper/makers-and-takers-economics-kalshi-prediction-market)

### Inferences
- Capacity is not the constraint for $70; the books absorb far more. The constraints are fee rounding on one-to-five-contract orders and the number of independent trades the bankroll can survive. At −2% of volume, turning the account over ten times (about $700 traded) costs about $14 in expectation. This is arithmetic from the live result above.
- Even the most optimistic published figure (+0.8% of capital deployed, vendor backtest) would be worth about 56 cents per full turn of a $70 account before any allowance for the backtest being wrong. There is no scenario in the evidence where this account produces meaningful income from these markets.
- The defensible use of a small account here is as a measuring instrument: post-only orders of a few contracts, logged against the CF index, to estimate fill rate and post-fill drift. If post-fill drift is negative (as the maker replay found), stop.
- If the goal is to compete with the bots "making real money", the documented ones did so with speed advantages on a different venue under rules that no longer exist, or as institutional market makers. Neither is reachable with a polling bot and $70.

### Gaps
- No source reports a verified live track record of a small-account bot that was profitable over a meaningful sample in Kalshi 15-minute or hourly crypto markets. Absence of evidence is not proof that none exists; profitable operators have little reason to publish.
- Kalshi's current official fee schedule and any maker fee on specific crypto series should be confirmed before sizing anything (help.kalshi.com was not reachable from this session).
- Whether Kalshi's liquidity incentive or volume rebate programs are open to small API accounts on crypto series was not established.

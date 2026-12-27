# Model-based edges in Kalshi non-crypto markets (weather, economics, sports, near-settlement harvesting) — as of late Dec 2026

Research-method caveat (applies to every section): page fetching was blocked in this session (all direct fetches failed DNS resolution, e.g. help.kalshi.com, cepr.org, ucd.ie, oddsshopper.com, substack hosts, leanpub.com, coincheckup.com, sccgmanagement.com). Everything below comes from web-search result summaries of the linked pages, not from full reads. Numbers are quoted as the search layer reported them; none were checked against the primary PDF or page text. Evidence-quality labels: [ACADEMIC] working paper, [EXCHANGE] Kalshi's own material (promotional interest), [MEDIA], [PRACTITIONER] blog/GitHub (self-reported), [VENDOR] seller of bots/tools (lowest reliability).

## Weather: how do Kalshi temperature markets settle, what edges are documented, what results are reported, and how competitive are they?

### Takeaway
Settlement mechanics are well documented and contain real, mechanical quirks (CLI report for one specific station, local-standard-time day, Celsius-to-Fahrenheit rounding in intraday feeds), but I found no independently verified profitable Kalshi weather bot: the only audited live record located lost money (138 trades, about -$94 to -$104), a professional meteorologist reported flat results over three months, and Kalshi's own data shows prices are about 98% accurate four hours before close. The most defensible weather method is same-day observation tracking with exact settlement-rule handling, not raw ensemble-versus-price forecasting.

### Cited Findings

Settlement rules
- Daily high/low temperature markets settle the next morning on the final NWS Daily Climate Report (CLI) for the station named in the market rules. [EXCHANGE] — [Kalshi help: weather markets](https://help.kalshi.com/markets/popular-markets/weather-markets)
- Hourly temperature markets are a different product: they settle on readings from The Weather Company, and Kalshi warns that preliminary readings "may differ from the final reported value due to rounding and conversion". [EXCHANGE] — [Kalshi help: weather markets](https://help.kalshi.com/markets/popular-markets/weather-markets)
- The NWS climate reports use local standard time for the daily high, all year. [EXCHANGE] — [Kalshi help: weather markets](https://help.kalshi.com/markets/popular-markets/weather-markets)
- Consequence during daylight saving time: the settlement day runs 1:00 AM to 12:59 AM wall-clock time; a 12:15 AM CDT reading is 11:15 PM CST and belongs to the previous day's CLI. Sources that use clock time (e.g. Weather Underground) will mismatch the CLI. [PRACTITIONER] — [Weather Edge Finder: how Kalshi weather markets settle](https://weatheredgefinder.com/learn/kalshi-weather-market-settlement); [wethr.net market resolution](https://wethr.net/market-resolution)
- Determination may be delayed when (a) the high is inconsistent with the 6-hour or 24-hour highs reported by METAR, or (b) the final CLI high is lower than a previous preliminary report. [EXCHANGE] — [Kalshi help: weather markets](https://help.kalshi.com/markets/popular-markets/weather-markets)
- One trader guide states that the first published CLI report determines settlement, not later corrections. [PRACTITIONER, not confirmed against the rulebook; it sits awkwardly beside Kalshi's "final report" wording above] — [wethr.net Kalshi temperature basics](https://wethr.net/exchanges/kalshi-temperature)
- The settlement station is a specific airport/observing site, not "the city"; trading on a city forecast or a different station is a documented way to lose. [PRACTITIONER] — [OddsShopper: the settlement station is not the city](https://www.oddsshopper.com/articles/prediction-markets/kalshi-settlement-station-trap)
- Contract terms for each weather series are filed with the CFTC and are the authority on station and strike wording. — [CFTC product filing example](https://www.cftc.gov/filings/ptc/ptc11132652359.pdf)
- Kalshi's API documentation lists a weather index endpoint under live data (not examined in detail). — [Kalshi API docs: get weather index](https://docs.kalshi.com/api-reference/live-data/get-weather-index.md)

Rounding and intraday data quirks
- ASOS stations report temperature to the nearest 0.1 C (0.18 F precision), typically recorded near 52 minutes past the hour; METAR values are converted back to Fahrenheit and rounded to whole degrees, so the displayed intraday high can differ from the eventually reported high. [Broker education article, reasonably reliable] — [Interactive Brokers: nuances in daily temperature market values](https://www.interactivebrokers.com/campus/traders-insight/ibkr-climate-energy/nuances-in-the-calculations-of-daily-temperature-market-values/)
- A third-party research site claims the CLI reports whole-degree Fahrenheit integers, Kalshi applies no rounding of its own, and the F-to-C-to-F rounding noise affects only the 5-minute feed, not settlement (example: 71.3 F shown as 22 C). [PRACTITIONER, unverified] — [Kalshi Weather Settlement Research](https://kalshi-settlement-research.pages.dev/settlement.html)
- One user's reconstruction of the daily high from hourly ASOS/METAR data matched the official CLI high only about one third of the time and ran about 0.74 F cold, because the CLI captures short peaks between hourly observations. [PRACTITIONER, single GitHub project] — [aryanvaid2108/prediction-trading](https://github.com/aryanvaid2108/prediction-trading)
- Sources disagree on the averaging interval behind the official high (1-minute versus 2-minute averages); I could not resolve this against NWS documentation. [PRACTITIONER] — [wethr.net trading guide](https://wethr.net/edu/trading-guide); [predictionmarketsbest: Kalshi weather markets](https://predictionmarketsbest.com/academy/kalshi-weather-markets/)
- Suggested practitioner method: fit a per-city, per-season bias between the CLI extreme and the ASOS/METAR extreme before pricing brackets. [PRACTITIONER, method only, no results] — [agent skill write-up: Kalshi weather markets](https://www.claudemarket.ai/skills/agiprolabs/claude-trading-skills/kalshi-weather-markets)
- A trader noted the settlement sensor can spike in direct sun, reading hotter than surrounding conditions. [MEDIA anecdote] — [Bloomberg: weather prediction markets are booming](https://www.bloomberg.com/news/articles/2026-04-10/what-are-weather-prediction-markets-and-do-they-work)

Market efficiency (how much is left)
- Kalshi's "Hedging Climate Risk" report (Aug 2026), roughly 70,000 to 73,000 resolved daily weather markets per horizon: accuracy 83.3% one day ahead, 88.3% at 12 hours, 97.7% at 4 hours, 98.6% at 1 hour, 98.7% at close; Brier score falls from 0.115 to 0.010; prices track perfect calibration "with only modest divergence at the extreme ends". [EXCHANGE] — [Kalshi Research: Hedging Climate Risk](https://kalshi.com/research/kalshi-research-hedging-climate-risk.pdf)
- A Kalshi working paper (Kagan and Baiocchi, Dec 2026) scores daily rain markets in 30 cities over July to October 2026 on 3,424 observations against consensus forecasts; headline numbers were not retrievable. [EXCHANGE] — [Kalshi Research: From Weather to Sports](https://kalshi.com/research/kalshi-research-from-weather-to-sports.pdf)
- An independent UT Austin blog analyses calibration of 9,000+ Kalshi temperature markets across seven cities (New York, Chicago, Miami, Denver, Los Angeles, Phoenix, Seattle); results not retrievable. [PRACTITIONER/academic blog] — [Kavish: Kalshi weather market calibration](https://www.cs.utexas.edu/~kavish/blog/kalshi-weather-calibration.html)

Reported results
- Meteorologist Kevin Roth (weather director at PredictQ.market) bet Kalshi weather daily for three months; results were flat. His conclusion: winning needs a dedicated system, and casual traders "will get smoked". [MEDIA/industry] — [SCCG: can meteorologists beat weather prediction markets on Kalshi](https://sccgmanagement.com/sccg-articles/2026/12/10/can-meteorologists-beat-weather-prediction-markets-on-kalshi/)
- Live-trading postmortem (Zion Boggan): a Kalshi weather bot lost money over its first two months, was halted in May 2026, audited and retired; 138 settled live trades; replay at min_edge=0.25 reproduces a -$104 loss versus about -$94 live; the loss was traced to the period before a forecast-uncertainty (sigma) floor was added. Code not published. [PRACTITIONER, the only audited live record found] — [prediction-market-bot-postmortem](https://zionboggan-code.pages.dev/prediction-market-bot-postmortem/)
- A separate hobby project's March 2026 audit found its settlement pipeline broken, its reported +$3.71 P&L probably wrong, and its model mix missing NBM; its later version reports a spread filter blocking every trade. [PRACTITIONER] — [kalshi-eli5 audit](https://kalshi-eli5.pages.dev/audit.html); [Kalshi Weather Agent v3](https://kalshi-eli5.pages.dev/)
- Book claim: a daily-high strategy walk-forward backtest of +5.5 cents per contract after fees (95% CI +3.1 to +8.0, 1,332 trades), +7.5 cents on 13 cities not used for fitting. [VENDOR: author sells the book; backtest, not live] — [Leanpub: Kalshi trading system](https://leanpub.com/kalshitradingsystem)
- Vendor "Weather Edge": 1.8 F MAE on a 7-day backtest; live record 7W/1L on high-confidence signals but 8W/8L on the full sample. [VENDOR; the filtered figure is a selection effect] — [Weather Edge](https://stewyboy1990.github.io/weather-edge/)
- Open-source bot using the 31-member GFS ensemble from Open-Meteo (share of members above threshold = probability); paper-trading mode only, no published live P&L. [PRACTITIONER] — [suislanchez/polymarket-kalshi-weather-bot](https://github.com/suislanchez/polymarket-kalshi-weather-bot)
- Commercial bot "Predict & Profit" moved to a 62-member ensemble mixing GFS with AI-based AIGEFS; figures not retrievable. [VENDOR] — [Product Hunt: Predict & Profit](https://www.producthunt.com/products/predict-profit)
- The widely followed profitable weather traders described in media trade on Polymarket, not Kalshi. [MEDIA] — [Insurance Journal](https://www.insurancejournal.com/news/national/2026/04/15/866011.htm)
- A benchmark paper on prediction-market backtesting found naive activity underperforms because of transaction costs and settlement losses, and results depend heavily on execution assumptions. [ACADEMIC preprint] — [PredictionMarketBench](https://arxiv.org/html/2602.00133v1)

### Inferences
- Ranking of weather methods by evidence: (1) same-day "is the high already in" tracking using the settlement station's own observations, with the standard-time day boundary and rounding handled exactly, has a mechanical basis and is supported by the settlement documentation, but Kalshi's 97.7% accuracy at four hours shows most of it is already priced; (2) ensemble or NBM forecast versus price, day-ahead, has only backtest and vendor support and one documented live loss; (3) raw GFS-ensemble member counting without calibration is the pattern behind the documented failure (under-dispersed ensembles giving overconfident probabilities, hence the "sigma floor" fix).
- The 83.3% day-ahead versus 97.7% four-hour accuracy gap means the uncertainty a model could exploit resolves mostly between 24 and 4 hours before close; that is where a forecast edge must live, and also where spreads matter most.
- The DST rule creates a specific trap and a specific opportunity: in summer, temperatures between midnight and 1 AM clock time count for the prior day, which matters mainly for daily-low markets and for warm-night highs.
- An intraday feed that reads cold relative to the CLI (0.74 F in one sample) means "the observed high so far" is a lower bound that is biased low; a bot that treats the displayed high as final will misprice the bracket boundary.
- At a $70 account, capacity is not the constraint in weather; fees and spread per contract are. A per-order rounding-up of the fee to the next cent penalises very small orders.

### Gaps
- No independent, audited, profitable live track record for a Kalshi weather bot was found.
- Exact rulebook wording on "first" versus "final" CLI, and the per-city station list, could not be read (help.kalshi.com and CFTC PDFs were not fetchable).
- NWS documentation on the averaging interval behind the CLI maximum (1-minute versus 2-minute) was not retrieved.
- No documented results for MOS, HRRR or ECMWF specifically on Kalshi; no data found on rain or snow market edges beyond Kalshi's own rain calibration study.
- No measured figure for how often the rounding quirk flips a bracket.
- UT Austin calibration results and the arXiv finding that weather is calibrated differently from sports and politics were not retrievable.

## Economics: how well do Kalshi CPI/jobs/Fed markets track nowcasts, and is there documented edge? Gas prices?

### Takeaway
The evidence runs against an easy edge: a Federal Reserve Board working paper finds Kalshi's macro markets match or beat the Bloomberg consensus and fed funds futures, and Kalshi's own research says its median beat or tied the Cleveland Fed nowcast in 11 of the last 13 months. I found no documented, backtested strategy that profits from nowcast-versus-Kalshi gaps; gas-price markets have only a single trader-written model claim.

### Cited Findings
- "Kalshi and the Rise of Macro Markets" (Diercks, Katz, Wright; FEDS working paper 2026-010; authors' views, not the Fed's): Kalshi gives a statistically significant improvement over the Bloomberg consensus for headline CPI, and is statistically similar for core CPI and unemployment. [ACADEMIC] — [Federal Reserve FEDS paper](https://www.federalreserve.gov/econres/feds/files/2026010pap.pdf); [FEDS listing](https://federalreserve.gov/econres/feds/kalshi-and-the-rise-of-macro-markets.htm)
- Same paper, as summarised in coverage: the mode of Kalshi's fed funds distribution matched the realised rate on the day before every FOMC meeting since 2022, described as a statistically significant improvement over fed funds futures. [MEDIA summary of ACADEMIC] — [Bloomberg](https://www.bloomberg.com/news/articles/2026-01-28/kalshi-fed-forecasts-are-as-good-as-wall-street-s-study-says); [Axios](https://www.axios.com/2026/02/19/kalshi-fed-prediction-markets)
- Same paper: positive CPI surprises moved the mean of the fed funds distribution four times more than negative ones; the paper also notes trading may be thin. [ACADEMIC] — [Federal Reserve FEDS paper](https://www.federalreserve.gov/econres/feds/files/2026010pap.pdf)
- Kalshi research: across 36 one-week-ahead observations, Kalshi's median error on headline CPI YoY was 6.7 bp versus 8.9 bp for consensus; Kalshi medians were as accurate or more accurate than the Bloomberg survey and the Cleveland Fed nowcast in 11 of the last 13 months. [EXCHANGE, self-reported] — [Kalshi Research: August CPI preview](https://kalshi.com/research/kalshi-research-august-cpi-preview.pdf)
- Typical gap size is one tick: in the July 2026 preview Kalshi's implied headline sat "a tick below" both the Cleveland Fed nowcast and consensus. [EXCHANGE] — [Kalshi Research: July CPI preview](https://kalshi.com/research/insights/july-cpi-preview)
- November 2026 CPI example: Kalshi favoured exactly 3.7% YoY while the Cleveland Fed model showed 3.73% and economists expected 3.7%; the nowcast is a two-decimal model estimate while BLS publishes one decimal. [EXCHANGE market page] — [Kalshi CPI YoY November market](https://kalshi.com/markets/kxeconstatcpiyoy/cpi-yoy-in-november-exact-value/kxeconstatcpiyoy-26nov)
- Gas: daily, weekly and monthly Kalshi gas markets settle on AAA's national average for regular gasoline for a single date (next day, next Monday, last day of month), not the EIA weekly survey; strikes are "strictly greater than", so exactly $3.000 resolves NO on an above-$3.000 contract. [PRACTITIONER guide] — [OddsShopper: Kalshi gas price markets](https://www.oddsshopper.com/articles/prediction-markets/kalshi-gas-price-markets)
- Gas, one trader-written model: priced a contract at 60-62% YES against an estimated 79% true probability, using recent drift and EIA weekly volatility, net of taker fees, arguing the market priced too fast a decline. [MEDIA/PRACTITIONER, single unverified instance, no track record] — [Action Network](https://www.actionnetwork.com/prediction-markets/american-gas-prices-crash-stand-kalshi-prediction-market)
- Gas: the AAA average moves slowly and publicly, so "a slow-moving, publicly visible average rarely produces a settlement shock". [PRACTITIONER] — [OddsShopper: Kalshi gas price markets](https://www.oddsshopper.com/articles/prediction-markets/kalshi-gas-price-markets)

### Inferences
- If Kalshi's median is at least as accurate as the Cleveland Fed nowcast and the consensus, a rule of "buy whatever the nowcast favours" has no documented positive expectation; the market already blends those inputs.
- The one structural angle visible in the sources is rounding: the nowcast's unrounded value (3.73%) gives information about the probability of adjacent one-decimal buckets (3.7 versus 3.8) that a point forecast hides. This is an inference from the source facts, not a documented strategy, and no backtest was found.
- Gas markets are the most model-friendly economic market in principle (slow daily series, public data, short horizon, known strike rule), and trend persistence is plausible, but evidence is one article. Treat as a hypothesis to backtest on the account's own data before any capital.
- Macro releases are monthly, so sample sizes accumulate slowly; a $70 account cannot validate an edge here in a reasonable time.

### Gaps
- No independent backtest of a nowcast-versus-Kalshi trading rule was found for CPI, jobs, GDP (GDPNow) or Fed decisions (FedWatch).
- No documented comparison of Kalshi Fed markets against CME FedWatch as a tradable gap, beyond the FEDS paper's accuracy comparison.
- No data on spreads, depth or fee-adjusted returns in economic markets; no category-level maker/taker returns for economics were retrievable.
- No documented trend-following results for AAA gas markets.

## Sports: how do Kalshi prices compare with sharp books, is there edge from line comparison, live lag, or market making, and what changed in 2025-2026?

### Takeaway
Kalshi sports prices sit within about one point of DraftKings, FanDuel and Pinnacle, and after fees Kalshi offered the best price on only 9% of outcomes in one 488-game study versus 20% for Pinnacle, so taker-side line-comparison edge is thin and unproven. Professional firms (Susquehanna, Jump) now supply liquidity, Kalshi has moved to delay order execution against courtsiding, and no published P&L exists for retail line-comparison, live-lag or market-making bots.

### Cited Findings
- Study of 488 games across eight sports (Sept 2026): after fees, Pinnacle had the best odds on 20% of outcomes and Kalshi on 9%; Pinnacle was often best on underdogs and Novig on favourites; prediction markets as a group were the cheapest venues but Kalshi was the exception. [MEDIA/blog-style study, no peer review] — [CoinCheckup](https://coincheckup.com/blog/are-prediction-markets-smarter-than-bookmakers-57-betting-sites-priced-the-same-game-within-3-4-points)
- The three prediction markets agreed with DraftKings, FanDuel and Pinnacle to within about one point; 57 sites priced the same game within 3.4 points. [MEDIA] — [CoinCheckup](https://coincheckup.com/blog/are-prediction-markets-smarter-than-bookmakers-57-betting-sites-priced-the-same-game-within-3-4-points)
- Vig comparisons conflict: one 2026 sample of 64 NBA/NHL/MLB markets put Kalshi sports vig at 0.85% versus 4.62% on sportsbook lines; an NFL Week 1 analysis (28 data points) put Kalshi at 4.32% versus 4.44% FanDuel and 4.51% DraftKings. Small samples, some from interested parties. [MEDIA] — [tech-insider](https://tech-insider.org/prediction-markets/sports-prediction-markets/); [Covers](https://www.covers.com/industry/kalshi-edges-fanduel-draftkings-sportsbooks-in-nfl-week-1-pricing-sept-16-2026)
- Kalshi's taker fee peaks near 50 cents, the price where sports bettors most often trade. [MEDIA] — [Sharp Football Analysis](https://www.sharpfootballanalysis.com/prediction-markets/kalshi/)
- Standard method documented: de-vig the sharp book line, compare with the Kalshi contract price, subtract fees. Guides give the method but no results. [PRACTITIONER] — [OddsShopper: devig odds for Kalshi](https://www.oddsshopper.com/articles/betting-101/devig-odds-for-kalshi)
- An MLB Kalshi bot on GitHub uses Pinnacle's vig-free price as its main signal; its 2024-2025 closing-line-value backtest found the author's own model underperformed Pinnacle whenever the two disagreed. [PRACTITIONER, small unverified project] — [mmoore07129/mlb-kalshi-bot](https://github.com/mmoore07129/mlb-kalshi-bot)
- Adjacent evidence on sharp-line following: a soccer study of bets flagged as positive-EV against Pinnacle closing odds realised 1.9% ROI on 6,806 bets against 4.2% expected. Sportsbooks, not Kalshi. [PRACTITIONER] — [Networked substack: a view from the Pinnacle](https://networked.substack.com/p/a-view-from-the-pinnacle)
- Becker's analysis of 72.1 million Kalshi trades: wealth moves from takers to makers; the maker-taker gap in sports is 2.23 percentage points on $6.1 billion of buy volume; at 50 cents takers show -2.65% and makers +2.66%; at 1 cent takers win 0.43% of the time versus an implied 1%. [PRACTITIONER analysis, seen only via a repost] — [KuCoin repost](https://www.kucoin.com/news/flash/analysis-reveals-systematic-wealth-transfer-in-prediction-markets)
- Bartlett and O'Hara, "Adverse Selection in Prediction Markets: Evidence from Kalshi" (41.6 million trades, conference version July 2026): single-name markets show more informed price impact, yet makers earn about twice as much per contract there because takers systematically overbet YES in markets that mostly settle NO; one-sided order flow predicts maker losses in single-name markets. [ACADEMIC] — [NBER conference paper](https://conference.nber.org/conf_papers/f243677.pdf); [Stanford Law summary](https://law.stanford.edu/publications/adverse-selection-in-prediction-markets-evidence-from-kalshi/)
- Institutional entry: Susquehanna was Kalshi's first official market maker (reduced fees, higher limits) and is often the counterparty on parlays; Jump Trading is reported to be taking stakes in Kalshi and Polymarket in exchange for liquidity; Jump ran a sports team on Betfair until about 2023. [MEDIA] — [Front Office Sports](https://frontofficesports.com/article/demystifying-the-role-of-market-makers-in-prediction-markets/); [Finance Magnates](https://www.financemagnates.com/forex/prop-firm-jump-trading-enters-prediction-markets-under-the-radar-as-volumes-surge/)
- Counterpoint: Risk.net reported most prop shops are still holding off because of patchy liquidity and legal uncertainty. [MEDIA] — [Risk.net](https://www.risk.net/markets/7963620/will-kalshi-and-polymarket-win-over-prop-shops-don%E2%80%99t-bet-on-it)
- Parlays are a retail loss centre: customers reportedly lost $116.8 million on 2026 sports combo contracts; Kalshi earned about $35 million in parlay fees. [MEDIA] — [Casino.org](https://www.casino.org/news/kalshi-claims-it-isnt-a-sportsbook-but-has-made-35-million-in-parlay-fees-this-year-alone/); [The American Prospect](https://prospect.org/2026/08/26/house-always-wins-kalshi-prediction-markets/)
- Live lag: Kalshi planned a delay on order execution, which a bettor quoted in the report said would effectively end courtsiding. [MEDIA, short item, no data] — [Gambling911](https://www.gambling911.com/node/78397)
- Live lag: official data feeds arrive 3 to 4 seconds ahead of video (about 0.04 s delivery); Kalshi has a Sportradar data deal and streams order-book data to trading firms over DoubleZero fibre. [Law review / MEDIA] — [Georgetown Law Technology Review](https://georgetownlawtechreview.org/already-scored-information-asymmetry-in-real-time-sports-betting/GLTR-02-2026/); [Action Network: Kalshi-Sportradar deal](https://www.actionnetwork.com/news/what-the-new-kalshi-and-sportradar-deal-actually-means); [CoinMarketCap](https://coinmarketcap.com/academy/article/kalshi-doublezero-live-order-book-data-institutional-traders)
- Anecdote only: a commenter says a friend made money at live baseball games picking off stale orders; Reddit users allege TV is 30-120 s behind live. [PRACTITIONER anecdote] — [Bits, Bytes and Bets comments](https://bitsbytesandbets.substack.com/p/prince-charming/comments)

### Inferences
- Taking Kalshi sports prices because they differ from a de-vigged Pinnacle line has no documented positive result, and the available evidence (one-point agreement, Kalshi best on 9% of outcomes after fees, realised ROI under half of expected in the soccer analogue) says the residual is smaller than the taker fee near 50 cents.
- Live in-game lag trading is a speed contest against firms with paid official feeds and direct order-book links, plus an exchange-imposed execution delay. A retail API bot on free data is the stale quote in that contest, not the one picking it off.
- The only side with documented positive expectancy in sports is the maker side (2.23 point gap; makers earning more in single-name markets). For a $70 account this means resting limit orders rather than crossing the spread, with the documented failure mode being one-sided flow (informed takers) around news and in-play events.
- Parlays/combos are documented as strongly negative for retail takers and should be excluded.

### Gaps
- No peer-reviewed Kalshi-versus-Pinnacle efficiency study; the arXiv paper 2607.14430 and GWU working paper 2026-001 appeared in results but their findings were not retrievable.
- No published P&L, win rate or spread-capture figure for any retail sports market-making or line-comparison bot on Kalshi.
- No measurement of how sports spreads or edges changed after market makers entered; the "edges decayed" narrative is inferred from entry, not measured.
- Details and effective date of Kalshi's order-execution delay were not confirmed from a primary source.
- Nothing found on props or totals specifically.

## Near-settlement harvesting: buying 95-99 cent contracts whose outcome is effectively decided

### Takeaway
Academic work confirms a favourite-longshot bias on Kalshi (high-priced contracts win slightly more often than priced, with a small statistically significant positive return above 50 cents, and the bias is shrinking), but no rigorous study of a 95-99 cent harvesting strategy exists; the gain per contract is about a cent against a near-total loss when wrong, so one rule misread or settlement surprise erases dozens of wins.

### Cited Findings
- Bürgi, Deng and Whelan, "Makers and Takers" (300,000+ Kalshi contracts): prices are fairly accurate and improve near close, but show favourite-longshot bias; contracts under 10 cents lose heavily; contracts above 50 cents show a statistically significant small positive return; the bias is shrinking over time. [ACADEMIC] — [MPRA version](https://mpra.ub.uni-muenchen.de/126350/1/MPRA_paper_126350.pdf); [Karl Whelan summary](https://www.karlwhelan.com/?p=2402); [CESifo listing](https://www.ifo.de/en/cesifo/publications/2026/working-paper/makers-and-takers-economics-kalshi-prediction-market)
- Same paper: average return across contracts is about -20% before fees and -22% after; one summary puts takers at about -32% and makers at about -10%. The model assumes the pre-2025 structure where only takers paid fees. [ACADEMIC, figures via summaries] — [VoxEU/CEPR column](https://cepr.org/voxeu/columns/economics-kalshi-prediction-market)
- Becker analysis: 95-cent contracts won 95.83% of the time (about +0.83 points before fees). [PRACTITIONER via repost] — [KuCoin repost](https://www.kucoin.com/news/flash/analysis-reveals-systematic-wealth-transfer-in-prediction-markets)
- Fee formula: taker fee = round up(0.07 x contracts x price x (1 - price)) to the next cent; maker fee uses 0.0175 and applies only to series listed with maker fees; no settlement fee. [Secondary sources quoting the schedule] — [Kalshi fee schedule PDF](https://kalshi.com/docs/kalshi-fee-schedule.pdf); [DEV Community explainer](https://dev.to/polytrage/kalshis-fee-structure-explained-55lg)
- Fee as a share of stake: 6.3% at 10 cents, 0.7% at 90 cents. [MEDIA] — [Allium: Kalshi fees peak near 50 cents](https://allium.so/blog/kalshi-fees-why-the-cost-peaks-near-50-cents/)
- Some series carry non-standard fee multipliers (157 series listed on 10 Oct 2026 by one source, 129 by another on a different date); sources conflict on whether the schedule in force is dated 5 Feb or 7 Jul 2026. — [botforkalshi fee explainer](https://www.botforkalshi.com/blog/kalshi-fees-explained.md); [OddsShopper fee schedule by market](https://www.oddsshopper.com/articles/prediction-markets/kalshi-fee-schedule-by-market)
- Practitioner critique of "bonds": hard-to-price tail risk and adverse selection make the 95-98 cent range unattractive to at least one experienced trader. [PRACTITIONER] — [Whirligig Bear: so-called bonds in prediction markets](https://whirligigbear.substack.com/p/so-called-bonds-in-prediction-markets)
- Vendor data on crypto 15-minute windows (outside this scope but the only measured figure found): across 6,298 settled windows, buying the leading side at the ask was worth about +0.67 cents per contract before fees. [VENDOR] — [botforkalshi 15-minute bitcoin post](https://www.botforkalshi.com/blog/kalshi-15-minute-bitcoin-markets.md)
- Weather-specific tail risks named by Kalshi: determination can be delayed or differ when the CLI high is inconsistent with METAR 6/24-hour highs or the final CLI is lower than the preliminary. [EXCHANGE] — [Kalshi help: weather markets](https://help.kalshi.com/markets/popular-markets/weather-markets)
- Legal commentary flags ambiguity in contract wording as a general prediction-market risk. [Law firm] — [Steptoe](https://www.steptoe.com/en/news-publications/its-not-on-the-house-the-risks-of-ambiguity-in-prediction-markets.html)
- Roosevelt Institute estimate: takers lost $584 million on Kalshi from July 2021 to mid-May 2026; Kalshi disputes the figure. [Think tank; contested] — [Roosevelt Institute](https://rooseveltinstitute.org/blog/since-kalshis-launch-ordinary-users-have-lost-half-a-billion-dollars/); disputed in [Casino.org](https://casino.org/news/kalshi-rebuffs-think-tank-claim-regular-traders-lost-584-million-on-platform)

### Inferences
- Arithmetic from the fee formula: one contract bought as taker at 95 cents costs 0.07 x 0.95 x 0.05 = 0.33 cents, rounded up to 1 cent on a single-contract order. Against Becker's +0.83 point average excess win rate at 95 cents, a taker buying one contract at a time is negative after fees; the rounding penalty shrinks only when many contracts are bought in one order (100 contracts: 34 cents, i.e. 0.34 cents each). With $70, about 73 contracts at 95 cents is the maximum, concentrating the whole account in one outcome.
- At 99 cents the fee (0.07 x 0.99 x 0.01 = 0.07 cents per contract, rounded up per order) can consume most or all of the 1-cent gain on small orders; the strategy only works as a maker (resting bids) or in size.
- Break-even accuracy is brutal: at 97 cents a single loss cancels about 32 wins before fees. The measured excess win rate is an average over all contracts at that price, not over contracts a bot selects as "decided", so it is a ceiling for blind buying and says nothing about selection skill.
- The combination best supported by the sources is weather-specific: a bracket becomes effectively decided once the station's observed high has exceeded it (a high cannot un-happen), which is a physical rather than statistical certainty. The remaining risks are exactly the ones Kalshi names (CLI versus METAR inconsistency, intraday feed rounding at the bracket edge) plus the standard-time day boundary. Kalshi's 97.7% accuracy at four hours implies these are usually already priced at 97-99 cents.

### Gaps
- No rigorous study of returns specifically for 95-99 cent contracts held to settlement, by category, net of the current fee schedule.
- The paper's exact return figures for the 90+ cent bucket and any sports/weather/economics category breakdown were not retrievable.
- No documented frequency of Kalshi settlement reversals or disputes in weather, economics or sports.
- No data on how much size is typically offered at 95-99 cents in weather or sports brackets near close.
- Current fee schedule effective date and which weather/sports series carry maker fees or non-standard multipliers need checking directly on kalshi.com/fee-schedule.

## For each method: required data, typical edge after fees, frequency, capacity at small size, and failure modes (ranked by evidence)

### Takeaway
Ranked by strength of evidence, the only edge with repeated independent support is structural (being the maker rather than the taker, and avoiding longshots and parlays); every model-based taker edge in weather, economics and sports is either unproven, backtest-only, or documented as losing in live trading. For a $70 API account the realistic plan is to treat all of these as hypotheses to validate on the account's own data at minimum size.

### Cited Findings

1. Maker-side positioning and avoiding longshots/parlays — evidence: strongest (two academic papers plus one large trade-level analysis)
- Makers earn more than takers; takers overpay for low-probability YES; at 50 cents takers -2.65%, makers +2.66%; sports gap 2.23 points. — [KuCoin repost of Becker](https://www.kucoin.com/news/flash/analysis-reveals-systematic-wealth-transfer-in-prediction-markets); [MPRA: Makers and Takers](https://mpra.ub.uni-muenchen.de/126350/1/MPRA_paper_126350.pdf)
- Failure mode: one-sided (toxic) order flow predicts maker losses in single-name markets. — [NBER conference paper](https://conference.nber.org/conf_papers/f243677.pdf)
- Fee: maker fee is zero unless the series is listed with maker fees, else a quarter of the taker rate. — [DEV Community explainer](https://dev.to/polytrage/kalshis-fee-structure-explained-55lg)

2. Weather same-day observation tracking with exact settlement handling — evidence: mechanics verified, profitability unverified
- Data (free): the settlement station's observations and the CLI product from NWS; station and day-boundary rules from Kalshi. — [Kalshi help: weather markets](https://help.kalshi.com/markets/popular-markets/weather-markets)
- Limit on edge: markets are 97.7% accurate at four hours and 98.6% at one hour. — [Kalshi Research: Hedging Climate Risk](https://kalshi.com/research/kalshi-research-hedging-climate-risk.pdf)
- Failure modes: intraday feed reads cold versus CLI (about 0.74 F in one sample, matching only a third of the time); standard-time day boundary; wrong station. — [aryanvaid2108/prediction-trading](https://github.com/aryanvaid2108/prediction-trading); [OddsShopper: settlement station trap](https://www.oddsshopper.com/articles/prediction-markets/kalshi-settlement-station-trap)

3. Weather day-ahead forecast model versus price (ensemble/NBM) — evidence: backtest and vendor claims positive, the one audited live record negative
- Data (free): Open-Meteo GFS ensemble (31 members). — [suislanchez/polymarket-kalshi-weather-bot](https://github.com/suislanchez/polymarket-kalshi-weather-bot)
- Claimed edge: +5.5 cents per contract after fees in a walk-forward backtest, 1,332 trades (book author). — [Leanpub](https://leanpub.com/kalshitradingsystem)
- Live counter-evidence: -$94 live over 138 trades; flat for a meteorologist over three months. — [Boggan postmortem](https://zionboggan-code.pages.dev/prediction-market-bot-postmortem/); [SCCG](https://sccgmanagement.com/sccg-articles/2026/12/10/can-meteorologists-beat-weather-prediction-markets-on-kalshi/)
- Frequency: daily markets in many cities (Kalshi's rain study alone covers 30 cities). — [Kalshi Research: From Weather to Sports](https://kalshi.com/research/kalshi-research-from-weather-to-sports.pdf)

4. Near-settlement harvesting of 95-99 cent contracts — evidence: bias is real but small, no strategy study
- Edge: about +0.83 points at 95 cents before fees; fee 0.7% of stake at 90 cents; per-order round-up to a cent. — [KuCoin repost of Becker](https://www.kucoin.com/news/flash/analysis-reveals-systematic-wealth-transfer-in-prediction-markets); [Allium](https://allium.so/blog/kalshi-fees-why-the-cost-peaks-near-50-cents/)
- Failure: tail risk and adverse selection in the 95-98 range. — [Whirligig Bear](https://whirligigbear.substack.com/p/so-called-bonds-in-prediction-markets)

5. Gas-price trend/drift model — evidence: one unverified trader model
- Data (free): AAA daily national average; EIA weekly series for volatility. Claimed gap in one instance: 60-62% market versus 79% model. — [Action Network](https://www.actionnetwork.com/prediction-markets/american-gas-prices-crash-stand-kalshi-prediction-market)
- Pitfall: strict-inequality strikes. — [OddsShopper: Kalshi gas price markets](https://www.oddsshopper.com/articles/prediction-markets/kalshi-gas-price-markets)

6. Sports line comparison against de-vigged sharp books (taker) — evidence: method documented, results absent or negative
- Kalshi within about one point of sharp books; best price on 9% of outcomes after fees. — [CoinCheckup](https://coincheckup.com/blog/are-prediction-markets-smarter-than-bookmakers-57-betting-sites-priced-the-same-game-within-3-4-points)
- Own-model bets underperformed Pinnacle in the one CLV backtest found. — [mmoore07129/mlb-kalshi-bot](https://github.com/mmoore07129/mlb-kalshi-bot)

7. Macro nowcast versus Kalshi (CPI, jobs, Fed) — evidence: against
- Kalshi matches or beats consensus and the Cleveland Fed nowcast. — [Federal Reserve FEDS paper](https://www.federalreserve.gov/econres/feds/files/2026010pap.pdf); [Kalshi Research: August CPI preview](https://kalshi.com/research/kalshi-research-august-cpi-preview.pdf)

8. Live in-game sports lag — evidence: against for retail
- Official feeds run 3-4 s ahead of video, firms get direct order-book feeds, and Kalshi is adding an execution delay. — [Georgetown Law Technology Review](https://georgetownlawtechreview.org/already-scored-information-asymmetry-in-real-time-sports-betting/GLTR-02-2026/); [Gambling911](https://www.gambling911.com/node/78397)

### Inferences
- No source documents a typical after-fee edge for any of these methods from live trading; the numbers above are a backtest (method 3), an average bias (methods 1 and 4), or a single instance (method 5). The reader should not expect a quoted edge to transfer.
- At $70, liquidity is not binding in any of these markets, but three small-account effects are: per-order fee round-up, inability to diversify harvesting positions, and too few trades to distinguish a 2-3 point edge from luck (the documented losing weather bot needed 138 trades to be diagnosed).
- A sensible validation order follows the evidence ranking: log maker-versus-taker fills first, paper-trade the weather observation method against actual CLI outcomes for the specific stations, and backtest gas drift on historical AAA data, before committing capital to any forecast-versus-price model.
- A common thread in documented failures: overconfident probabilities (no uncertainty floor), wrong settlement source or day boundary, post-hoc filtering of results, and broken settlement reconciliation that hid true P&L.

### Gaps
- No live, independently verified after-fee edge figure for any non-crypto method.
- No data on opportunity frequency (how often a bracket trades away from a model by more than fees) for any category.
- Order-book depth at small size in weather, gas and macro markets was not measured here; it could be checked directly through the account's Kalshi API access.
- Hosts that would have allowed verification of the above from primary text were unreachable in this session (help.kalshi.com, kalshi.com research PDFs, federalreserve.gov PDF, cepr.org, ucd.ie, mpra, conference.nber.org, oddsshopper.com, substack, leanpub.com, pages.dev sites); all figures should be treated as search-summary level until re-read.

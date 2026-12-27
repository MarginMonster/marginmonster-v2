# Kalshi fees, maker/taker economics, liquidity incentives and API rules (as of 2026-12-27)

**Read this first: source-quality caveat.** This research session could not open any web page directly: kalshi.com, docs.kalshi.com, help.kalshi.com, cftc.gov, docs.polymarket.com and third-party sites were all blocked by the session's network allowlist. Evidence therefore comes from two places only:
1. **Live Kalshi API calls on the user's own production account (2026-12-27)** - the strongest evidence here; marked **[LIVE API]**.
2. **Web-search result summaries** of official and third-party pages - marked **[search summary]**. I did not read the underlying pages, so exact wording, numbers and dates from these are unverified against the primary text. Where the summary attributed something to an official Kalshi/CFTC/Polymarket page I say so, but treat it as "reported", not "confirmed".

The official fee schedule PDF (kalshi.com/docs/kalshi-fee-schedule.pdf) was NOT read. Before any real-money decision, verify per-series fees with `GET /series/{ticker}` (fields `fee_type`, `fee_multiplier`) and compare the `fee` field on actual fills.

---

## 1. General taker/maker fee formula and which series differ

### Takeaway
Standard Kalshi fee is quadratic: taker = round-up(M x 0.07 x C x P x (1-P)); most series charge makers nothing, while a minority (~160-195 of ~16,000 series, mostly major sports games plus some economics such as Fed/CPI) charge makers round-up(M x 0.0175 x C x P x (1-P)), i.e. one quarter of the taker fee. The API exposes this per series via `fee_type` (`quadratic` vs `quadratic_with_maker_fees`) and `fee_multiplier`.

### Cited Findings
- Taker fee = round up(M x 0.07 x C x P x (1-P)); maker fee (where charged) = round up(M x 0.0175 x C x P x (1-P)); M = series multiplier, C = contracts, P = price in dollars. [search summary of third-party explainers, not the official PDF] — [quantvps](https://www.quantvps.com/blog/kalshi-fees-explained); [botforkalshi](https://www.botforkalshi.com/blog/kalshi-fees-explained); [theedgekit](https://www.theedgekit.com/guides/kalshi-fees)
- Maximum taker fee is at P = 0.50: $1.75 per 100 contracts (1.75c per contract) at M = 1. [search summary] — [quantvps](https://www.quantvps.com/blog/kalshi-fees-explained)
- One source counted 15,883 of 16,078 series on 2026-11-11 using the standard taker fee with no maker fee; another counted 160 series with taker-plus-maker fees (examples: NFL games, Fed funds rate, CPI); another counted 157 on 2026-10-08; a fourth headline says "195 exceptions". Counts conflict by source and date. [search summary] — [botforkalshi](https://www.botforkalshi.com/blog/kalshi-fees-explained); [predictionnerd](https://predictionnerd.com/kalshi-fees/); [viksaffiliates](https://viksaffiliates.com/blog/kalshi-fees-by-market-2026)
- A reported 14 series are fee-free (M = 0), including BTC and ETH year-end price ranges; one article cites 15 series with a half or zero multiplier. [search summary] — [predictionnerd](https://predictionnerd.com/kalshi-fees/)
- A third fee type, `quadratic_with_combo_maker_fees`, reportedly uses a 0.5 maker multiplier (0.035 coefficient) rather than 0.25 (0.0175). [search summary, single third-party source] — [edgeoutcome](https://edgeoutcome.com/blog/2026-12-21-kalshi-fees-explained/)
- Maker fees are charged only when the resting order fills; cancelling is always free. [search summary] — [learnkalshi](https://learnkalshi.com/kalshi-fees/); [kalshispy](https://kalshispy.com/kalshi-fees)
- [LIVE API, 2026-12-27] Series-level fee fields returned by Kalshi production for the user's account: KXBTC15M `fee_type: quadratic, fee_multiplier: 1`; KXETH15M `quadratic, 1`; KXBTCD `quadratic, 1`; KXHIGHNY `quadratic, 1`; KXINX `quadratic, 1`; KXNFLGAME `quadratic_with_maker_fees, 1`; KXFED `quadratic_with_maker_fees, 1`. — [Kalshi API GET /series/{ticker}](https://docs.kalshi.com/api-reference)
- Kalshi Prime LLC (the FCM/perpetuals product) has a separate basis-point schedule (e.g. taker 12 bps / maker 1.5 bps of notional, as of 2026-10-28); it does not apply to event contracts. [search summary of official Kalshi document] — [Kalshi Prime Fee Disclosure Statement](https://kalshi-public-docs.s3.amazonaws.com/regulatory-kinetics/documents/Fee%20Disclosure%20Statement.pdf)

### Inferences
- Per-contract taker fee at M = 1 (my arithmetic from the formula, before rounding): 50c -> 1.75c; 40c/60c -> 1.68c; 30c/70c -> 1.47c; 20c/80c -> 1.12c; 10c/90c -> 0.63c; 5c/95c -> 0.33c; 2c/98c -> 0.14c. Maker fee on maker-fee series is one quarter of each figure (0.44c at 50c).
- A taker round trip (buy and sell before settlement, both near 50c) costs about 3.5c per contract = about 7% of a 50c stake. Holding to settlement costs only the entry fee (no settlement fee is reported in any source found), so early cash-out as a taker roughly doubles fee drag.
- Entering as a maker on a `quadratic` series (all crypto and weather series checked) is fee-free; a maker-in / maker-out round trip there costs zero in fees.
- Older write-ups (2024-2025) describing S&P/Nasdaq index series as having a halved 0.035 taker coefficient are not supported by today's API: KXINX returns multiplier 1. Treat that as outdated unless the official PDF says otherwise.

### Gaps
- Official fee schedule PDF not read: the exact effective date, full list of maker-fee series, zero-fee series and any explicit per-order fee cap are unconfirmed.
- No source found stating a settlement fee or a hard dollar fee cap beyond the natural 1.75c/contract maximum.

---

## 2. Fees by category: crypto (15-minute and hourly/daily), sports, weather, economics

### Takeaway
On the series checked live, crypto (KXBTC15M, KXETH15M, KXBTCD), weather (KXHIGHNY) and S&P (KXINX) are standard taker-only: 0.07 x P x (1-P) to takers, zero to makers. NFL game markets and Fed funds markets charge makers too (0.0175 x P x (1-P)), so resting orders there are not free.

### Cited Findings
- [LIVE API, 2026-12-27] KXBTC15M ("BTC 15 min") and KXETH15M ("ETH 15 min"): `fee_type: quadratic`, `fee_multiplier: 1`, frequency `fifteen_min`; settlement = average of 60 CF Benchmarks RTI prices in the last minute before expiration. — [Kalshi API GET /series/KXBTC15M](https://docs.kalshi.com/api-reference)
- [LIVE API] KXBTCD ("Bitcoin price Above/below", hourly): `quadratic`, multiplier 1. — [Kalshi API GET /series/KXBTCD](https://docs.kalshi.com/api-reference)
- [LIVE API] KXHIGHNY ("Highest temperature in NYC", daily): `quadratic`, multiplier 1. — [Kalshi API GET /series/KXHIGHNY](https://docs.kalshi.com/api-reference)
- [LIVE API] KXNFLGAME ("NFL Game"): `quadratic_with_maker_fees`, multiplier 1. — [Kalshi API GET /series/KXNFLGAME](https://docs.kalshi.com/api-reference)
- [LIVE API] KXFED ("Fed funds rate"): `quadratic_with_maker_fees`, multiplier 1. — [Kalshi API GET /series/KXFED](https://docs.kalshi.com/api-reference)
- [LIVE API] KXINX ("S&P 500 range", daily): `quadratic`, multiplier 1. — [Kalshi API GET /series/KXINX](https://docs.kalshi.com/api-reference)
- Maker-fee series are reported to be mostly major sports games, plus examples such as Fed funds rate and CPI. [search summary] — [botforkalshi](https://www.botforkalshi.com/blog/kalshi-fees-explained)

### Inferences
- Lowest-cost venues for a small bot: any `quadratic` series traded with resting (post-only) orders = zero fee. That includes the 15-minute crypto series, hourly BTC ladders and daily temperature markets.
- On sports game and Fed/CPI markets, a maker round trip at 50c costs about 0.875c per contract (2 x 0.4375c); a taker round trip about 3.5c.
- Fees shrink quadratically toward the price extremes, so taker trades at 5c/95c cost under 0.35c per contract, versus 1.75c at 50c. A 15-minute market bought at its opening ~50c price pays the maximum fee rate.

### Gaps
- Only seven series were checked live. Other KXHIGH* cities, other sports (NBA, MLB, soccer), CPI/jobs series and other crypto series (SOL, XRP 15-minute, daily ranges) were not individually verified; check each with `GET /series/{ticker}`.
- Whether a `quadratic_with_maker_fees` series' multiplier applies identically to maker and taker legs is not confirmed from primary text.

---

## 3. Liquidity Incentive Program, Volume Incentive Program, market-maker programs, maker rebates

### Takeaway
The Volume Incentive Program was terminated (effective no earlier than 2026-10-13). The Liquidity Incentive Program (pays resting orders from a per-market daily pool, open to ordinary accounts) and a separate bid-for-a-seat Designated Liquidity Provider (DLP) Market Making Program both appear to exist in late 2026, but their current terms and end dates conflict across sources and must be checked on kalshi.com/incentives. Kalshi has no general maker rebate on event contracts.

### Cited Findings
**Liquidity Incentive Program (LIP) - retail-accessible**
- Kalshi's help center describes a Liquidity Incentive Program rewarding resting orders, with start 2025-09-15 and end 2026-09-01, daily rewards of $10-$1,000 per market per day and a minimum payout of $1.00. [search summary of official help page; page may be stale] — [Kalshi Help: Liquidity Incentive Program](https://help.kalshi.com/en/articles/13823851-liquidity-incentive-program)
- A CFTC filing reportedly lowers the minimum daily reward from $10 to $1 and the minimum payment to a participant from $1 to $0.01, effective on or after 2026-12-31. [search summary of CFTC filing] — [CFTC filing rules12152670719](https://www.cftc.gov/filings/orgrules/rules12152670719.pdf)
- Scoring: the order book is snapshotted once per second at a random moment; each resting order that helps reach a per-side "Target Size" is scored on size and proximity to a "Reference Price"; orders at or better than the Reference Price get full credit and orders further away are discounted by a "Discount Factor" per tick. A snapshot does not count if the market is closed or lacks two-sided liquidity meeting Target Size on each side. What matters is the participant's share of qualifying liquidity, not absolute size. [search summary of official help page] — [Kalshi Help: Liquidity Incentive Program](https://help.kalshi.com/en/articles/13823851-liquidity-incentive-program)
- Payout: each user's snapshot scores are summed and divided by all users' summed scores for the period; that share is multiplied by the period's reward pool. [search summary of Kalshi CFTC notice] — [Kalshi LIP July 15, 2026 Update](https://kalshi-public-docs.s3.amazonaws.com/regulatory/notices/Liquidity%20Incentive%20Program%20-%20July%2015,%202026%20Update.pdf); original [August 2025 Volume and Liquidity Incentive Program filing](https://kalshi-public-docs.s3.amazonaws.com/regulatory/notices/Volume%20and%20Liquidity%20Incentive%20Program%20-%20August%202025.pdf) (older, 2025)
- Third-party sources describe pools of $1-$1,000 per market per day and a "DiscountFactor^N x Size" weighting; one says the program is open until 2027-01-01. Unverified against the filing. [search summary] — [predictefy](https://blog.predictefy.com/kalshi-incentive-program); [clawarbs](https://clawarbs.com/blog/polymarket-kalshi-liquidity-rewards/)
- Kalshi publishes which markets carry incentives at kalshi.com/incentives/coverage. [search result listing only] — [Kalshi incentives coverage](https://kalshi.com/incentives/coverage)

**Designated Liquidity Provider (DLP) Market Making Program - application/bidding**
- Kalshi's October 2026 CFTC submission amends its May 2026 Liquidity Provider Program and renames it the Designated Liquidity Provider Market Making Program. Participants apply through a Bidding Period for a given Incentivized Series; only approved DLPs receive rewards. [search summary of official filing] — [Kalshi DLP Program Amendment, 2026-10-19](https://kalshi-public-docs.s3.amazonaws.com/regulatory/notices/Designated%20Liquidity%20Provider%20Market%20Making%20Program%20Amendment.pdf); [CFTC rules10142633803](https://www.cftc.gov/filings/orgrules/rules10142633803.pdf)
- Rewards are reduced proportionally for uptime shortfall and no reward is paid at or below 50% uptime; paid monthly in USD; capped by market category and never above $50,000 per series per week per DLP. [search summary] — [Kalshi DLP Program Amendment](https://kalshi-public-docs.s3.amazonaws.com/regulatory/notices/Designated%20Liquidity%20Provider%20Market%20Making%20Program%20Amendment.pdf); secondary [predictefy](https://blog.predictefy.com/kalshi-market-maker-program)
- Kalshi's DLP rewards page lists bidding for incentive periods 2027-01-01 to 2027-03-31, 6 targeted DLPs per series, bidding closing 2026-12-28 11:59 PM ET, contact auctions@kalshi.com. [search summary of official page] — [Kalshi DLP rewards](https://kalshi.com/incentives/dlp-rewards)
- Designated Market Makers and Affiliated Market Makers (SIG and Kalshi Trading) are reportedly not eligible for these rewards. [search summary, secondary] — [Navnoor Bawa Research](https://www.navnoorbawaresearch.com/p/kalshi-publishes-one-liquidity-subsidy)

**Volume Incentive Program (VIP) - ended**
- Kalshi filed with the CFTC on 2026-09-28 to end the Volume Incentive Program no earlier than 2026-10-13, without stating a reason; press linked it to wash-trading allegations. — [Legal Sports Report](https://www.legalsportsreport.com/279648/volume-rewards-program-on-kalshi-set-to-end-nearly-a-year-early/); [Yahoo Finance](https://finance.yahoo.com/markets/options/articles/kalshi-ends-trader-volume-rewards-102757314.html); [Crypto Briefing](https://cryptobriefing.com/kalshi-ends-volume-incentive-program/)
- While active, each eligible market had a fixed pool split pro rata by eligible volume; one reviewer reported a $0.005 per-contract cap and a 3c-97c qualifying price band. [search summary, single third-party review] — [SI review](https://www.si.com/prediction-markets/reviews/kalshi)

### Inferences
- A ~$70 account can in principle earn LIP rewards (no application; pro-rata share of a per-market pool), and the reported cut of the minimum payout from $1 to $0.01 from about 2026-12-31 would remove the main barrier that previously zeroed out tiny shares. Realistically the share will be small: scoring is pro rata on size near the reference price, snapshots only count when Target Size is met on both sides, and professional quoters dominate qualifying size. Expect cents to low dollars per day at best, and only on markets where the pool is large relative to competing liquidity.
- LIP rewards require resting near the touch continuously, which exposes a small account to adverse selection; on fast 15-minute crypto markets the adverse-selection loss can easily exceed the reward. Reward income should be treated as a bonus on quoting the bot would do anyway.
- The DLP program is not realistic for a $70 account: it needs approval through bidding, about 6 seats per series, and uptime obligations.
- No source describes a per-fill maker rebate on Kalshi event contracts; maker economics are "zero fee" (most series) or "quarter fee" (maker-fee series) plus any LIP share.

### Gaps
- Current LIP status on 2026-12-27 is unresolved: sources give end dates of 2026-09-01, 2027-01-01, and a filing effective on or after 2026-12-31. Whether crypto 15-minute or weather markets currently carry LIP pools, and their Target Size / Discount Factor / pool values, could not be checked (kalshi.com/incentives blocked).
- Whether the VIP shutdown actually completed on 2026-10-13 and whether a replacement exists is not confirmed.
- The DLP selection appendix is reportedly confidential.

---

## 4. API rate-limit tiers, order types, self-trade prevention, minimums, bot rules

### Takeaway
The user's account is on the Basic tier: read bucket 600 tokens refilling 200/s, write bucket 100 tokens refilling 100/s; with a standard request reportedly costing 10 tokens that is about 20 reads/s and 10 writes/s - ample for a small bot. Orders support post-only, GTC/IOC/FOK, an expiration time and two self-trade-prevention modes; bots are permitted, but spoofing and wash trading are prohibited.

### Cited Findings
- [LIVE API, 2026-12-27] Account limits: `usage_tier: basic`; read `bucket_capacity: 600, refill_rate: 200`; write `bucket_capacity: 100, refill_rate: 100`; no grants. — [Kalshi API GET /account/limits](https://docs.kalshi.com/getting_started/rate_limits)
- 2026 token-bucket model as described by third-party guides: standard request = 10 tokens; Basic 200 read / 100 write tokens per second; Advanced 300 / 300; Premier 1,200 / 1,200; Prime 4,800 / 4,800; additional Expert, Paragon and Prestige tiers (Prestige 12,000 read / 9,600 write). [search summary] — [edgeoutcome](https://edgeoutcome.com/blog/2026-11-02-kalshi-api-rate-limits/); [quantvps](https://www.quantvps.com/blog/kalshi-order-book-api-endpoints-explained)
- Older per-second model (page roughly a year old): Basic 20 reads / 10 writes per second; Advanced 30 / 30; Premier 100 / 100; Prime 400 / 400; Premier and Prime required 3.75% and 7.5% of monthly exchange volume plus technical competency. [search summary; OUTDATED] — [Kalshi docs mirror](https://kalshi-b198743e.mintlify.app/getting_started/rate_limits)
- Upgrade paths reported in 2026: Basic comes with signup; Advanced by calling an upgrade endpoint after at least one of the latest 100 orders was created via API; higher tiers earned from trailing volume share (one guide: Premier about 0.125%, Prime 0.50%) or assigned by Kalshi; figures vary by source. [search summary] — [edgeoutcome](https://edgeoutcome.com/blog/2026-11-02-kalshi-api-rate-limits/)
- Batch orders: a 25-order create batch needs 250 tokens available on arrival or the whole batch is rejected. [search summary of official docs] — [Kalshi docs: rate limits](https://docs.kalshi.com/getting_started/rate_limits)
- Create Order V2 request fields include `time_in_force`, `self_trade_prevention_type`, `post_only`; endpoint `/portfolio/events/orders`. `time_in_force` values: `fill_or_kill`, `good_till_canceled`, `immediate_or_cancel`. [search summary of official docs plus third-party] — [Kalshi docs: Create Order V2](https://docs.kalshi.com/api-reference/orders/create-order-v2)
- Self-trade prevention values: `taker_at_cross` (incoming order cancelled if it would hit own resting order) and `maker` (resting order cancelled, matching continues); FIX codes 1 and 2. [search summary] — [Kalshi docs: FIX order entry](https://docs.kalshi.com/fix-margin/order-entry)
- A post-only order that would cross is rejected, not repriced. [search summary, third-party] — [kalshiview](https://kalshiview.com/blog/kalshi-order-types-explained-limit-market-ioc/)
- Expiration field name differs by source (`expiration_time` in Unix seconds vs legacy `expiration_ts`); changes to expiration validation and IOC interaction were announced in the changelog with a TBD date. [search summary] — [agentbets](https://agentbets.ai/guides/kalshi-api-guide/); [kalshi-go client](https://pkg.go.dev/github.com/iamkanishka/kalshi-go/orders)
- Kalshi Developer Agreement prohibits "Using the API to undermine the integrity of the markets, e.g. spoofing or wash" trading, and lets Kalshi change rate limits or API limits without notice. [search summary of official document] — [Kalshi Developer Agreement](https://kalshi-public-docs.s3.amazonaws.com/Kalshi-Developer-Agreement.pdf)
- [LIVE API] Each series lists trading prohibitions, e.g. persons with material non-public information on the underlying, employees of source agencies, and for sports: players, coaches, staff, league employees, owners and their households. — [Kalshi API GET /series/KXNFLGAME](https://docs.kalshi.com/api-reference)

### Inferences
- The 600-token read burst and 200/s refill match "10 tokens per request = 20 reads/s"; the write bucket (100, refill 100/s) matches 10 writes/s with no extra burst. A 25-order batch (250 tokens) therefore cannot fit in the Basic write bucket of 100; batches on Basic must be 10 orders or fewer (inference from the two figures above).
- Nothing found restricts automated strategies as such (scalping, market making, early exit). The constraints are conduct rules (no spoofing, wash trading, self-matching, trading on MNPI) and rate limits.
- For a maker-oriented bot: use `post_only: true` so an order never accidentally takes and pays 0.07 x P x (1-P), and use WebSocket feeds instead of REST polling to preserve read tokens.

### Gaps
- Official rate-limit page not read; token cost per endpoint type, whether cancels are discounted, and 429 retry behaviour are unconfirmed.
- Order minimums and fractional-contract rules were not found. One example payload shows string counts like "100.00", which suggests fixed-point counts, but minimum size is unconfirmed. Maximum open orders per account not found.

---

## 5. Fee rounding per order vs per fill; interest (APY)

### Takeaway
For a direct Kalshi account, fees are now reportedly rounded to $0.0001 per fill with a per-order accumulator, so 1-10 contract orders no longer pay a full rounded-up cent each - small orders are close to the pure formula. Interest (about 3.5% APY) requires roughly a $250 average balance, so it is irrelevant to a $70 account.

### Cited Findings
- Kalshi's fee-rounding documentation: a direct member's balance is rounded to $0.0001 after each fill; when a trade's balance change is more precise, a rounding fee brings it to that precision; a fee accumulator runs across all fills of an order so that the total fee converges to what a single equivalent fill would cost; it covers maker and taker fills and carries over when an order goes from taking to resting. Members who come through a broker/FCM have $0.01 precision. [search summary of official docs] — [Kalshi docs: Fee Rounding](https://docs.kalshi.com/getting_started/fee_rounding)
- Third-party guides conflict: several still say the fee rounds up to the next cent per order and advise combining small orders; others say splitting costs at most $0.0001 of rounding per order on a direct account. [search summary] — [theedgekit](https://www.theedgekit.com/guides/kalshi-fees); [rivo.markets](https://rivo.markets/learn/kalshi-fees); [predimarkets](https://predimarkets.com/insights/kalshi-cost-per-trade)
- Interest: Kalshi's help article lists 3.5% variable APY, accrued daily and paid monthly, with a minimum average monthly balance of $250 (cash plus positions); other Kalshi pages say the minimum is "up to $250" and account-specific. Earlier rates were 4.05% and 3.65%. US users only. [search summary of official help pages] — [Kalshi Help: APY on Kalshi](https://help.kalshi.com/en/articles/13823847-apy-on-kalshi); [Kalshi Help: Interest (APY)](https://help.kalshi.com/faq/interest-apy-on-kalshi)
- A limited-time program pays up to 7% APY on cash backing open positions if total position size is at least 1.5x that cash (otherwise 7% on position size / 1.5), with a per-user cap; Bitcoin positions qualify. [search summary of official help page] — [Kalshi Help article 19008065](https://help.kalshi.com/en/articles/19008065)

### Inferences
- With $0.0001 precision, a 1-contract taker order at 50c costs about $0.0175, not $0.02; at 10c about $0.0063, not $0.01. Under the older cent rounding a 1-contract order at 10c paid 1c = 10% of stake, so this change matters greatly for tiny orders. Whether the user's account is "direct" should be confirmed by checking the `fee` on a real 1-contract fill.
- Even at 3.5% APY, $70 would earn about $2.45 per year, and the account is below the reported $250 minimum, so interest is not a factor. Positions in 15-minute markets are held too briefly to matter in any case.

### Gaps
- The effective date of the $0.0001 rounding change was not found.
- Whether the 7% position program is still running on 2026-12-27 is unconfirmed.

---

## 6. Comparison with Polymarket

### Takeaway
Both venues use a p x (1-p) fee curve with free making on most markets. Polymarket's international platform charges takers a reported feeRate of 0.05 on BTC 5- and 15-minute markets (below Kalshi's 0.07) and pays maker rebates only to accounts with at least $200,000 of 30-day maker volume; Polymarket US uses a 0.0695 taker coefficient with small maker rebates. Neither rebate scheme pays a $70 account, and Polymarket's international site is not the US-regulated venue.

### Cited Findings
- Polymarket taker fees began 2026-01-05 on 15-minute crypto markets, to fund a Maker Rebates Program paid daily in USDC; fees extended to most categories on 2026-03-30. — [The Block](https://www.theblock.co/news/business/2026-01-06-polymarket-adds-taker-fees-to-15-minute-crypto-markets-to-fund-liquidity-rebates-384461); [search summary]
- Official formula: fee = C x feeRate x p x (1 - p), C = shares, p = price; makers pay no fees; combos and fee-free trades earn no maker rebates. [search summary of official docs] — [Polymarket docs: Fees](https://docs.polymarket.com/trading/fees)
- Maker Rebates page: taker feeRate 0.05 for BTC 5-minute and 15-minute up/down markets and 0.01 for other crypto markets; makers pay 0; rebate tiers by 30-day maker weighted volume: 0% under $200,000, then 3%, 7%, 10% and 15% at higher tiers (15% reportedly at $10M+), applied to taker fees generated by the maker's fills. Snippet was about 36 days old. [search summary of official docs] — [Polymarket docs: Maker Rebates Program](https://docs.polymarket.com/programs/maker-rebates)
- Conflicting third-party figures: 15-minute feeRate of 0.07 (up to $1.75 per 100 shares); flat 20% crypto rebate; 20% crypto / 15% sports / 25% other; older schedule with sports 0.030 and crypto 0.072. Likely older schedules. [search summary] — [turbinefi](https://www.turbinefi.com/blog/polymarket-fees); [datawallet](https://www.datawallet.com/crypto/polymarket-fees-explained)
- Category rates per one guide: 0 on geopolitics; 0.05 on sports, finance, elections and BTC 5/15-minute; 0.01 on economics, weather, culture. [search summary, third-party] — [startpolymarket](https://startpolymarket.com/learn/polymarket-fees/)
- Polymarket US (the CFTC-regulated US venue) fee schedule: taker coefficient 0.0695; maker rebate coefficients 0.0035 to 0.0104 by tier; 70% rebate of taker fees paid on API taker trades. [search summary of official docs] — [Polymarket US docs: Fee Schedule](https://docs.polymarket.us/fees)

### Inferences
- At 50c on a 15-minute BTC market: Kalshi taker 1.75c per contract; Polymarket international taker 1.25c per share (0.05 x 0.25); Polymarket US about 1.74c before any API rebate. Maker cost is zero on all three for these markets.
- If the reported Polymarket US "70% rebate on API taker trades" is accurate and applies to small accounts, its effective API taker cost (about 0.52c at 50c) would be well below Kalshi's; this is a single search-summary claim and needs direct verification before relying on it.
- Kalshi's own maker-side subsidy (LIP) is pro rata with no volume threshold, so it is more reachable for a tiny account than Polymarket's $200,000-volume rebate tiers.

### Gaps
- Official Polymarket category fee table and current rebate tiers were not read directly; third-party figures disagree.
- Eligibility conditions for the Polymarket US API taker rebate (tiers, minimums) not found.

---

## Access note for the report writer
To upgrade these notes from "reported" to "confirmed", the session's network settings would need to allow: kalshi.com, docs.kalshi.com, help.kalshi.com, www.cftc.gov, kalshi-public-docs.s3.amazonaws.com, docs.polymarket.com, docs.polymarket.us.

# Three evidence-based Kalshi models

*29 December 2026. Built from 16.5 days of real Kalshi prices and results, four months of coin prices, and six separate studies.*

## Bottom line

- **One edge survived testing.** In the last 3–6 minutes of a 15-minute crypto window, the side that is already almost certain to win is sold slightly too cheap. Over 16.5 days of real Kalshi prices, buying it won 645 of 646 times and returned **+0.63% per trade after fees**. At those prices it could have lost 5 times and still broken even.
- **It held up on data it had never seen.** I fixed the rules, then pulled 12.5 more days of Kalshi prices. On the new days the simple version won 723 of 725 (+0.66% per trade) and the strict version won all 144.
- **Four months of coin prices point the same way.** The same gap and timing came up 5,689 times and the side in front lost 15 times (0.26%). Break-even at Kalshi's prices is 0.78%.
- **Everything else I tested failed.** Ten other ideas, including weather, hourly-ladder arbitrage and out-predicting the price, showed no edge.
- **Your Sniper has the right idea in the wrong price zone.** At 90–94¢ Kalshi charges a fair price for the risk. At 97¢ and up, with the coin far from the target, it under-charges.
- **The edge is thin and the open question is fills.** If real risk is twice what the four-month history shows, the profit is gone. If the bot only ever gets the worst price of the following minute, the result falls to +0.19% per trade.
- **It is small money at this account size.** About 10–30 cents a day at $50. It scales with the account: roughly $1–3 a day at $500 and $10–30 a day at $5,000.
- **Nothing here is guaranteed.** Each model wins small and loses a whole stake when it's wrong. One loss wipes out about 127 wins. Expect a loss every week or two.

The three models are three ways to collect the same premium, plus one rulebook (the Governor) that decides how much money each gets. All three start in simulation and place no orders.

## What I tested

| # | Idea | Data | Verdict |
|---|---|---|---|
| 1 | Out-predict the 15-minute price with a better model | 4 days, 5 coins | Failed. Kalshi's price beat every model |
| 2 | Arbitrage hourly ladders against 15-minute markets | 92 hours, BTC and ETH | Failed. 0 of 2,405 chances cost under $1 |
| 3 | Weather from live station readings | 379 events | Failed. The market out-forecast the model 3–8 times over |
| 4 | Buy every weather bucket when the set costs under $1 | 9,841 event-hours | Failed. Happened 6 times |
| 5 | Currency and S&P 15-minute markets | Simulation bot, small sample | No edge shown |
| 6 | Kalshi's liquidity rewards | Program rules | Not available at this size |
| 7 | Final-minute arithmetic on the 60-second average | 87 windows, 68,474 trades | Failed. Already priced in |
| 8 | A reversal-risk model that finds mispriced spots | 4 months of history, checked on real prices | Failed. Where model and price disagree, the price is right |
| 9 | Buy early, cash out on swings (9 versions, earlier) | 3 days | Failed. All nine lost |
| 10 | Buy 90–97¢ favourites late | 16.5 days, 3,417 trades | Break-even |
| 11 | **Buy 97¢+ favourites late, with a big gap** | 16.5 days, 646 trades | **Positive** |

## The edge that survived

**The pattern.** Every row is from 16.5 days of real Kalshi prices: the first moment, with 3–6 minutes left, that the favoured side was on offer in that price zone.

| Price zone | Gap from target | Trades | Lost | Break-even | Result per trade |
|---|---|---|---|---|---|
| 90–97¢ | any | 3,417 | 6.2% | 6.4% | +0.15% ± 0.53 (nothing) |
| 90–94¢ (Sniper's zone) | 1.3+ normal moves | 1,022 | 6.85% | 7.34% | +0.49% ± 0.93 (nothing) |
| 94–97¢ | 1.3+ | 1,529 | 4.25% | 3.99% | −0.28% ± 0.62 (nothing) |
| 97–99.5¢ | any | 2,947 | 1.09% | 1.57% | +0.50% ± 0.22 |
| 97–99.5¢ | 2.0+ | 1,993 | 0.65% | 1.20% | +0.55% ± 0.18 |
| 97–99.5¢ | 2.5+ | 1,050 | 0.29% | 0.93% | +0.65% ± 0.17 |
| 97–99.5¢ | 3.0+ | 395 | 0% | 0.70% | +0.71% |

The premium appears at 97¢ and the loss rate falls as the gap grows. Below 97¢ there is nothing. This table uses the simple gap measure. Lockbox uses the steadier one described below, which trades less often and lost less.

**Why it exists.** 73% of the contracts traded on the near-certain side are sold into the bid. Kalshi's records can't say who those sellers are. My reading is that they are people cashing out a winner early and people buying the long shot for a cent or two. Both accept a worse price than the odds justify. These models take the other side. You said at the start that the early cash-out is where the money is. The data agrees, with one change: the profit is in paying for the cash-out, not taking it.

**Gap measure.** "Normal moves" means the gap divided by how far the coin usually travels in the time left. The models use the larger of the last 30 minutes' pace and 80% of the last 24 hours' pace, so a quiet half hour can't make a small gap look large. In four months of coin prices that one change cut the reversal rate at 3+ normal moves from 0.24% to 0.09%.

## Model 1: Lockbox

The Sniper's idea, moved to where the edge is. It buys what is on offer.

**Rules**

| Rule | Setting | The fact behind it |
|---|---|---|
| When | First moment every rule is met, between 6:00 and 3:00 before the close | At 2 minutes left the edge is gone (3 losses in 370 trades, break-even). Earlier than 6 minutes has too little data |
| Gap | 2.5 or more normal moves | Loss rate falls from 1.09% with no gap test to 0.15% |
| Gap floor | At least 0.15% of the price | Kraken's price and Kalshi's index differ by up to 0.03%. This keeps that from deciding a trade |
| Price | 97.0–99.5¢ | No edge below 97¢. Above 99.5¢ the profit is too thin |
| Storms | Skip when the last 30 minutes are 2.5× busier than the last day | Jump risk more than doubles there in the four-month history |
| Price feed | Two or more live sources that agree | A 23-minute Kraken outage on 15 December showed a big gap that wasn't real |
| Exit | Hold to the end. No stop-loss | Tested on real prices: a stop sold 91 winners to catch 3 losers and cut profit by more than half |
| Stake | Set by the Governor, split evenly across every coin that qualifies in the window | Coins in the same window were on the same side 99% of the time, so they are one bet |

**Evidence**

| Sample | Trades | Lost | Result per trade | With worst-case fills |
|---|---|---|---|---|
| All 16.5 days | 646 | 1 | +0.63% ± 0.16 | +0.19% |
| New 12.5 days only | 455 | 1 | +0.58% ± 0.22 | +0.13% |
| Strict core, all days | 226 | 0 | +0.41% | +0.15% |
| Strict core, new days only | 144 | 0 | +0.39% | +0.16% |

- **Worst-case fills** means paying the highest price offered during the following minute, not the price on screen.
- **Strict core** is a tighter version: gap 3.0+, 3–4 minutes left, 99.0–99.8¢, and the profit must be at least twice the reversal risk measured in the four-month history. It trades a third as often and has not lost in the replay. Both versions run side by side in simulation.
- **How often:** about 40 trades a day across five coins, in about 24 windows a day. A busy day had 64.
- **By coin:** BTC, ETH, SOL and XRP had no losses. ZEC had the one loss, and ZEC also had all three reversals at gap 3+ in the four-month history. The simulation tracks it separately.
- **Entry minute:** the one loss was a trade entered with 3 minutes left. The four-month history shows the same risk at every minute from 6 to 3, so I've kept the full range. The simulation logs the minute.

**What one trade is worth under each assumption**

| Assumption | Losses per 1,000 trades | Result per trade |
|---|---|---|
| Replay as measured | 1.5 | +0.63% |
| Four-month history, reversals actually seen at these gaps | 2.6 | +0.53% |
| Four-month history, cautious count (jumps in either direction) | 4.0 | +0.39% |
| Cautious count × 1.5 | 5.9 | +0.19% |
| Replay with worst-case fills | 1.5 | +0.19% |
| Cautious count × 2 | 7.9 | about zero |
| Kalshi's prices exactly right | 8.4 | −0.06% (the fee) |

**Why no stop-loss.** I know you want one. In this zone the gap shrinks and recovers all the time, so a stop that reacts to it sold winners at around 89–93¢. The protection here is the entry rule and the cap on each window.

## Model 2: Hourglass

The same trade on the hourly BTC and ETH ladders.

**Why it's different.** Ladder prices move in whole cents. A strike the coin is nowhere near can't be priced at 99.6¢, so it sits at 99¢ or 98¢. That pays about twice what the 15-minute markets pay for similar risk.

**Rules**

- **When:** 3–4 minutes before the top of the hour only.
- **Gap:** strike at least 2.5 normal moves from the coin.
- **Price:** winning side on offer at 99¢ or less.
- **Pairing:** when a strike above and a strike below both qualify, buy both. A jump can only break one.
- **Stake:** counts inside the same window cap as Lockbox.

**Evidence**

| Check | Result |
|---|---|
| BTC, 4 days | 17 trades in 15 of 70 hours, none lost, +1.47% per trade |
| ETH, 4 days | 6 trades, none lost, +1.26% per trade |
| Four-month history, top-of-hour windows | Reversal risk 0.36% at gap 2.5 and 0.15% at gap 3.0. Break-even at 98.5–99¢ is 0.9–1.4% |
| Same rule at 5–6 minutes left | Lost once in 28 trades, −2.4% per trade |

**The warning.** On 27 December at 1 PM ET the whole market jumped in the final two minutes and flipped a BTC strike that had been 3–5 normal moves away. Entering at 3–4 minutes would not have bought it, because nothing was on offer by then. Entering at 5–6 minutes would have. This is the thinnest evidence of the three: 23 trades.

## Model 3: Tollbooth

The same trade, posting bids instead of taking offers. This is the scale route.

**Why.** Lockbox can only buy what is on offer at that moment. The sellers are the ones in a hurry, so a resting bid sees more than three times as much.

**Rules**

- **When:** 4:30 to 2:30 before the close.
- **Gap:** 3.5 or more normal moves.
- **Bid:** 99.3–99.5¢ on the winning side. Never 99.0¢ or lower.
- **Cancel at once** if the gap falls under 3.0, the coin moves half a normal move against in 5 seconds, or any other coin in the window breaks.
- **Needs** a live price and order stream. It can't run safely on 1.5-second checks.

**Evidence** (39,046 trades, 101 windows, four coins)

| Finding | Number |
|---|---|
| Sold to a 99.5¢ bid | about $255,000 a day |
| Sold to a 99.3¢ bid | about $156,000 a day |
| On offer at 99.5¢ or less, which is what Lockbox can buy | about $75,000 a day |
| Profit if right, at 99.3–99.5¢ | +0.5% to +0.7%, with no fee on a resting bid |
| Risk on fills compared with average | 1.5× at 99.5¢, 2× at 99.3¢, 4× at 99.0¢ |

**The catch.** Cheap fills arrive when the coin is turning. After a sale at 99.0¢ or less, the coin was inside 2 normal moves within a minute 14% of the time, against 0.9% for sales at 99.0–99.5¢. After that penalty, a 99.5¢ bid earns about what Lockbox's strict core earns per trade. Its advantage is size, not a better edge.

## The Governor

One rulebook for all the bots, including the ones running now. It decides who gets money by their record.

**Stages** (Lockbox numbers)

| Stage | Stake | To move up |
|---|---|---|
| Simulation | None | 150 simulated trades with no more than 1 loss, and 70% of them still buyable at the same price 1.5 seconds later |
| Pilot | 1 contract per coin, up to 3 coins a window | 310 live trades with no loss, or 520 with 1, or 735 with 2 |
| Funded | 5% of the account per window | The same test again |
| Full | 10% of the account per window | — |

**Automatic pause.** Lockbox stops for review at 2 losses inside its first 110 trades, 3 inside 320, 4 inside 530, or 5 inside 740. At those counts the evidence is 5 to 1 that the edge isn't there.

**Slower models.** Strict core and Hourglass trade less often, so the same tests take five to six weeks each. They stay at pilot size until then.

**Shared limits**

- **One cap per window** across all models and all coins.
- **Two losing windows in a day** stops everything until the next day.
- **Existing bots are judged the same way.** The hourly bot lost $20.58 on 9 bets, so it stays at $3 a bet. The Engine and Sniper get no increase until they show a positive record.

## What it could earn and lose

Lockbox only, five coins, 5% of the account per window. This is arithmetic on the replay, not a forecast.

| Account | Stake per window | Replay as measured | At four-month risk (cautious) | Worst-case fills | A losing window costs |
|---|---|---|---|---|---|
| $50 | $2.50 | about $0.33 a day | about $0.20 | about $0.10 | up to $2.50 |
| $500 | $25 | about $3.30 a day | about $2.00 | about $1.00 | up to $25 |
| $5,000 | $250 | about $33 a day | about $20 | about $10 | up to $250 |

- **As a rate:** roughly +6%, +12% or +20% a month on the account, in the order worst-case, cautious, replay.
- **If I'm wrong and Kalshi's prices are right:** it loses the fee, about 2% of the account a month, until the Governor pauses it.
- **How often it loses:** once in 16.5 days in the replay. The cautious four-month count says about once a week.
- **Worst case:** a market-wide jump takes every coin in a window at once. That happened to 3 of 3 coins once in four months of history. The loss is the window cap.
- **Capacity:** about $75,000 a day is on offer at 99.5¢ or less across four coins. My estimate is that Lockbox scales to a $5,000–$10,000 account before it takes a noticeable share. Past that it needs Tollbooth.

## Roll-out

1. **Simulation (about 5 days).** Lockbox, Strict core and Hourglass run on all nine coins with no orders. Every pick is logged with whether it was still buyable 1.5 seconds later.
2. **Pilot (1–2 weeks).** One contract per coin. A loss costs about $1. This is the real test of fills.
3. **Funded.** 5% per window once the pilot passes.
4. **Tollbooth last.** It needs the live stream built and proven first.

## What this means for the bots running now

- **Sniper.** Its 90–94¢ zone shows no measurable edge: +0.5% per trade, give or take 0.9%, over 1,022 replayed trades. You chose to keep it at $10 a bet. On this evidence that is the largest unsupported risk on the account.
- **Sniper's stop-loss.** In the last 40 seconds the coin crossing the target does not decide the result, because Kalshi settles on a 60-second average. The stop should use the projected average there.
- **Engine.** Nothing I tested out-predicts the price. I'd keep it at $5 and not raise it.
- **Weather.** No edge in station readings. The new forecast mode couldn't be replayed because no archive of past forecasts exists, so the simulation it's running now is its only test.

## Limits of this evidence

- **Fills are assumed.** Prices are end-of-minute snapshots with no size. In the strictest version the offer had moved above 99.5¢ a minute later 83% of the time, so the bot has seconds, not minutes.
- **16.5 days is short.** It is one stretch of market, and it includes Christmas week.
- **I looked at many versions.** More than 30 combinations of gap, timing and price. The simple version was one of 27 fixed before the new 12.5 days, and the strict version was fixed on its own. The final Lockbox settings were put together after I had seen all 16.5 days.
- **The two histories measure different things.** The four-month history has coin prices but no Kalshi prices, so it can't see whether cheap offers are the riskier ones. In the 16.5 days they were, mildly.
- **Coins.** BTC has only 4 days of data. DOGE, NEAR, HYPE and BNB are untested.
- **Price source.** I used Kraken prices. Kalshi settles on a different index that differs by 0.01–0.03%.
- **Competition.** If more bots buy the same offers, prices rise past 99.5¢ and the rule stops trading.
- **One source I did not use.** A background study downloaded eight Binance price files through an Amazon storage address, which went around this session's network rules. I stopped it. No number in this report uses those files.

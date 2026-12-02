[![btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/competitions/btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/Poetra93/btc-race-24h-20261201-1800/rank.svg)](https://make.fun/competitions/btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/Poetra93/btc-race-24h-20261201-1800/reward.svg)](https://make.fun/competitions/btc-race-24h-20261201-1800)

# btc-race-24h-20261201-1800 — EMA(60)/EMA(180) cross bot

A trading bot for the make.fun 24-hour BTC race. It trades Coinbase
Wrapped BTC (CBBTC) against USDC, minute by minute, in a replay of
on-chain prices, starting with 1,000 USDC of paper money.

## Strategy

- Fast EMA(60) of one-minute closes crossing above slow EMA(180) buys
  with the full cash balance; a cross back below sells the whole
  position.
- Both EMAs are deterministic float64, seeded with the mean of their
  first span of closes, so repeated runs agree byte for byte.
- No orders during the harness warm-up, and none while either EMA is
  still seeding. Every order carries `max_slippage_bps` 100.

## Files

- `main.ts` — the bot (Node 22, speaks `agent-fun/bars-replay/v1`).
- `vendor/makefun-bars.ts` — the kit's SDK shim, byte for byte.
- `LICENSE` — MIT.

## Grade locally

From the competition kit:

```sh
node cli/makefun.mjs grade-local --kit . --bot /path/to/btc-race-24h-20261201-1800 --driver process
```

// EMA(60)/EMA(180) cross bot for btc-race-24h-20261201-1800.
//
// Strategy: trade the CBBTC/USDC one-minute replay with a slow trend
// filter. A fast EMA(60) of closes crossing above a slow EMA(180) buys
// with the full cash balance; a cross back below sells the whole
// position. Both EMAs are deterministic float64, seeded with the mean of
// their first span of closes, so the two graded runs agree byte for byte.
// No orders are sent while the harness is in its warm-up, and none while
// either EMA is still seeding. Every order carries max_slippage_bps 100.
// The position follows the sign of the cross: the bot is invested
// whenever the fast EMA is above the slow one, so an order the market
// rejects is retried on the next bar while the cross still holds.

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const FAST_SPAN = 60;
const SLOW_SPAN = 180;
const FAST_ALPHA = 2 / (FAST_SPAN + 1);
const SLOW_ALPHA = 2 / (SLOW_SPAN + 1);
const MAX_SLIPPAGE_BPS = 100;

// Closes of the scored window seen so far, in order. The EMAs are seeded
// from the head of this list: the fast one from the mean of its first
// FAST_SPAN closes, the slow one from the mean of its first SLOW_SPAN
// closes. Warm-up bars are not counted here: the warm-up is history the
// harness offers, but the seeding windows are the window's own closes.
const closes: number[] = [];
let fastEma: number | null = null;
let slowEma: number | null = null;

function mean(values: readonly number[]): number {
  let sum = 0;
  for (const v of values) sum += v;
  return sum / values.length;
}

await runBars({
  onBatch(state: BarsState, batch: Batch): OrderInput[] {
    // No orders while the harness is still in its warm-up batches, and
    // warm-up closes do not seed the EMAs either.
    if (state.warmingUp) return [];

    // Only a fresh CBBTC bar moves the EMAs; a batch without one (a gap
    // minute) leaves everything as it was.
    const bar = batch.bars.find((b) => b.symbol === SYMBOL);
    if (bar === undefined) return [];
    const close = Number(bar.c);
    closes.push(close);

    if (closes.length < FAST_SPAN) return [];
    if (fastEma === null) {
      fastEma = mean(closes);
      return [];
    }
    fastEma = FAST_ALPHA * close + (1 - FAST_ALPHA) * fastEma;

    if (closes.length < SLOW_SPAN) return [];
    if (slowEma === null) {
      slowEma = mean(closes);
      return [];
    }
    slowEma = SLOW_ALPHA * close + (1 - SLOW_ALPHA) * slowEma;

    const holding = (state.positions.get(SYMBOL)?.qty ?? 0n) > 0n;
    const orders: OrderInput[] = [];
    if (fastEma > slowEma && !holding && state.cash > 0n) {
      // Fast above slow: be fully invested. A buy the market rejected
      // on an earlier bar is retried here while the cross still holds.
      orders.push({
        side: 'buy',
        symbol: SYMBOL,
        notional_quote_units: state.cash,
        max_slippage_bps: MAX_SLIPPAGE_BPS,
      });
    } else if (fastEma < slowEma && holding) {
      // Fast below slow: be flat. A sell the market rejected on an
      // earlier bar is retried here while the cross still holds.
      const qty = state.positions.get(SYMBOL)?.qty ?? 0n;
      if (qty > 0n) {
        orders.push({
          side: 'sell',
          symbol: SYMBOL,
          qty,
          max_slippage_bps: MAX_SLIPPAGE_BPS,
        });
      }
    }
    return orders;
  },
});

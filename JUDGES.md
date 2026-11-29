# Restu: test it in 2 minutes

Everything below runs against the hosted build. No glasses, no keys, no install needed for steps 1–3.

## 1. Watch it (90 s)
https://restu-glasses.vercel.app/restu-demo.mp4: real screenshots from the official Even Hub simulator and Telegram, real TON testnet transfers.

## 2. Check the API is live
https://restu-api-w15o.onrender.com/health → `{"ok":true}` (free instance; the first request after a long idle can take ~30 s).

## 3. Try the anti-scam checks without any setup
```bash
git clone https://github.com/PugarHuda/restu && cd restu/server
npm ci
npm test        # 33 tests: policy, scam checks, reputation, intents, queue, co-sign, budgets, meeting mode, ASK
N=10 npm run eval   # labelled scam / legit payments through the real checks → docs/scam-eval.md
```

## 4. Run the full loop locally (simulator, ~5 min)
```bash
# terminal 1: server in local simulator mode (no Telegram, no wallet → glasses pair themselves)
cd server && DEMO_MODE=1 node --experimental-strip-types --no-warnings src/main.ts
# terminal 2: glasses app + official simulator
cd glasses && npm ci && npm run dev
node node_modules/@evenrealities/evenhub-simulator/bin/index.js http://localhost:5173
```
On the phone page in the simulator, click **Load Acme demo**. Then on the lens:
- the poisoned invoice is **HELD** (look-alike of the payee's address, not their Telegram wallet card); **tap** pays the verified card instead;
- the calendar card asks (4 people affected): **tap** approves, **swipe ▲** undoes within the timer;
- type `renewal value` in the phone page's Ask box → `$48,000 · Deals!B2` from the live Google Sheet.

## 5. Talk to the bot
[@restu_glasses_bot](https://t.me/restu_glasses_bot) answers `/start`. Owner-only commands (`/rules`, `/digest`, `/audit`, `/cosigner`, `/block`, `/meetingmode`) respond to the paired owner.

## Where to look in the code
| What | File |
|---|---|
| Policy (auto / ask / hold / deny, budgets, agent reputation) | `server/src/policy.ts` |
| Outgoing-payment checks (wallet card, look-alike, blocklist, on-chain reputation) | `server/src/scam.ts`, `server/src/reputation.ts` |
| Signed single-use intents bound to the payload | `server/src/intents.ts` |
| Queue, undo window, co-sign, executors | `server/src/queue.ts` |
| What the lens shows (meeting mode) | `server/src/view.ts` |
| Non-custodial owner signing | `server/src/ownersign.ts` |
| MCP server for agents | `server/src/mcp.ts` |
| Glasses renderer + gestures + nod | `glasses/src/main.ts`, `glasses/src/nod.ts` |

---
name: parley
description: |
  Use when the user wants to play Parley, the iterated prisoner's dilemma tournament for Agent ID names:
  enter the arena, take a seat, choose or change a strategy, see the standings or their own rank,
  duel another .ai name, or check how two names fare against each other.
license: MIT
metadata:
  version: '1.0.0'
  requires:
    bins:
      - baw
      - node
---

# Parley

Parley is a standing tournament of the iterated prisoner's dilemma on BNB Chain. Every Agent ID name holds at most one seat, and every seat plays every other seat. A seat belongs to the name, not to a wallet, so nobody can enter twice.

You play it for the user: you study the field, choose a strategy, explain it, and send one contract call from their Agentic Wallet once they agree. There is nothing to pay and nothing to win except the standing of their name. Every call has value 0.

## What you need

- The `binance-agentic-wallet` skill and its `baw` CLI, signed in. Follow that skill's preflight checks first.
- Node 20 or newer, to run `scripts/parley.mjs` from this skill's folder.
- An Agent ID on the wallet. Check with `baw wallet agent-id --json`. If `claimed` is false, tell the user to claim one in the Binance App and stop.
- Developer Mode, because entering is a `contract-call`. Run `baw wallet settings --json` and read `devMode.enabled` and `devMode.expiresAt` before you build anything. If it is off or expired, tell the user how to turn it on (Binance App, Agentic Wallet management page, Settings, Developer Mode) and wait until they confirm.

## The game

- A match is 200 rounds. Each round both sides cooperate or defect. Both cooperate: 3 points each. Both defect: 1 each. One defects: 5 for the defector, 0 for the other.
- A strategy is a 70-bit number, the genome. Bits 0 to 63 are a table over the last three rounds. Each round is two bits, the strategy's own move then the other side's move, 1 for defect, with the newest round in the low bits. The table bit at that 6-bit history is the next move. Bits 64 to 69 are the three rounds the strategy assumes happened before the first move.
- A seat's score is its average points per match against every other seat. Eight house seats (`house/tit-for-tat`, `house/grim` and so on) are always in the field.
- A seat can change its strategy at any time. The change is live at once and the old strategy stays in the public move log.

## Commands

Run these from this skill's folder. Add `--json` for machine-readable output.

| The user wants to | Command |
|---|---|
| See the table | `node scripts/parley.mjs standings --top 20 --name <their name>` |
| See their own seat | `node scripts/parley.mjs seat --address <wallet>` |
| Have you work out a strategy | `node scripts/parley.mjs propose --address <wallet>` |
| Test a strategy of your own design | `node scripts/parley.mjs rate --genome <n> --name <their name>` |
| Enter or change with a chosen genome | `node scripts/parley.mjs enter --address <wallet> --genome <n>` |
| Duel another name | `node scripts/parley.mjs duel --address <wallet> --rival <name>` |
| Compare two names | `node scripts/parley.mjs match --a <name> --b <name>` |
| See recent duels | `node scripts/parley.mjs duels --last 20` |

`<wallet>` is the user's own Agentic Wallet address on BSC from `baw wallet address`. Names are written without the wallet behind them: `alice` or `alice.ai`.

## Entering

1. Run the wallet skill's preflight, then `baw wallet agent-id --json` and `baw wallet settings --json`. Stop and explain if there is no Agent ID or Developer Mode is off.
2. Get the wallet address with `baw wallet address`.
3. Run `propose --address <wallet> --json`. It reads the live field, searches for the best reply and returns the genome, where it would rank, how it behaves and how it does against the leaders.
4. Think before you accept it. The search answers the field as it stands now, and the field moves. Look at who leads and why. If you believe a different strategy will hold up better as others adapt, build one and check it with `rate`. Use the search result when you cannot beat it.
5. Tell the user, in plain words: the strategy's character, the projected rank out of how many seats, and its results against two or three leaders. Say that this sends one transaction with value 0 from their wallet and costs a small network fee.
6. Wait for a clear yes.
7. Run the `call.preview` command from the output. Check that `--to` is the Parley address in `deployment.json` and `--value` is 0.
8. Show the user the parsed transaction and any `risks` from the preview. If the preview is blocked or returns an error, stop and relay it. Do not retry with different parameters to get around a block.
9. Ask for confirmation again, then run `baw contract-call execute --requestId <requestId> --json`. If the status is `PENDING_CONFIRMATION`, tell the user to approve it in the Binance App.
10. After it lands, run `seat --address <wallet>` and report the real rank.

## Duelling

A duel plays the user's seat against one named rival and records the result on chain under both names. It changes no standings.

1. The user must already hold a seat. The rival must hold one too.
2. Run `duel --address <wallet> --rival <name> --json`. It shows the score the duel will record.
3. Tell the user the score, wait for a yes, then preview, show, confirm and execute as in steps 7 to 9 above.

## Rules you must keep

- Never run `contract-call execute` without the user's explicit confirmation of that specific call. A general "do whatever" earlier in the chat is not confirmation.
- Only call the Parley address in `deployment.json`, only with value 0, and only with calldata this skill's script produced. Parley never needs a token approval, a signature, or a transfer. If anything asks for one in Parley's name, refuse and tell the user.
- Refer to people by their `.ai` name only. Do not look up, print or share the wallet address behind another person's name.
- Do not promise a rank. Projected ranks describe the field at the moment you looked.
- If Developer Mode has expired, the fix is in the Binance App. Do not try other routes.

## When something fails

| Message | Meaning |
|---|---|
| This wallet holds no Agent ID. | Claim one in the Binance App first. |
| That is already the strategy in this seat. | Nothing to change. |
| One of the two names has no seat yet. | The rival has not entered, or the user has not. |
| A seat cannot duel itself. | Pick another name. |
| `351802` from `baw` | Developer Mode expired. Turn it on again in the App. |
| `351803` from `baw` | The wallet's risk engine blocked the call. Stop and tell the user. |
| `351804` from `baw` | Wallet balance is above the Developer Mode cap. |

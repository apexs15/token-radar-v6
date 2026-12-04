# token-radar-v6

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/apexs15/token-radar-v6/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/apexs15/token-radar-v6/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Launch Radar v6 — a board of 197 pre-token protocols, ranked by implied launch value.

**Implied value = size value × launch odds.** The size value comes from a Huber size curve fitted on the snapshot's own 128 token-bearing protocols (log market cap on log TVL). The launch odds come from a regularised logistic model of whether a protocol records a token, on log TVL, log age and seven-day growth, clamped to [0.30, 0.95]. Every term earned its place in held-out tests; growth and age inside the size curve, a quadratic TVL term, category dummies and a chain count all failed leave-one-out or walk-forward validation, so the size curve is the TVL line alone.

Held-out evidence (measured during development on this snapshot): size curve 5-fold log-RMSE 2.092, Spearman 0.416; leave-one-out 2.103 / 0.410; walk-forward 2.076 / 0.387; launch odds leave-one-out Brier 0.235 against a base-rate 0.248. Forward in time the odds do not beat the base rate, so they are clamped and the size value carries the ranking.

Every row carries a nine-step farm plan costed over 12 weeks (gas, T-bill yield at 4%, break-even airdrop, break-even hourly rate) and a P10–P90 band plus a rank range from 200 bootstrap refits of the size curve.

Run it the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Node 22, standard library only, no network. `main.ts` reads the snapshot, writes `board.json`, the dashboard with its data, and `dossier.json`.

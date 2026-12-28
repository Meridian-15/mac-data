# How long do GitHub's Macs keep builds waiting, and what does it cost to rent one?

Two free data sets, counted anew every day. Everything is here as CSV and as JSON lines, and nothing needs a key.

| Data set | In this folder | At Hugging Face |
|---|---|---|
| How long GitHub Actions jobs wait for a macOS runner: by runner, by hour, by day | [`github-actions-macos-runner-wait-times`](github-actions-macos-runner-wait-times) | [with table view](https://huggingface.co/datasets/roomierdev/github-actions-macos-runner-wait-times) |
| What it costs to rent a Mac mini in the cloud: company by company, by the day, week and month | [`cloud-mac-mini-rental-prices`](cloud-mac-mini-rental-prices) | [with table view](https://huggingface.co/datasets/roomierdev/cloud-mac-mini-rental-prices) |

## How long does a GitHub Actions job wait for a macOS runner?

<!-- waits -->
**Usually seconds, sometimes much longer, and about one in 20 never gets a Mac.** From 09:00 UTC on 27 December 2026 to 08:30 UTC on 28 December 2026, we counted 2,322 builds in public repositories that asked GitHub for a Mac. 80% had one within two minutes, 15% waited longer, and 5% got none at all. The median wait was between 3 and 12 seconds, depending on the name in `runs-on`.

| `runs-on` | Chip | Builds | Mac within 2 minutes | Waited longer | Got none | Median wait |
|---|---|---|---|---|---|---|
| `macos-26` | Apple | 823 | 80% | 120 | 45 | 3 s |
| `macos-latest` | Apple | 486 | 79% | 67 | 34 | 3 s |
| `macos-15` | Apple | 399 | 79% | 61 | 22 | 4 s |
| `xcode-27` | Apple | 261 | 72% | 56 | 18 | 12 s |
| `macos-15-intel` | Intel | 209 | 92% | 17 | 0 | 5 s |
| `macos-26-intel` | Intel | 144 | 86% | 20 | 0 | 6 s |
<!-- /waits -->

A sample of builds in public repositories, not GitHub's own number. The same count, new every five minutes, with free ways out when your build is stuck: [Does GitHub have a Mac for you right now?](https://roomier.dev/mac/github-macos-runners?from=github)

## How much does it cost to rent a Mac mini in the cloud?

<!-- prices -->
**About US$119 a month for an M4 with 16 GB, and about US$140 for an M6 with 16 GB.** Those are the prices in the middle, from 30 and 28 companies. For a single day of an M6, expect US$9.35 to US$22. The table has 199 prices from 38 companies, each with the address of the page it's from.

| Mac mini | For a | Companies | Lowest | Middle | Highest |
|---|---|---|---|---|---|
| M6, 16 GB | month | 28 | US$79.51 | US$139.99 | US$240 |
| M6, 16 GB | week | 10 | US$37.41 | US$60.30 | US$89 |
| M6, 16 GB | day | 10 | US$9.35 | US$15 | US$22 |
| M4, 16 GB | month | 30 | US$85 | US$119 | US$165 |
| M4, 16 GB | week | 8 | US$35.93 | US$49.50 | US$89 |
| M4, 16 GB | day | 9 | US$5.65 | US$14.99 | US$16 |
<!-- /prices -->

In US dollars. Each company counts once, with its lowest price for that Mac. Every price in the table has the address of the page it's from.

## Load it

```python
import pandas as pd
waits = pd.read_csv("https://raw.githubusercontent.com/Meridian-15/mac-data/main/github-actions-macos-runner-wait-times/by_day.csv")
prices = pd.read_csv("https://raw.githubusercontent.com/Meridian-15/mac-data/main/cloud-mac-mini-rental-prices/prices.csv")
```

What each column says, how we counted and what the numbers can't tell stands on the two pages at Hugging Face.

## How it stays true

- Twice a day, a [run at GitHub](.github/workflows/update.yml) reads our public pages, adds the hours and days that are over, and writes the prices anew.
- Before anything goes up, every number is held against the page it's from by a second way ([`src/check.js`](src/check.js)). If one is off, or a page doesn't answer, that set stays as it was and the run turns red.
- No key is stored anywhere. The run shows Hugging Face who it is and gets [a pass for an hour](https://huggingface.co/docs/hub/trusted-publishers), good for one set.
- GitHub sometimes skips a run, so an hour can be missing in `by_hour`. The days are complete.

To try it yourself, with Node.js 24 and nothing to install: `npm test`, then `npm run look`.

## Who made this

We're Roomier, and we rent out Macs. By Meridian 15, Calgary. We stand in the price table as one row like the others. We're not affiliated with GitHub, Apple, Hugging Face or any other company in the table. Found a mistake? Open an issue, or write to hello@roomier.dev.

The numbers are free to use under [CC BY 4.0](LICENSE): name "Roomier" and link to this page. The program is under the [MIT license](src/LICENSE).

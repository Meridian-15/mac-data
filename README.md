# GitHub Actions macOS runner queue times and cloud Mac mini rental prices

Two free open datasets, updated twice a day as CSV and JSONL, with no API key required. Track how often GitHub Actions macOS runner jobs get stuck queued across Apple silicon and Intel labels, and compare cloud Mac mini M4 and M6 rental prices across providers.

| Dataset | In this repository | Hugging Face |
|---|---|---|
| GitHub Actions macOS runner queue wait times: by runner label, by hour, and by day | [`github-actions-macos-runner-wait-times`](github-actions-macos-runner-wait-times) | [table view](https://huggingface.co/datasets/roomierdev/github-actions-macos-runner-wait-times) |
| Cloud Mac mini rental prices: provider by provider, by the day, week, and month | [`cloud-mac-mini-rental-prices`](cloud-mac-mini-rental-prices) | [table view](https://huggingface.co/datasets/roomierdev/cloud-mac-mini-rental-prices) |

## GitHub Actions macOS runner queue times (stuck queued jobs)

<!-- waits -->
**Usually seconds, sometimes much longer, and about one in 11 never gets a Mac.** From 10:00 UTC on 28 December 2026 to 09:55 UTC on 29 December 2026, we counted 3,785 builds in public repositories that asked GitHub for a Mac. 76% had one within two minutes, 15% waited longer, and 9% got none at all. The median wait was between 3 and 11 seconds, depending on the name in `runs-on`.

| `runs-on` | Chip | Builds | Mac within 2 minutes | Waited longer | Got none | Median wait |
|---|---|---|---|---|---|---|
| `macos-26` | Apple | 1155 | 79% | 149 | 98 | 3 s |
| `macos-latest` | Apple | 936 | 76% | 129 | 96 | 3 s |
| `macos-15` | Apple | 846 | 73% | 114 | 112 | 4 s |
| `xcode-27` | Apple | 368 | 68% | 77 | 42 | 11 s |
| `macos-15-intel` | Intel | 249 | 80% | 41 | 9 | 5 s |
| `macos-26-intel` | Intel | 231 | 81% | 45 | 0 | 7 s |
<!-- /waits -->

A sample of builds in public repositories, not GitHub's own number. The same count, new every five minutes, with free ways out when your build is stuck: [Does GitHub have a Mac for you right now?](https://roomier.dev/mac/github-macos-runners?from=github)

## How much does it cost to rent a Mac mini in the cloud?

<!-- prices -->
**About US$119 a month for an M4 with 16 GB, and about US$140 for an M6 with 16 GB.** Those are the prices in the middle, from 30 and 28 companies. For a single day of an M6, expect US$9.35 to US$22. The table has 199 prices from 38 companies, each with the address of the page it's from.

| Mac mini | For a | Companies | Lowest | Middle | Highest |
|---|---|---|---|---|---|
| M6, 16 GB | month | 28 | US$79.51 | US$139.99 | US$240 |
| M6, 16 GB | week | 10 | US$37.41 | US$60.30 | US$99 |
| M6, 16 GB | day | 10 | US$9.35 | US$15 | US$22 |
| M4, 16 GB | month | 30 | US$85 | US$119 | US$165 |
| M4, 16 GB | week | 8 | US$35.93 | US$49.50 | US$89 |
| M4, 16 GB | day | 9 | US$5.65 | US$14.99 | US$16 |
<!-- /prices -->

In US dollars. Each company counts once, with its lowest price for that Mac. Every price in the table has the address of the page it's from.

## Load it

In Python:

```python
import pandas as pd
waits = pd.read_csv("https://raw.githubusercontent.com/Meridian-15/mac-data/main/github-actions-macos-runner-wait-times/by_day.csv")
prices = pd.read_csv("https://raw.githubusercontent.com/Meridian-15/mac-data/main/cloud-mac-mini-rental-prices/prices.csv")
```

Or from the shell:

```sh
curl -s https://raw.githubusercontent.com/Meridian-15/mac-data/main/github-actions-macos-runner-wait-times/by_runner.csv
curl -s https://roomier.dev/mac/github-macos-runners.json   # live 5-minute queue snapshot
```

What each column says, how we counted and what the numbers can't tell stands on the two pages at Hugging Face.

## How it stays true

- Twice a day, a [run at GitHub](.github/workflows/update.yml) reads our public pages, adds the hours and days that are over, and writes the prices anew.
- Before anything goes up, every number is held against the page it's from by a second way ([`src/check.js`](src/check.js)). If one is off, or a page doesn't answer, that set stays as it was and the run turns red.
- No key is stored anywhere. The run shows Hugging Face who it is and gets [a pass for an hour](https://huggingface.co/docs/hub/trusted-publishers), good for one set.
- GitHub sometimes skips a run, so an hour can be missing in `by_hour`. The days are complete.

To try it yourself, with Node.js 24 and nothing to install: `npm test`, then `npm run look`.

## Who made this

Made by [Roomier](https://roomier.dev/mac/order?for=day&from=github) (Meridian 15 Ltd., Calgary, Canada). We rent whole Mac mini M6 machines and appear in the price table as one row alongside every other provider. Not affiliated with GitHub, Apple, Hugging Face, or any other provider listed. Found a mistake? Open an issue or write to hello@roomier.dev.

The numbers are free to use under [CC BY 4.0](LICENSE): name "Roomier" and link to this page. The program is under the [MIT license](src/LICENSE).

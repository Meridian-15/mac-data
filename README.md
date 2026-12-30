# GitHub Actions macOS runner queue times, cloud Mac mini rental prices, and cloud Mac hosts compared

Three free open datasets as CSV and JSONL, with no API key required. Track how often GitHub Actions macOS runner jobs get stuck queued across Apple silicon and Intel labels, compare cloud Mac mini M4 and M6 rental prices across providers, and check 44 cloud Mac hosts on refunds, ID checks, preinstalled Xcode, browser desktops, non-renewing days, and admin rights.

| Dataset | In this repository | Hugging Face |
|---|---|---|
| GitHub Actions macOS runner queue wait times: by runner label, by hour, and by day | [`github-actions-macos-runner-wait-times`](github-actions-macos-runner-wait-times) | [table view](https://huggingface.co/datasets/roomierdev/github-actions-macos-runner-wait-times) |
| Cloud Mac mini rental prices: provider by provider, by the day, week, and month | [`cloud-mac-mini-rental-prices`](cloud-mac-mini-rental-prices) | [table view](https://huggingface.co/datasets/roomierdev/cloud-mac-mini-rental-prices) |
| Cloud Mac hosts compared: 44 hosts on refunds, ID checks, Xcode, browser desktops, and admin rights | [`cloud-mac-hosts`](cloud-mac-hosts) | |

## GitHub Actions macOS runner queue times (stuck queued jobs)

<!-- waits -->
**Usually seconds, sometimes much longer, and about one in 12 never gets a Mac.** From 00:00 UTC on 29 December 2026 to 23:15 UTC on 29 December 2026, we counted 3,614 builds in public repositories that asked GitHub for a Mac. 75% had one within two minutes, 16% waited longer, and 8% got none at all. The median wait was between 3 and 11 seconds, depending on the name in `runs-on`.

| `runs-on` | Chip | Builds | Mac within 2 minutes | Waited longer | Got none | Median wait |
|---|---|---|---|---|---|---|
| `macos-26` | Apple | 1156 | 78% | 163 | 92 | 3 s |
| `macos-latest` | Apple | 854 | 77% | 123 | 73 | 3 s |
| `macos-15` | Apple | 722 | 72% | 114 | 86 | 4 s |
| `xcode-27` | Apple | 391 | 61% | 106 | 48 | 11 s |
| `macos-15-intel` | Intel | 261 | 85% | 38 | 2 | 5 s |
| `macos-26-intel` | Intel | 230 | 80% | 47 | 0 | 6 s |
<!-- /waits -->

A sample of builds in public repositories, not GitHub's own number. The same count, new every five minutes, with free ways out when your build is stuck: [Does GitHub have a Mac for you right now?](https://roomier.dev/mac/github-macos-runners?from=github)

## How much does it cost to rent a Mac mini in the cloud?

<!-- prices -->
**About US$119 a month for an M4 with 16 GB, and about US$140 for an M6 with 16 GB.** Those are the prices in the middle, from 31 and 28 companies. For a single day of an M6, expect US$9.35 to US$22. The table has 200 prices from 39 companies, each with the address of the page it's from.

| Mac mini | For a | Companies | Lowest | Middle | Highest |
|---|---|---|---|---|---|
| M6, 16 GB | month | 28 | US$79.51 | US$139.99 | US$240 |
| M6, 16 GB | week | 11 | US$37.41 | US$61.60 | US$89 |
| M6, 16 GB | day | 11 | US$9.35 | US$15 | US$22 |
| M4, 16 GB | month | 31 | US$85 | US$119 | US$165 |
| M4, 16 GB | week | 9 | US$35.93 | US$49.99 | US$89 |
| M4, 16 GB | day | 10 | US$5.64 | US$15 | US$19 |
<!-- /prices -->

In US dollars. Each company counts once, with its lowest price for that Mac. Every price in the table has the address of the page it's from.

## Cloud Mac hosts compared: refunds, ID checks, Xcode, admin rights

44 cloud Mac hosts (43 other providers plus Roomier), verified directly on each company's public pages on December 30, 2026: [`cloud-mac-hosts/hosts.csv`](cloud-mac-hosts/hosts.csv) and [`cloud-mac-hosts/hosts.jsonl`](cloud-mac-hosts/hosts.jsonl). Every boolean column uses only `yes`, `no`, or `not stated`, paired with a verbatim quote, its exact source URL, and the check date. Roomier is one row in the list and is held to the same criteria: standard user by default (`admin_by_default` is `no`), no public IP, Calgary only, and 16 GB M6 only.

| Column | What it explains |
|---|---|
| `host`, `host_url` | Provider name and main pricing or product page |
| `kind` | `dedicated` (whole physical Mac), `per_minute` (metered cloud Mac sessions), or `dedicated_and_shared` |
| `monthly_plan`, `pay_by_minute_or_hour` | `yes` or `no` for self-serve monthly plans and per-minute/hourly billing |
| `refunds_unused_month_days` | `yes`, `no`, or `not stated`: whether leaving a monthly plan early refunds the difference to every customer, to a card or the way you paid (on Roomier you pay only for the days you had it, capped at US$139/mo) |
| `refund_policy` | Exact rule: `prorated_daily_to_card`, `prorated_daily`, `no_refund`, `window_24h`, `window_3d`, `window_7d`, `window_14d`, `eu_consumer_14d_only`, `credit_only`, `case_by_case`, `pay_as_you_go`, or `not stated` |
| `id_check_upfront`, `id_check_policy` | Whether an upfront identity check is stated before your first Mac (`yes`, `no`, `not stated`) and the policy (`required_upfront`, `phone_pin_required`, `conditional`, `none`, `not stated`) |
| `rents_m6` | `yes`, `no`, or `not stated`: whether an M6 Mac mini is listed |
| `xcode_preinstalled`, `ios_simulator_preinstalled` | `yes`, `no`, or `not stated`: whether Xcode and the iOS Simulator are ready from minute 1 |
| `browser_desktop` | `yes`, `no`, or `not stated`: full macOS desktop in a browser with no client install |
| `one_command_folder_build_sim` | `yes`, `no`, or `not stated`: one command from Windows or Linux that uploads a folder, builds it, and opens the iPhone simulator |
| `day_ends_itself` | `yes`, `no`, or `not stated`: whether a day or week option can end automatically without renewing |
| `admin_by_default` | `yes`, `no`, or `not stated`: administrator (`sudo`) rights on a whole physical Mac by default |
| `quote`, `quote_url`, `checked_on` | Short verbatim excerpt from the host's own page, the exact URL, and the check date (`YYYY-MM-DD`) |
| `notes` | Plain-language caveats and plan limits |

Readable comparison page: [Cloud Mac hosts compared](https://roomier.dev/mac/cloud-mac-hosts-compared?from=github). Full dataset notes: [`cloud-mac-hosts/README.md`](cloud-mac-hosts/README.md).

## Load it

In Python:

```python
import pandas as pd
waits = pd.read_csv("https://raw.githubusercontent.com/Meridian-15/mac-data/main/github-actions-macos-runner-wait-times/by_day.csv")
prices = pd.read_csv("https://raw.githubusercontent.com/Meridian-15/mac-data/main/cloud-mac-mini-rental-prices/prices.csv")
hosts = pd.read_csv("https://raw.githubusercontent.com/Meridian-15/mac-data/main/cloud-mac-hosts/hosts.csv")
```

Or from the shell:

```sh
curl -s https://raw.githubusercontent.com/Meridian-15/mac-data/main/github-actions-macos-runner-wait-times/by_runner.csv
curl -s https://raw.githubusercontent.com/Meridian-15/mac-data/main/cloud-mac-hosts/hosts.jsonl
curl -s https://roomier.dev/mac/github-macos-runners.json   # live 5-minute queue snapshot
```

What each column says for queue times and rental prices stands on the two pages at Hugging Face.

## How it stays true

- Twice a day, a [run at GitHub](.github/workflows/update.yml) reads our public pages, adds the hours and days that are over, and writes the prices anew.
- Before anything goes up, every number is held against the page it's from by a second way ([`src/check.js`](src/check.js)). If one is off, or a page doesn't answer, that set stays as it was and the run turns red.
- No key is stored anywhere. The run shows Hugging Face who it is and gets [a pass for an hour](https://huggingface.co/docs/hub/trusted-publishers), good for one set.
- GitHub sometimes skips a run, so an hour can be missing in `by_hour`. The days are complete.
- `cloud-mac-hosts/hosts.csv` and `hosts.jsonl` are checked by hand against each host's public terms and pricing pages and tested by [`test/hosts.test.js`](test/hosts.test.js).

To try it yourself, with Node.js 24 and nothing to install: `npm test`, then `npm run look`.

## Who made this

Made by [Roomier](https://roomier.dev/mac/order?for=day&from=github) (Meridian 15 Ltd., Calgary, Canada). We rent whole Mac mini M6 machines and keep this list; Roomier appears as one row alongside every other provider in both the price table and the host comparison. Not affiliated with GitHub, Apple, Hugging Face, or any other provider listed. Found a mistake or want to correct a row? [Open an issue](https://github.com/Meridian-15/mac-data/issues) or write to hello@roomier.dev.

The numbers are free to use under [CC BY 4.0](LICENSE): name "Roomier" and link to this page. The program is under the [MIT license](src/LICENSE).

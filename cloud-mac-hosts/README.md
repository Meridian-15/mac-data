# Cloud Mac hosts compared: refunds, ID checks, Xcode, admin rights

Public comparison of 46 cloud Mac hosts (45 other providers plus Roomier), checked directly on each company's own public pages on December 30, 2026.

- CSV: [`hosts.csv`](hosts.csv)
- JSON Lines: [`hosts.jsonl`](hosts.jsonl)
- Readable comparison page: [Cloud Mac hosts compared](https://roomier.dev/mac/cloud-mac-hosts-compared?from=github)

## Load it

```python
import pandas as pd
hosts = pd.read_csv("https://raw.githubusercontent.com/Meridian-15/mac-data/main/cloud-mac-hosts/hosts.csv")
```

```sh
curl -s https://raw.githubusercontent.com/Meridian-15/mac-data/main/cloud-mac-hosts/hosts.jsonl
```

## Summary (46 hosts, checked December 30, 2026)

- **Leave a monthly plan early and pay only for the days you had it:** 3 of 46. Roomier refunds your card (US$15 a day, capped at US$59 a week and US$139 a month, so from day 16 nothing comes back). MacYun charges 1/30 of the month for each day and refunds the way you paid (Alipay, USDT or account balance, no cards). iHomeMac charges 1/30 for each day plus US$15. Eight hosts offer a short first-order money-back window (24 hours to 14 days), five note 14-day EU consumer statutory withdrawal only, one gives non-withdrawable account credit only (Virtualized), three review requests case by case, four bill pay-as-you-go without a monthly plan, and four do not state a refund rule on public pages.
- **ID check stated up front before your first Mac:** 2 of 46 (Scaleway for M4 and M2-L; RunMac). One requires a PIN by phone or SMS (Amazon EC2 Mac). Eight more reserve conditional ID or KYC checks if an order is flagged. Two explicitly state no ID check (IPHOST, Roomier); 33 do not mention one.
- **Xcode preinstalled from minute 1:** 12 of 46 (8 of those explicitly state the iOS Simulator is preinstalled too: MacBox, MacBuildCloud, macOS Cloud, MacRun, Macswarm, My Remote Mac, NoMac, Roomier). Twelve state you install Xcode yourself or get it on request; 22 do not state clearly.
- **Full macOS desktop in a browser (no client install):** 16 of 46 (including web-based KVM consoles and MacinCloud's Web Portal).
- **Non-renewing single-day or week option:** 14 of 46 (10 by default, 4 opt-in at checkout or via a 24-hour auto-delete toggle).
- **Administrator (`sudo`) rights on the whole physical Mac by default:** 37 of 46. Roomier is marked `no` here: it gives a standard user by default (administrator rights are available on request when ordering, same price, with less memory).

## Columns

One row per host, sorted alphabetically. Every boolean column uses only `yes`, `no`, or `not stated`. Anything not confirmed directly on a company's live public pages on December 30, 2026 is recorded as `not stated`.

| Column | Values | What it means |
| --- | --- | --- |
| `host` | text | Provider name |
| `host_url` | `https://...` | Main pricing or product page |
| `kind` | `dedicated`, `per_minute`, `dedicated_and_shared` | Whether the host rents whole physical Macs, per-minute cloud Mac sessions, or both dedicated and shared plans |
| `monthly_plan` | `yes`, `no` | Whether a self-serve monthly plan is listed |
| `pay_by_minute_or_hour` | `yes`, `no` | Whether per-minute, per-second, or hourly pay-as-you-go billing is listed |
| `refunds_unused_month_days` | `yes`, `no`, `not stated` | Whether leaving a monthly rental early refunds the difference to every customer, to a card or the way you paid (`no` includes hosts with no monthly plan or short trial windows only; on Roomier you pay only for the days you had it, capped at US$139/mo, so from day 16 nothing comes back; see `refund_policy`) |
| `refund_policy` | `prorated_daily_to_card`, `prorated_daily` (the way you paid, or the page does not say how), `no_refund`, `window_24h`, `window_3d`, `window_7d`, `window_14d`, `eu_consumer_14d_only`, `credit_only`, `case_by_case`, `pay_as_you_go`, `not stated` | Machine-readable summary of the stated refund or early-exit rule |
| `id_check_upfront` | `yes`, `no`, `not stated` | Whether public pages state an upfront identity check before ordering your first Mac (`no` only where pages explicitly state no ID check; conditional checks are `not stated` here and marked in `id_check_policy`) |
| `id_check_policy` | `required_upfront`, `phone_pin_required`, `conditional`, `none`, `not stated` | Machine-readable summary of stated identity or verification requirements |
| `rents_m6` | `yes`, `no`, `not stated` | Whether an Apple M6 Mac mini is listed (including waitlists, pre-orders, or preview tiers) |
| `xcode_preinstalled` | `yes`, `no`, `not stated` | Whether Xcode is preinstalled before you log in (`no` only where pages clearly state fresh macOS only, self-install, or post-start install on request) |
| `ios_simulator_preinstalled` | `yes`, `no`, `not stated` | Whether the iOS Simulator is explicitly stated as preinstalled from minute 1 |
| `browser_desktop` | `yes`, `no`, `not stated` | Whether a full macOS desktop opens in a web browser with no client software to install |
| `one_command_folder_build_sim` | `yes`, `no`, `not stated` | Whether one command from Windows or Linux uploads a local project folder, builds it, and opens the iPhone simulator |
| `day_ends_itself` | `yes`, `no`, `not stated` | Whether a single-day or week rental ends without renewing by default, via a checkout option, or via a dedicated 24-hour auto-delete setting (opt-ins noted in `notes`) |
| `admin_by_default` | `yes`, `no`, `not stated` | Whether you get administrator (`sudo`) rights on a whole physical Mac by default |
| `quote` | text | Short verbatim excerpt from `quote_url` proving the key refund, billing, or ID-check rule |
| `quote_url` | `https://...` | Exact public page where `quote` was verified |
| `checked_on` | `YYYY-MM-DD` | Date the host's public pages were verified |
| `notes` | text | Plain-language caveats, limits, and plan details (including Roomier's own limits) |

## Disclosure and corrections

Roomier (Meridian 15 Ltd., Calgary, Canada) maintains this dataset and is one of the 46 hosts in the table. Our own row is judged by the same rules as every other host: standard user by default (`admin_by_default` is `no`), no public IP or open port 22, Calgary only, and 16 GB M6 only.

Found an error, an outdated policy, or a host we missed? [Open an issue](https://github.com/Meridian-15/mac-data/issues) or email hello@roomier.dev with the link to the page that shows the change.

Free to use under [CC BY 4.0](../LICENSE): name "Roomier" and link to this repository.

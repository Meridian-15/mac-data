import { clock, count, day, pct, table, weekday, whole } from './words.js'

/** How long GitHub's Macs keep builds waiting: the three tables and the card, from our own count and from what the set already holds. */
export const LIVE_SINCE = '2026-12-26', PROJECTS_BEFORE = 86
const HOUR = 3_600_000
const utc = at => new Date(at).toISOString().slice(0, 19) + 'Z'
const counts = x => { const [a, b, c] = [x.within_2_minutes, x.later, x.none], n = a + b + c; return { builds: n, mac_within_2_minutes: a, mac_later: b, no_mac: c, pct_within_2_minutes: pct(a, n), pct_no_mac: pct(c, n) } }
/** What is new stands in the place of what was there under the same key, because an hour or a day still gets late builds. What the page has forgotten stays. */
const merge = (had, now, key) => [...new Map([...had, ...now].map(r => [key(r), r])).values()].sort((a, b) => key(a) < key(b) ? -1 : 1)

/** `had`: the rows of the set as it is online. The names in runs-on are written down once a day, by the first run of that day that goes well. */
export function rowsOf(r, had) {
  const at = Date.parse(r.counted_at), start = Math.floor(at / HOUR) * HOUR - 23 * HOUR, today = r.counted_at.slice(0, 10), over = (from, long) => at - Date.parse(from) >= long + HOUR
  const names = r.by_name_last_24_hours.map(x => ({ counted_at: utc(at), window_start_utc: utc(start), runs_on: x.runs_on, chip: x.runs_on.endsWith('-intel') ? 'Intel' : 'Apple', ...counts(x), median_wait_seconds: x.half_waited_seconds }))
  const hours = r.apple_chip_by_hour.filter(x => over(x.from, HOUR) && x.within_2_minutes + x.later + x.none).map(x => ({ hour_start_utc: utc(x.from), chip: 'Apple', ...counts(x) }))
  const days = r.apple_chip_by_day.filter(x => over(x.from, 24 * HOUR) && x.within_2_minutes + x.later + x.none).map(x => { const d = x.from.slice(0, 10), live = d >= LIVE_SINCE; return { day_utc: d, chip: 'Apple', ...counts(x), counted: live ? 'live' : 'looked up afterwards', projects: live ? had.by_day.find(y => y.day_utc === d)?.projects ?? r.projects_looked_at : PROJECTS_BEFORE } })
  return { by_runner: had.by_runner.some(x => x.counted_at.slice(0, 10) === today) ? had.by_runner : [...had.by_runner, ...names], by_hour: merge(had.by_hour, hours, x => x.hour_start_utc), by_day: merge(had.by_day, days, x => x.day_utc) }
}

const sum = rows => ['builds', 'mac_within_2_minutes', 'mac_later', 'no_mac'].map(k => rows.reduce((n, x) => n + x[k], 0))
export function card(repo, rows, r) {
  const newest = rows.by_runner.at(-1).counted_at, names = rows.by_runner.filter(x => x.counted_at === newest), [n, a, b, c] = sum(names), { window_start_utc: from } = names[0]
  const waits = names.map(x => x.median_wait_seconds), [fast, slow] = [Math.min(...waits), Math.max(...waits)]
  const ranked = [...names].sort((x, y) => y.pct_within_2_minutes - x.pct_within_2_minutes), best = ranked[0], last = ranked.at(-1)
  const [ni, ai, , ci] = sum(names.filter(x => x.chip === 'Intel')), [na, aa, , ca] = sum(names.filter(x => x.chip === 'Apple'))
  const easier = !ni || !na ? '' : ci / ni <= ca / na && ai / ni > aa / na ? 'On that day, yes. ' : ci / ni >= ca / na && ai / ni < aa / na ? 'On that day, no. ' : 'On that day, only partly. '
  // The hours of up to seven days, laid over each other by the time of day.
  const end = Date.parse(rows.by_hour.at(-1).hour_start_utc), week = rows.by_hour.filter(h => end - Date.parse(h.hour_start_utc) < 7 * 24 * HOUR), clocks = new Map()
  for (const h of week) { const k = h.hour_start_utc.slice(11, 16), s = clocks.get(k) ?? { k, n: 0, a: 0 }; s.n += h.builds; s.a += h.mac_within_2_minutes; clocks.set(k, s) }
  const times = [...clocks.values()].filter(s => s.n >= 30).sort((x, y) => x.a / x.n - y.a / y.n || (x.k < y.k ? -1 : 1)), hour = s => `${s.k} (${whole(s.a, s.n)} of ${count(s.n)})`, long = week.length / 24
  const span = long <= 1.5 ? `That's about one day, mostly a ${weekday(week[week.length >> 1].hour_start_utc)}, so don't plan a year by it.` : `That's from the last ${Math.round(long)} days we counted.`
  const between = (x, y) => sum(rows.by_day.filter(d => d.day_utc >= x && d.day_utc <= y)), early = between('2026-12-01', '2026-12-20'), late = between('2026-12-21', '2026-12-25')
  const live = rows.by_day.filter(d => d.counted === 'live').slice(-7), lv = sum(live), same = live[0].day_utc.slice(0, 7) === live.at(-1).day_utc.slice(0, 7), first = same ? Number(live[0].day_utc.slice(8)) : day(live[0].day_utc), lately = live.length === 1 ? `On ${day(live[0].day_utc)}` : live.length === 2 ? `On ${first} and ${day(live[1].day_utc)}` : `From ${first} to ${day(live.at(-1).day_utc)}`
  const list = rows.by_runner.map(x => x.counted_at), hours = rows.by_hour, days = rows.by_day, short = t => t.replace('T', ' ').slice(0, 16)
  return `---
pretty_name: "GitHub Actions macOS Runner Wait Times: how long builds queue for a Mac, by runner, hour and day"
license: cc-by-4.0
language:
- en
size_categories:
- ${list.length + hours.length + days.length < 1000 ? 'n<1K' : '1K<n<10K'}
tags:
- github-actions
- macos-runner
- macos
- queue-time
- wait-time
- ci-cd
- continuous-integration
- xcode
- ios
- apple-silicon
- macos-latest
- macos-26
- macos-15
- xcode-27
- devops
- time-series
- tabular
configs:
- config_name: by_runner
  data_files: data/by_runner.csv
  default: true
- config_name: by_hour
  data_files: data/by_hour.csv
- config_name: by_day
  data_files: data/by_day.csv
---

# How long does a GitHub Actions job wait for a macOS runner?

**${slow < 60 ? 'Usually seconds, sometimes much longer' : 'Right now often more than a minute'}, and ${c ? `about one in ${Math.round(n / c)} never gets a Mac` : 'none of the builds we counted went without a Mac'}.** From ${short(from).slice(11)} UTC on ${day(from)} to ${clock(newest)}, we counted ${count(n)} builds in public repositories that asked GitHub for a Mac. ${whole(a, n)} had one within two minutes, ${whole(b, n)} waited longer, and ${c ? whole(c, n) : 'none'} got none at all. The median wait was between ${fast} and ${slow} seconds, depending on the name in \`runs-on\`.

| \`runs-on\` | Chip | Builds | Mac within 2 minutes | Waited longer | Got none | Median wait |
|---|---|---|---|---|---|---|
${names.map(x => `| \`${x.runs_on}\` | ${x.chip} | ${x.builds} | ${Math.round(x.pct_within_2_minutes)}% | ${x.mac_later} | ${x.no_mac} | ${x.median_wait_seconds} s |`).join('\n')}

This is a sample, not GitHub's own number.

## Questions it answers

1. **Which macOS runner has the shortest queue?** \`${best.runs_on}\`: ${Math.round(best.pct_within_2_minutes)}% of its builds had a Mac within two minutes. Last was \`${last.runs_on}\` with ${Math.round(last.pct_within_2_minutes)}%.
2. **Are GitHub's Intel Macs easier to get than Apple silicon?** ${easier}${ci || 'None'} of ${count(ni)} Intel builds went without a Mac. With Apple silicon it was ${count(ca)} of ${count(na)}.
3. **At what time of day is the queue worst?** The three hardest hours, UTC, with the share that had a Mac within two minutes: ${times.slice(0, 3).map(hour).join(', ')}. The three easiest: ${times.slice(-3).reverse().map(hour).join(', ')}. ${span}
4. **Did macOS runners get slower in December 2026?** Yes. From 1 to 20 December, ${whole(early[1], early[0])} of ${count(early[0])} builds had a Mac within two minutes and ${whole(early[3], early[0])} got none. From 21 to 25 December it was ${whole(late[1], late[0])} and ${whole(late[3], late[0])} of ${count(late[0])}. ${lately}, counted live and on many more projects, it was ${whole(lv[1], lv[0])} and ${whole(lv[3], lv[0])} of ${count(lv[0])}.
5. **How often does a job fail with "The job was not acquired by Runner of type hosted even after multiple attempts"?** That's the column \`no_mac\`: ${count(c)} of ${count(n)} builds in the table above.

## Load it

\`\`\`python
from datasets import load_dataset
waits = load_dataset("${repo}", "by_runner", split="train")
\`\`\`

The other two tables are \`by_hour\` and \`by_day\`. Each one is there as CSV and as JSON lines, in \`data/\`.

## The three tables

| Table | One row is | Covers |
|---|---|---|
| \`by_runner\` | one name in \`runs-on\`, over the 24 clock hours up to \`counted_at\` | ${new Set(list).size === 1 ? `one count, at ${clock(newest)}` : `${new Set(list).size} counts, ${day(list[0])} to ${day(newest)}`} |
| \`by_hour\` | one full hour, Apple silicon only | ${count(hours.length)} hours, ${short(hours[0].hour_start_utc)} to ${short(hours.at(-1).hour_start_utc)} UTC |
| \`by_day\` | one full day, Apple silicon only | ${count(days.length)} days, ${days[0].day_utc} to ${days.at(-1).day_utc} |

| Column | What it says |
|---|---|
| \`counted_at\`, \`window_start_utc\` | when we counted, and from when on |
| \`hour_start_utc\`, \`day_utc\` | the hour or the day in which the builds asked, in UTC |
| \`runs_on\` | the runner's name in the workflow file |
| \`chip\` | \`Apple\` or \`Intel\` |
| \`builds\` | builds that asked for a Mac and got an answer, so the next three added up |
| \`mac_within_2_minutes\` | had a Mac within two minutes |
| \`mac_later\` | had one, but later |
| \`no_mac\` | ended without one |
| \`pct_within_2_minutes\`, \`pct_no_mac\` | the same as a share of \`builds\`, in percent |
| \`median_wait_seconds\` | half of those that got a Mac waited this long or less |
| \`counted\` | \`live\`, or \`looked up afterwards\` |
| \`projects\` | how many public projects we looked at |

## How we counted

- Every five minutes, a program looks at recent builds in ${count(r.projects_looked_at)} active public repositories that use GitHub's shared macOS runners. ${count(r.projects_with_such_builds_last_24_hours)} of them had such a build in the last 24 hours. It reads when a job asked for a Mac and when a runner picked it up.
- A build counts as \`no_mac\` only when it ended without a runner and GitHub's own note on it says that no runner took it. Builds that people canceled don't count.
- We never start a build to measure. It would take a Mac away from somebody.
- To keep one busy project from deciding the result, we count at most six builds an hour from each, and leave out owners with five or more Mac jobs open at once.
- A name with fewer than ten builds isn't listed. An hour or a day is added once it has been over for an hour.
- The days before 26 December 2026 were looked up afterwards, in ${PROJECTS_BEFORE} projects, one randomly picked build a day from each. Compare those days with each other, not with the live ones.

## What it can't tell

- How long private repositories wait, or GitHub's larger paid runners. We can't see those.
- How long the slow ones waited in minutes. The tables only say "later than two minutes".
- How your next build will do.
- The hours and days of Intel Macs. Those two tables are Apple silicon only.

## If your build is waiting

These cost nothing:

- Ask for an Intel Mac: \`runs-on: macos-26-intel\`. Xcode 26 builds for Apple silicon there too, but your tests run on Intel.
- Rerun only what failed: \`gh run rerun <run-id> --failed\`.
- Let linting and packaging run on \`ubuntu-latest\`, and ask for a Mac last.
- Let Apple build it. 25 hours of Xcode Cloud a month come with Apple's developer membership.

The same count, new every five minutes, with more ways out: [Does GitHub have a Mac for you right now?](https://roomier.dev/mac/github-macos-runners?from=huggingface)

## Who made this

We're Roomier, and we rent out Macs. By Meridian 15, Calgary. We're not affiliated with GitHub. Found a mistake? hello@roomier.dev

Free to use under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Name "Roomier" and link to this page or ours.
`
}
export const files = (repo, r, had) => { const rows = rowsOf(r, had); return { rows, files: { 'README.md': card(repo, rows, r), ...table('by_runner', rows.by_runner), ...table('by_hour', rows.by_hour), ...table('by_day', rows.by_day) } } }

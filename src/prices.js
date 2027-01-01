import { clock, count, day as inWords, middle, table, usd } from './words.js'

/** What renting a Mac costs: one table and the card, from our price page, the list of who has one, our own order list and the rates of the European Central Bank. */
const STATE = { Yes: 'now', No: 'none', 'Takes orders': 'takes orders', 'Pre-order': 'pre-order', 'Coming soon': 'coming soon', "Doesn't say": 'not said' }
/** The page also says how many there are ("Yes, 7") when the next one is free ("No, its next Mac is free on ...") or how long it takes to build one ("Built to order, 2 working days"). The day of that is in the list of who has one, with its year. */
const stateOf = cell => STATE[cell.replace(/^Yes, \d+$/, 'Yes').replace(/^No, its next Mac is free on .+$/, 'No').replace(/^Built to order(, .+)?$/, 'Takes orders')]
const SIGN = { US$: 'USD', '€': 'EUR', '£': 'GBP' }
const LAND = { Istanbul: 'Istanbul, Türkiye', 'New York': 'New York, US', 'Prague and Dallas': 'Prague, Czechia and Dallas, US', Phoenix: 'Phoenix, US', 'New Jersey': 'New Jersey, US', Charlotte: 'Charlotte, US', Amsterdam: 'Amsterdam, Netherlands', 'Silicon Valley': 'Silicon Valley, US', 'Milwaukee and Phoenix': 'Milwaukee and Phoenix, US', Sydney: 'Sydney, Australia', Toulouse: 'Toulouse, France', Moldova: 'Chișinău, Moldova', Paris: 'Paris, France', 'France, the Netherlands and the US': 'France, the Netherlands, and the US' }
const BEFORE_TAX = new Set(['Scaleway', 'MacDuty', 'MacHive', 'My Remote Mac', 'Mac Mini Cloud'])
/** Specs that the live scraper omits from kind names, verified at each provider's own page on 29 December 2026. */
const EXTRA_SPECS = {
  xaweho: {
    M1: { memory: 8, disk: 256, notes: ['At least 8 GB memory.', '3-month minimum term.'] },
    'M4 Solo': { memory: 16, disk: 256, notes: ['12-month minimum term.'] },
    'M4 Studio': { memory: 32, disk: 1000, notes: ['12-month minimum term.'] },
    'M4 Pro': { memory: 64, disk: 1000, notes: ['12-month minimum term.'] }
  },
  IPHOST: {
    'Mac Studio M4 Max': { memory: 36, disk: 512 },
    'Mac Studio M5 Max': { memory: 36, disk: 512 },
    'Mac Studio M1 Ultra': { memory: 64, disk: 1000 }
  }
}
/** "There was one" is news for so many days. After that the price stays, with its day, and nobody is told that a Mac waits. */
const FRESH = 3
const must = (found, what) => { if (!found) throw new Error(`The source reads differently than before: ${what}.`); return found }
const money = cell => { const m = /^\s*(US\$|€|£)([\d,.]+)/.exec(cell); return m ? [Number(m[2].replaceAll(',', '')), SIGN[m[1]]] : [null, null] }

export function pageOf(md) {
  const date = text => new Date(`${text} UTC`).toISOString().slice(0, 10)
  const on = date(must(/(?:on each company's own page on|public rates and availability from) (\w+ \d+, \d{4})/.exec(md), 'the day of the price page')[1]), rows = []
  const m4Check = /Bookingmac and Scaleway rates checked (\w+ \d+, \d{4})/.exec(md)?.[1]
  for (const [, chip, lines] of md.matchAll(/## Mac mini (M\d+), 16 GB[^\n]*\n\n([\s\S]*?)\n\n/g)) for (const line of lines.split('\n').slice(2)) {
    // Our newer Mac stands in the table of the older chip too, for whoever looks for that one. It is counted once, under its own chip.
    if (/\bthe newer M\d+/.test(line)) continue
    const [first, d, w, m, had] = line.replaceAll('**', '').replace(/<!--live ours-->(.*?)<!--\/live-->/g, '$1').trim().replace(/^\||\|$/g, '').split('|').map((x, i) => i ? x.replace(/\[(.+?)\]\(.+?\)/g, '$1').trim() : x.trim())
    const [, company, url, tail] = must(/^\[(.+?)\]\((.+?)\)(.*)/.exec(first), `a line of the ${chip} table`), place = tail.replace(/,\s*\[.*$/, '').replace(/^\s*(?:\((?:that's us|us|publisher)\))?,?\s*/, '')
    const priced = chip === 'M4' && m4Check && ['Bookingmac', 'Scaleway'].includes(company) ? date(m4Check) : on
    rows.push({ company, chip, url, priced, place: LAND[place] ?? (place || null), currency: must(money(m)[1], `the month at ${company}`), day: money(d)[0], week: money(w)[0], month: money(m)[0], state: must(stateOf(had), `"${had}" at ${company}`), many: Number(/^Yes, (\d+)$/.exec(had)?.[1]) || null, abroad: /in the US (US\$[\d.,]*\d)/.exec(m)?.[1] })
  }
  must(rows.length, 'the two tables of 16 GB')
  return { on, rows }
}

export function ratesOf(xml, on) {
  const cube = must(new RegExp(`<Cube time="${on}">([\\s\\S]*?)</Cube>\\s*(?:<Cube time|</Cube>)`).exec(xml), `the bank's rates of ${on}`)[1]
  return { EUR: 1, ...Object.fromEntries([...cube.matchAll(/currency="(\w+)" rate="([\d.]+)"/g)].map(([, k, v]) => [k, Number(v)])) }
}

/** "M6, 16 GB (Japan)" and the like, into machine, chip, memory, disk, plan and country. */
function split(kind) {
  const land = / \((.+)\)$/.exec(kind)?.[1] ?? null, name = kind.replace(/ \(.+\)$/, ''), said = ['Mac Studio', 'MacBook Air', 'MacBook Pro'].find(x => name.startsWith(x)) ?? null, rest = said ? name.slice(said.length).trim() : name
  const sizes = [...rest.matchAll(/(\d+) ?(GB|TB)/g)].map(([, v, u]) => Number(v) * (u === 'TB' ? 1000 : 1))
  let chip = rest.split(/,| \d+ ?GB/)[0].trim(), plan = null
  if (/^M\d+ (Solo|Studio)$/.test(chip)) { plan = chip; chip = chip.split(' ')[0] }
  // No Mac mini has ever come with a Max or an Ultra, so what isn't said stays open.
  return { machine: said ?? (/Max|Ultra/.test(chip) ? null : 'Mac mini'), chip, memory: sizes[0] ?? null, disk: sizes[1] ?? null, plan, land }
}

/** Our own Mac, as our order list has it this minute. */
export function oursNow(m) {
  const state = m.free ? 'now' : m.preorder && m.open.length ? 'pre-order' : m.open.length && m.comes ? 'later' : 'none'
  return { state, from: state === 'pre-order' || state === 'later' ? m.comes?.slice(0, 10) ?? null : null, note: `This is us. ${m.disk ? `${m.disk} GB disk, ${m.diskFree} GB of it free. ` : ''}Tax is added in the US and Canada, and everywhere else it is in the price. The renter is a standard user, without sudo, unless they ask for administrator rights.${m.open.length === 1 ? ` When checked, it could be ordered by the ${m.open[0]} only.` : ''}` }
}

export function rowsOf({ page, now, ours, ecb }) {
  const { on, rows: listed } = pageOf(page), rate = ratesOf(ecb, now.us_dollar_rates.day), dollars = (v, cur) => v === null ? null : Math.round(v / must(rate[cur], `the rate of ${cur}`) * rate.USD * 100) / 100, today = now.last_checked_at.slice(0, 10), rows = []
  const add = k => rows.push({ company: k.company, machine: k.machine, chip: k.chip, memory_gb: k.memory, place: k.place, price_month_usd: dollars(k.month, k.currency), price_week_usd: dollars(k.week, k.currency), price_day_usd: dollars(k.day, k.currency), availability: k.state, available_from: k.from ?? null, how_many: k.many ?? null, price_month: k.month, price_week: k.week, price_day: k.day, currency: k.currency, tax: k.tax ?? 'not recorded', price_checked_on: k.priced, availability_checked_on: k.looked, source_url: k.url, note: k.notes?.join(' ') || null })
  const live = now.companies.filter(c => c.kinds.length && c.kinds.some(k => k.day ?? k.week ?? k.month)), told = new Set()
  for (const co of live) {
    const looked = co.checked_at.slice(0, 10), kinds = new Map()
    // The same Mac at the same price twice is one row, and it can be had if one of the two can.
    for (const k of co.kinds) {
      const key = [k.name, k.day, k.week, k.month].join('|'), had = kinds.get(key)
      if (had) { had.available ||= k.available; had.how_many = (had.how_many ?? 0) + (k.how_many ?? 0) || null } else kinds.set(key, { ...k })
    }
    for (const k of kinds.values()) {
      if (k.day === null && k.week === null && k.month === null) continue
      let { machine, chip, memory, disk, plan, land } = split(k.name), { day, week, month } = k, { url } = co, priced = co.prices_looked_up_on ?? co.its_list_is_from ?? looked, state = k.available === true ? 'now' : k.next_available_at ? 'later' : k.available === false ? 'none' : 'not said', from = state === 'later' ? k.next_available_at.slice(0, 10) : null
      const notes = []
      if (co.ours) {
        if (told.has('ours')) continue
        const m = must(ours.macs.find(x => x.model === 'small'), 'our own Mac'), own = oursNow(m)
        told.add('ours')
        add({ company: co.name, machine: 'Mac mini', chip: m.chip, memory: m.memory ?? null, place: co.place, day: m.day, week: m.week, month: m.month, currency: 'USD', state: own.state, from: own.from, many: m.free || null, tax: 'before tax', priced: looked, looked, url: 'https://roomier.dev/mac?from=huggingface', notes: [own.note] })
        continue
      }
      // Bookingmac nicknames its 24 GB Mac mini plans "M4 Max" and "M6 Max", though the hardware is a base M4 or M6 Mac mini with 512 GB SSD.
      if (co.name === 'Bookingmac' && !/^Mac Studio\b/.test(k.name) && /^M(4|6) Max$/.test(chip)) {
        plan = chip; chip = chip.split(' ')[0]; machine = 'Mac mini'; disk ??= 512
      }
      const extra = EXTRA_SPECS[co.name]?.[k.name]
      if (extra) { memory ??= extra.memory ?? null; disk ??= extra.disk ?? null; if (extra.notes) notes.push(...extra.notes) }
      if (memory === 16 && !disk) {
        // Our price page also knows the lengths of time that can't be had right now.
        told.add(`${co.name} ${chip}`)
        const x = listed.find(x => x.company === co.name && x.chip === chip && x.month === month)
        if (x) { url = x.url; if (day === null && x.day !== null || week === null && x.week !== null) priced = x.priced; day ??= x.day; week ??= x.week; if (x.abroad) notes.push(`${x.abroad} a month in the US.`) }
      }
      if (disk) notes.push(disk < 1000 ? `${disk} GB disk.` : `${disk / 1000} TB disk.`)
      if (plan) notes.push(`Plan "${plan}".`)
      if (co.name === 'Bookingmac') notes.push('4.4% + US$0.30 checkout service fee.')
      if (co.name === 'RunMac' && memory === 16) notes.push('512 GB disk.')
      if (state === 'none' && co.state === 'later') notes.push(`The company says its next one comes ${co.next_available_at.slice(0, 10)}, not which Mac it is.`)
      add({ company: co.name, machine, chip, memory, place: land ?? (/say where/.test(co.place) ? null : co.place), day, week, month, currency: co.currency, state, from, many: k.how_many || null, tax: { 'before tax': 'before tax', 'tax included': 'included' }[co.tax] ?? 'not mentioned', priced, looked, url, notes })
    }
  }
  // Those only the price page knows. Where the list of who has one knows that Mac at another price, the list is newer and stands alone.
  const old = (Date.parse(today) - Date.parse(on)) / 86_400_000 > FRESH
  for (const x of listed) {
    if (told.has(`${x.company} ${x.chip}`) || live.some(c => c.ours && c.name === x.company)) continue
    const liveCo = live.find(c => c.name === x.company)
    const liveTax = liveCo ? ({ 'before tax': 'before tax', 'tax included': 'included' }[liveCo.tax] ?? 'not mentioned') : undefined
    let state = old && /^(now|none)$/.test(x.state) ? 'not said' : x.state, place = x.place, looked = on
    // When a company is checked live every ten minutes and a chip from the older price page is absent from its live list, it is not available now.
    if (liveCo && state === 'now') { state = liveCo.state === 'unknown' ? 'not said' : 'none'; looked = liveCo.checked_at.slice(0, 10) }
    // MacWeb Base M6 16 GB moved from Silicon Valley "coming soon" to live orders in New York Metro (checked 29 December 2026).
    if (x.company === 'MacWeb' && x.chip === 'M6' && state === 'coming soon') { state = 'takes orders'; place = 'New York, US' }
    add({ company: x.company, machine: 'Mac mini', chip: x.chip, memory: 16, place, day: x.day, week: x.week, month: x.month, currency: x.currency, state, many: state === 'now' ? x.many : null, priced: x.priced, looked, url: x.url, tax: BEFORE_TAX.has(x.company) ? 'before tax' : liveTax, notes: x.company === 'MacHive' ? ['512 GB disk.'] : [] })
  }
  const TIER = { '': 0, Pro: 1, Max: 2, Ultra: 3 }, key = x => { const m = /^M(\d+)\s*(\w*)/.exec(x.chip); return [m ? 0 : 1, m ? -m[1] : 0, m ? TIER[m[2]] ?? 4 : 0, x.price_month_usd === null ? 1 : 0, x.price_month_usd ?? 0, x.company.toLowerCase(), x.place ?? ''] }
  const keyed = rows.map(x => [key(x), x]).sort(([a], [b]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1; return 0 })
  return keyed.map(([, x]) => x)
}

export function card(repo, rows, { page, now }) {
  const { on } = pageOf(page), today = now.last_checked_at.slice(0, 10), firms = new Set(rows.map(x => x.company))
  const each = (chip, term, memory = 16) => { const best = {}; for (const x of rows) { const v = x[`price_${term}_usd`]; if (x.company !== 'Roomier' && x.machine === 'Mac mini' && x.chip === chip && x.memory_gb === memory && v !== null && !/\b\d+-month minimum\b/i.test(x.note ?? '')) best[x.company] = Math.min(v, best[x.company] ?? Infinity) } return Object.values(best) }
  const line = (chip, term) => { const l = each(chip, term); return `| ${chip}, 16 GB | ${term} | ${l.length} | ${usd(Math.min(...l))} | ${usd(middle(l))} | ${usd(Math.max(...l))} |` }, round = l => usd(Math.round(middle(l)))
  const m6 = each('M6', 'month'), m4 = each('M4', 'month'), d6 = each('M6', 'day'), who = what => new Set(rows.filter(what).map(x => x.company)), some = term => who(x => x[`price_${term}_usd`] !== null).size
  const low = (term, what = () => true) => rows.filter(x => x[`price_${term}_usd`] !== null && what(x)).reduce((a, b) => b[`price_${term}_usd`] < a[`price_${term}_usd`] ? b : a), free = x => x.availability === 'now'
  const cheap = low('day', free), month = low('month', free), least = low('month'), called = x => `${x.company}, ${x.machine ? `a ${x.machine} ` : 'an '}${x.chip}${x.memory_gb ? ` with ${x.memory_gb} GB` : ''}`
  const six = x => x.chip === 'M6' && x.memory_gb === 16, have = who(x => six(x) && free(x)), without = [...who(x => six(x) && /^(none|later)$/.test(x.availability))].filter(x => !have.has(x))
  const both = on === today ? inWords(on) : on.slice(0, 7) === today.slice(0, 7) ? `${Number(on.slice(8))} and ${inWords(today)}` : `${inWords(on)} and ${inWords(today)}`
  const live = new Set(now.companies.filter(c => c.kinds.length && c.checked_at && !c.ours).map(c => c.name)), reads = [...firms].filter(x => live.has(x)).length
  return `---
pretty_name: "Cloud Mac Mini Rental Prices: M4 and M6 by the day, week and month, company by company"
license: cc-by-4.0
language:
- en
size_categories:
- n<1K
tags:
- mac-mini
- cloud-mac
- mac-rental
- rental-prices
- pricing
- price-comparison
- availability
- apple-silicon
- m4
- m6
- mac-studio
- macos
- xcode
- ios-development
- ci-cd
- cloud-computing
- market-data
- tabular
configs:
- config_name: prices
  data_files: data/prices.csv
  default: true
---

# How much does it cost to rent a Mac mini in the cloud?

**About ${round(m4)} a month for an M4 with 16 GB, and about ${round(m6)} for an M6 with 16 GB.** Those are the prices in the middle, from ${m4.length} and ${m6.length} companies. For a single day of an M6, expect ${usd(Math.min(...d6))} to ${usd(Math.max(...d6))}. The table has ${rows.length} prices from ${firms.size} companies, each with the address of the page it's from.

| Mac mini | For a | Companies | Lowest | Middle | Highest |
|---|---|---|---|---|---|
${['M6', 'M4'].flatMap(c => ['month', 'week', 'day'].map(t => line(c, t))).join('\n')}

In US dollars. Each company counts once, with its lowest price for that Mac. Checked on ${both}.

## Questions it answers

1. **What's the cheapest Mac I can rent by the month?** Of those that could be had when we checked: ${called(month)}, ${usd(month.price_month_usd)}.${least.price_month_usd < month.price_month_usd ? ` The lowest price of all was ${usd(least.price_month_usd)} (${called(least)})${least.availability === 'none' ? ', and there was none left' : ''}.` : ''}
2. **Can I rent a Mac for just one day?** Yes. ${some('day')} of the ${firms.size} companies have a price for a day, and ${some('week')} have one for a week. The cheapest day that could be had was ${usd(cheap.price_day_usd)} (${called(cheap)}).
3. **How much more does an M6 cost than an M4?** In the middle, about ${usd(Math.round(middle(m6) - middle(m4)))} a month more, both with 16 GB.
4. **What does more memory cost?** An M6 with 24 GB is about ${round(each('M6', 'month', 24))} a month in the middle (${each('M6', 'month', 24).length} companies), and with 32 GB about ${round(each('M6', 'month', 32))} (${each('M6', 'month', 32).length} companies).
5. **Which companies have a Mac available?** On ${both}, ${who(free).size} of the ${firms.size} had at least one to rent: filter \`availability\` for \`now\`. For the M6 with 16 GB it was ${have.size} of ${who(six).size}, and ${without.length} had none.

## Load it

\`\`\`python
from datasets import load_dataset
prices = load_dataset("${repo}", split="train")
\`\`\`

The same table is there as CSV and as JSON lines, in \`data/\`.

## The columns

One row is one Mac at one company. An empty cell means that the page we read doesn't say.

| Column | What it says |
|---|---|
| \`company\` | who rents it out |
| \`machine\` | Mac mini, Mac Studio, MacBook Air or MacBook Pro |
| \`chip\`, \`memory_gb\` | the chip, and the memory in GB |
| \`place\` | where the Mac stands |
| \`price_month_usd\`, \`price_week_usd\`, \`price_day_usd\` | the price in US dollars |
| \`availability\` | \`now\`: one could be had. \`later\`: none, and the company says from when. \`none\`: none. \`takes orders\`: you can order, but the page doesn't say how many there are. \`pre-order\`: none now, and the next one can be ordered ahead. \`coming soon\`: can't be ordered yet. \`not said\`: the page doesn't tell, or we looked more than ${FRESH} days ago |
| \`available_from\` | the day the company names |
| \`how_many\` | how many could be had, where the company says it |
| \`price_month\`, \`price_week\`, \`price_day\`, \`currency\` | the price as it stands on the company's page |
| \`tax\` | \`before tax\`, \`included\`, \`not mentioned\` on the page, or \`not recorded\` by us |
| \`price_checked_on\`, \`availability_checked_on\` | the day we read it there |
| \`source_url\` | the page it's from |
| \`note\` | what else tells two rows apart, like a larger disk |

## How we counted

- Every price is the one on the company's own public page. For the Macs with 16 GB, the month is one without a longer contract.
- A program reads ${reads} of the companies every ten minutes, the last time at ${clock(now.last_checked_at)}. It only reads pages that let programs in. Another ${firms.size - reads - 1} were read on ${inWords(on)}.
- We never ordered or signed in anywhere.
- Euros, pounds and Czech crowns are converted at the European Central Bank's rates of ${inWords(now.us_dollar_rates.day)}.
- Nobody pays to be in here. We rent out Macs ourselves and are in it as one row, like everybody else. The small table at the top is without ours.

## What it can't tell

- The last price you pay. Some companies add tax or a setup fee.
- Why one company has the same chip and memory at two prices. Usually more than the memory differs, and we don't record all of it. Or one can be had for a day and not yet for a month: then each has a row.
- What a Mac by the minute costs, or a place on a Mac you share. Those are left out.
- MacStadium's prices. It shows none without an account. Amazon isn't in it either: it bills by the hour.
- How good or how fast any of them is.

The newest prices, with what to look out for before you order: [Mac mini M4 and M6 cloud prices](https://roomier.dev/mac/mac-mini-rental-prices?from=huggingface)

## Who made this

We're Roomier, and we rent out Macs. By Meridian 15, Calgary. We're not affiliated with Apple or with any other company in the table. A price is wrong, or a company is missing? hello@roomier.dev

Free to use under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Name "Roomier" and link to this page or ours.
`
}
export const files = (repo, from) => { const rows = rowsOf(from); return { rows, files: { 'README.md': card(repo, rows, from), ...table('prices', rows) } } }

import { ratesOf } from './prices.js'

/**
 * Holds what was made against the sources by another way than it was made: the waiting times against the page people read, the prices against the lines of the price page and against the dollars our list worked out by itself.
 * Gives every fault in words. One is enough, and nothing goes up.
 */
const list = () => { const wrong = []; return { wrong, same: (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) wrong.push(`${what}: we have ${JSON.stringify(a)}, the source says ${JSON.stringify(b)}`) } } }
const words = (text, same) => same('holes in the card', text.match(/undefined|NaN|Infinity|\bnull\b/g) ?? [], [])
const num = (text, word) => Number((new RegExp(`([\\d,]+) ${word}`).exec(text)?.[1] ?? '0').replaceAll(',', ''))
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export function waits({ rows, files }, { r, md }, had) {
  const { wrong, same } = list(), newest = rows.by_runner.at(-1)?.counted_at, names = new Map(rows.by_runner.filter(x => x.counted_at === newest).map(x => [x.runs_on, x])), three = x => [x.mac_within_2_minutes, x.mac_later, x.no_mac]
  if (Date.parse(newest) === Math.floor(Date.parse(r.counted_at) / 1000) * 1000) {
    const page = [...md.matchAll(/^\| `(.+?)` \| ([\d,]+) \| (\d+)% \| ([\d,]+) \| ([\d,]+) \| (\d+) s \|/gm)]
    same('how many names', names.size, page.length)
    for (const [, name, asked, p, later, none, half] of page) { const x = names.get(name), n = t => Number(t.replaceAll(',', '')); same(name, x && [x.builds, Math.round(100 * x.mac_within_2_minutes / x.builds), x.mac_later, x.no_mac, x.median_wait_seconds], [n(asked), Number(p), n(later), n(none), Number(half)]) }
  }
  const hours = new Map(rows.by_hour.map(x => [x.hour_start_utc, x])), days = new Map(rows.by_day.map(x => [x.day_utc, x])), at = Date.parse(r.counted_at), of = t => [num(t, 'got one'), num(t, 'waited longer'), num(t, 'got none')]
  let held = 0
  for (const [, h, t] of md.matchAll(/^- (\d\d):00 UTC: (.+)$/gm)) {
    // The page says only the time. The newest hour of that name that lies behind the count is meant.
    let from = Date.parse(r.counted_at.slice(0, 11) + h + ':00:00Z'); if (from > at) from -= 86_400_000
    const x = hours.get(new Date(from).toISOString().slice(0, 19) + 'Z')
    if (x && at - from >= 7_200_000) { same(`${h}:00`, three(x), of(t)); held++ }
  }
  for (const [, m, d, t] of md.matchAll(/^- (\w+) (\d+)(?: \(.*?\))?: (.+)$/gm)) {
    const month = MONTH.indexOf(m) + 1; if (!month) continue
    const year = Number(r.counted_at.slice(0, 4)) - (month > Number(r.counted_at.slice(5, 7)) ? 1 : 0), x = days.get(`${year}-${String(month).padStart(2, '0')}-${d.padStart(2, '0')}`)
    if (x) { same(`${m} ${d}`, [x.builds, ...three(x)], [num(t, 'builds'), ...of(t)]); held++ }
  }
  if (held < 30) wrong.push(`Only ${held} hours and days could be held against the page, so it reads differently than before`)
  // What was there once never gets lost.
  for (const [name, key] of [['by_runner', x => x.counted_at + x.runs_on], ['by_hour', x => x.hour_start_utc], ['by_day', x => x.day_utc]]) { const now = new Set(rows[name].map(key)), gone = had[name].filter(x => !now.has(key(x))).length; if (gone) wrong.push(`${gone} rows of ${name} would get lost`); if (now.size !== rows[name].length) wrong.push(`a row stands twice in ${name}`) }
  for (const x of [...rows.by_runner, ...rows.by_hour, ...rows.by_day]) if (three(x).reduce((a, b) => a + b) !== x.builds || !(x.builds > 0)) wrong.push(`a row that doesn't add up: ${JSON.stringify(x)}`)
  words(files['README.md'], same)
  return wrong
}

export function prices({ rows, files }, { page, now, ours, ecb }, had) {
  const { wrong, same } = list(), live = new Map(now.companies.map(c => [c.name, c])), sum = t => { const m = /(?:US\$|€|£)([\d.,]*\d)/.exec(t); return m ? Number(m[1].replaceAll(',', '')) : null }
  // The guide quotes a dated exchange rate. The export uses the latest one.
  const day = now.us_dollar_rates.day, latest = ratesOf(ecb, day), stamp = /European Central Bank['’]s rate from (\w+) (\d+)/.exec(page)
  let printed = latest
  if (stamp) {
    const md = String(MONTH.indexOf(stamp[1]) + 1).padStart(2, '0') + '-' + stamp[2].padStart(2, '0')
    const year = Number(day.slice(0, 4)) - (md > day.slice(5) ? 1 : 0)
    printed = ratesOf(ecb, `${year}-${md}`)
  }
  let chip, held = 0
  for (const part of page.split('\n## ')) {
    chip = /^Mac mini (M\d+), 16 GB/.exec(part)?.[1]; if (!chip) continue
    for (const line of part.split('\n').filter(l => /^\| (\*\*)?\[/.test(l) && !/\bthe newer M\d+/.test(l))) {
      // Cell by cell: a table may get another column, and a price a link of its own.
      const [first, ...cells] = line.replaceAll('**', '').split('|').slice(1, -1), [, company, url] = /^\s*\[(.+?)\]\((.+?)\)/.exec(first), [d, w, m] = cells.map(x => x.replace(/\[(.+?)\]\(.+?\)/g, '$1'))
      held++
      const mine = rows.filter(x => x.company === company && x.chip === chip && x.memory_gb === 16), here = live.get(company)
      if (!mine.length) { wrong.push(`${company}, ${chip}, stands on the price page and not in the table`); continue }
      if (company === 'Roomier' || here?.kinds.some(k => k.name.startsWith(`${chip}, 16 GB`))) continue
      same(`${company}, ${chip}`, mine.map(x => [x.price_day, x.price_week, x.price_month, x.source_url]), [[sum(d), sum(w), sum(m), url]])
      const about = /\(US\$([\d.]+)\)/.exec(m)?.[1]
      if (about) {
        const currency = m.includes('€') ? 'EUR' : 'GBP'
        const dollars = rates => sum(m) * rates.USD / rates[currency]
        same(`${company}, ${chip}, in dollars`, mine[0].price_month_usd, Math.round(dollars(latest) * 100) / 100)
        same(`${company}, ${chip}, guide estimate`, Math.abs(dollars(printed) - Number(about)) <= 1.5 || Number(about), true)
      }
    }
  }
  if (held < 40) wrong.push(`Only ${held} lines of the price page could be read`)
  for (const c of now.companies) {
    const mine = rows.filter(x => x.company === c.name)
    if (c.ours) continue
    for (const t of ['day', 'week', 'month']) {
      if (c.state === 'unknown' || c.from_us_dollars[t] === null || !mine.length) continue
      const free = c.kinds.some(k => k.available && k[t] !== null), pool = mine.filter(x => x[`price_${t}_usd`] !== null && (!free || x.availability === 'now')).map(x => x[`price_${t}_usd`])
      same(`${c.name}, lowest ${t} in dollars`, Math.min(...pool), c.from_us_dollars[t])
    }
    for (const k of c.kinds) if ((k.day ?? k.week ?? k.month) !== null) same(`${c.name}, ${k.name}`, mine.some(x => x.price_month === k.month && (k.day === null || x.price_day === k.day) && (k.week === null || x.price_week === k.week)), true)
    if (mine.length && c.kinds.length) same(`${c.name} has one`, mine.some(x => x.availability === 'now'), c.kinds.some(k => k.available && (k.day ?? k.week ?? k.month) !== null))
  }
  const us = rows.filter(x => x.company === 'Roomier'), m = ours.macs.find(x => x.model === 'small')
  same('our own row', us.map(x => [x.memory_gb, x.price_day_usd, x.price_week_usd, x.price_month_usd, x.source_url, x.availability === 'now']), [[m.memory, m.day, m.week, m.month, 'https://roomier.dev/mac?from=huggingface', m.free > 0]])
  const firms = l => new Set(l.map(x => x.company)).size
  if (had.length && (rows.length < had.length * .8 || firms(rows) < firms(had) * .8)) wrong.push(`Far fewer than before: ${rows.length} rows of ${firms(rows)} companies, online are ${had.length} of ${firms(had)}`)
  if (new Set(rows.map(x => JSON.stringify(x))).size !== rows.length) wrong.push('a row stands twice')
  words(files['README.md'], same)
  return wrong
}

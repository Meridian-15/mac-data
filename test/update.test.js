// The whole program against real answers of 28 December 2026, 1:15 UTC. Each test breaks one thing and looks at what would have gone online.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { prices as checkPrices } from '../src/check.js'
import { answerOf, mirror } from '../src/mirror.js'
import { oursNow, pageOf, rowsOf as priceRows } from '../src/prices.js'
import { run } from '../src/run.js'
import { PAGES } from '../src/sources.js'
import { rowsOf as waitRows } from '../src/waits.js'
import { AT, first, house, real, RUN, said, SETS } from './standin.js'

const go = (h, more = {}, at = AT) => run(at, { env: RUN, ask: h.ask, rest: async () => {}, sets: SETS, ...more })
const table = (h, set, t) => h.sets[set].files[`data/${t}.jsonl`].trim().split('\n').map(l => JSON.parse(l)), went = h => h.commits.map(c => c[0])

test('real answers: both sets go up, each in one commit with a pass of its own, and read back the same', async () => {
  const h = house(), { done, faults } = await go(h)
  assert.deepEqual(faults, []); assert.equal(done.length, 2); assert.deepEqual(h.commits.map(([r, f]) => [r, f.length]), [['o/waits', 7], ['o/prices', 3]]); assert.deepEqual(h.asked, ['datasets/o/waits', 'datasets/o/prices'])
  assert.equal(table(h, 'o/prices', 'prices').filter(x => x.company === 'Roomier').length, 1)
})
test('what the page has forgotten stays, and an hour that got late builds is taken anew', async () => {
  const h = house(), f = h.sets['o/waits'].files, old = { day_utc: '2026-11-29', chip: 'Apple', builds: 30, mac_within_2_minutes: 28, mac_later: 1, no_mac: 1, pct_within_2_minutes: 93.3, pct_no_mac: 3.3, counted: 'looked up afterwards', projects: 86 }
  f['data/by_day.jsonl'] = JSON.stringify(old) + '\n' + f['data/by_day.jsonl']
  const hours = table(h, 'o/waits', 'by_hour'), was = { ...hours.at(-1) }; Object.assign(hours.at(-1), { builds: 1, mac_within_2_minutes: 1, mac_later: 0, no_mac: 0 }); f['data/by_hour.jsonl'] = hours.map(x => JSON.stringify(x)).join('\n') + '\n'
  assert.deepEqual((await go(h)).faults, [])
  assert.deepEqual(table(h, 'o/waits', 'by_day')[0], old); assert.deepEqual(table(h, 'o/waits', 'by_hour').at(-1), was); assert.equal(table(h, 'o/waits', 'by_runner').length, 6, 'the names are counted once a day')
})
test('a source is silent: that set stays as it is, and the other goes on', async () => {
  const h = house({ ...said(), [PAGES.ecb]: null }), { done, faults } = await go(h)
  assert.equal(done.length, 1); assert.deepEqual(went(h), ['o/waits']); assert.match(faults[0], /^o\/prices stays as it was.*ecb\.europa\.eu.* answers 503/)
})
test('one number on the page is another one: nothing goes up', async () => {
  const p = said(); p[PAGES.runnersPage] = p[PAGES.runnersPage].replace(/^- December 7: 33 builds, 26 got/m, '- December 7: 33 builds, 25 got')
  const h = house(p), { faults } = await go(h); assert.match(faults[0], /December 7/); assert.deepEqual(went(h), ['o/prices'])
})
test('a price our list works out differently: nothing goes up', async () => {
  const p = said(), now = JSON.parse(p[PAGES.now]); now.companies.find(c => c.name === 'JUUZ').from_us_dollars.month = 90; p[PAGES.now] = JSON.stringify(now)
  const h = house(p), { faults } = await go(h); assert.match(faults[0], /JUUZ, lowest month/); assert.deepEqual(went(h), ['o/waits'])
})
test('the count stands still, or the page was written anew: nothing goes up', async () => {
  const still = house(); assert.equal((await go(still, {}, AT + 3 * 3_600_000)).faults.length, 2); assert.deepEqual(still.commits, [])
  const p = said(); p[PAGES.page] = p[PAGES.page].replace('## Mac mini M4, 16 GB', '## The M4'); const anew = house(p); assert.match((await go(anew)).faults[0], /Only \d+ lines/); assert.deepEqual(went(anew), ['o/waits'])
})
test('a set with no history online is a fault, never a new beginning', async () => {
  const sets = first(); sets['o/waits'].files = { '.gitattributes': '' }
  const h = house(said(), sets), { faults } = await go(h); assert.match(faults[0], /o\/waits has no by_runner, by_hour, by_day/); assert.deepEqual(went(h), ['o/prices'])
})
test('far fewer prices than before: nothing goes up', async () => {
  const h = house(), f = h.sets['o/prices'].files, k = 'data/prices.jsonl'; f[k] += f[k]
  assert.match((await go(h)).faults[0], /Far fewer/); assert.deepEqual(went(h), ['o/waits'])
})
test('a company raises its price: the newer one stands alone', async () => {
  const p = said(), now = JSON.parse(p[PAGES.now]), c = now.companies.find(x => x.name === 'Roundfleet'); c.kinds.find(k => k.name === 'M4, 16 GB').month = 111; c.from_us_dollars.month = 111; p[PAGES.now] = JSON.stringify(now)
  const h = house(p); assert.deepEqual((await go(h)).faults, []); assert.deepEqual(table(h, 'o/prices', 'prices').filter(x => x.company === 'Roundfleet' && x.chip === 'M4' && x.memory_gb === 16).map(x => x.price_month), [111])
})
test('the price page is a week old: its prices stay with their day, and nobody is told that a Mac waits', async () => {
  const p = said(); p[PAGES.page] = p[PAGES.page].replace('December 27, 2026', 'December 20, 2026')
  const h = house(p); assert.deepEqual((await go(h)).faults, []); const x = table(h, 'o/prices', 'prices').find(x => x.company === 'MacDuty' && x.chip === 'M6'); assert.deepEqual([x.availability, x.price_checked_on], ['not said', '2026-12-20'])
})
test('the page says how many there are, or when the next one is free: read, and any other word is still a fault', async () => {
  const p = said(), put = (from, to) => { const page = p[PAGES.page].replace(from, to); assert.notEqual(page, p[PAGES.page]); p[PAGES.page] = page }, cell = (name, had) => new RegExp(`(\\| \\[${name}\\][^\\n]*\\| )${had}( \\|)`)
  put(cell('MacsSan', 'Yes'), '$1Yes, 9$2'); put(cell('MacDuty', 'Yes'), '$1Yes, 4$2')
  const x = pageOf(p[PAGES.page]).rows, of = name => x.find(r => r.company === name && r.chip === 'M6')
  assert.deepEqual([of('MacsSan').state, of('MacsSan').many, of('MacDuty').many], ['now', 9, 4])
  const h = house(p); assert.deepEqual((await go(h)).faults, []); const row = table(h, 'o/prices', 'prices').find(r => r.company === 'MacDuty' && r.chip === 'M6'); assert.deepEqual([row.availability, row.how_many], ['now', 4])
  put(cell('MacDuty', 'Yes, 4'), '$1No, its next Mac is free on Dec 30, 22:51 UTC$2'); assert.deepEqual([pageOf(p[PAGES.page]).rows.find(r => r.company === 'MacDuty' && r.chip === 'M6')].map(r => [r.state, r.many]), [['none', null]])
  put(cell('MacDuty', 'No, its next[^|]*?'), '$1Built to order, 2 working days$2'); assert.equal(pageOf(p[PAGES.page]).rows.find(r => r.company === 'MacDuty' && r.chip === 'M6').state, 'takes orders')
  put(cell('MacDuty', 'Built to order[^|]*?'), '$1Yes, perhaps$2'); assert.throws(() => pageOf(p[PAGES.page]), /"Yes, perhaps" at MacDuty/)
})
test('our own Mac: only what the order list says', () => {
  const m = JSON.parse(real('ours.json')).macs[0], all = ['day', 'week', 'month']
  assert.deepEqual([oursNow(m).state, oursNow(m).from], ['later', '2026-12-30']); assert.equal(oursNow({ ...m, free: 1, open: all }).state, 'now'); assert.equal(oursNow({ ...m, preorder: true, open: all }).state, 'pre-order'); assert.equal(oursNow({ ...m, open: [] }).state, 'none'); assert.doesNotMatch(oursNow({ ...m, open: all }).note, /only/)
})
test('no pass, no upload, and a pass never stands in what is said', async () => {
  const none = house(said(), first(), { trusted: ['o/prices'] }), hidden = [], a = await go(none, { hide: v => hidden.push(v) })
  assert.deepEqual(went(none), ['o/prices']); assert.match(a.faults[0], /invalid_grant/); assert.doesNotMatch(a.faults[0], /who-i-am/); assert.deepEqual(hidden, ['who-i-am', 'who-i-am', 'pass-for-o/prices'])
  const away = house(), b = await go(away, { env: {} }); assert.equal(b.faults.length, 2); assert.match(b.faults[0], /id-token: write/); assert.deepEqual(away.commits, [])
})
test('--look asks for no pass and uploads nothing', async () => {
  const h = house(), { done, faults } = await go(h, { look: true, env: {} }); assert.deepEqual(faults, []); assert.equal(done.length, 2); assert.deepEqual([h.commits, h.asked], [[], []])
})
test('somebody changed the set meanwhile: Hugging Face says no, and theirs stays', async () => {
  const h = house(), ask = async (u, i) => { if (u.endsWith('/oauth/token')) h.sets['o/waits'].n = 7; return h.ask(u, i) }
  assert.match((await go({ ask })).faults[0], /412/); assert.deepEqual(went(h), ['o/prices'])
})
test('this folder takes over what stands online, once', async () => {
  // The README without its numbers, because the one in the folder has them from the first run on.
  const h = house(), had = { 'README.md': readFileSync(new URL('../README.md', import.meta.url), 'utf8').replace(/(<!-- (waits|prices) -->)[\s\S]*?(<!-- \/\2 -->)/g, '$1\n$3') }, now = await mirror(SETS, h.ask, n => had[n])
  assert.deepEqual(Object.keys(now).sort(), ['README.md', 'prices/prices.csv', 'prices/prices.jsonl', ...['by_day', 'by_hour', 'by_runner'].flatMap(t => [`waits/${t}.csv`, `waits/${t}.jsonl`])])
  assert.match(now['README.md'], /<!-- waits -->\n\*\*Usually seconds[\s\S]*\| `macos-26` \|[\s\S]*<!-- \/waits -->[\s\S]*<!-- prices -->\n\*\*About US\$119 a month/)
  assert.deepEqual(await mirror(SETS, h.ask, n => ({ ...had, ...now })[n]), {}); assert.throws(() => answerOf('# Another card'), /differently/)
})
test('the run at GitHub: by the clock or by hand, never on a pull request, every action at an exact version', () => {
  for (const name of ['update', 'test']) {
    const y = readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8'), code = y.replace(/#.*$/gm, '')
    assert.doesNotMatch(code, /pull_request|workflow_run|secrets\.|issue/); assert.match(code, /^permissions: \{\}$/m)
    for (const [, uses] of code.matchAll(/uses: (\S+)/g)) assert.match(uses, /^actions\/[\w-]+@[0-9a-f]{40}$/)
    if (name === 'test') assert.doesNotMatch(code, /: write/); else assert.deepEqual(code.match(/\S+: write/g), ['id-token: write', 'contents: write'])
  }
})
test('our own line may stand first and in bold, as the price page has it since 28 December', () => {
  const old = real('prices.md'), line = /^\| \[Roomier\]\((\S+?)\) \(that's us\), Calgary, Canada \| (\S+) \| (\S+) \| (\S+) \| Yes \|$/m
  assert.match(old, line)
  assert.deepEqual(pageOf(old.replace(line, '| **[Roomier]($1)** (us), Calgary, Canada | **$2** | **$3** | **$4** | Yes |')), pageOf(old))
})
test('the January comparison separates the M4 price check, inventory and exchange rate dates', () => {
  const p = said()
  p[PAGES.page] = p[PAGES.page]
    .replace(/^These are .+/, 'Bookingmac and Scaleway rates checked January 1, 2027.\nThe comparison uses public rates and availability from December 30, 2026, with Scaleway’s January 1 rates.')
    .replace(/\(that's us\), Calgary, Canada (.+) Yes \|/, '(publisher), Calgary, Canada $1 **<!--live ours-->Takes orders<!--/live-->** |')
    .replace(/€5\.28 .+? \|  \| €149 \(US\$159\)/, '€6 (US$6.42), [was €5.28](https://www.scaleway.com/) |  | €169 (US$181), was €149')
  const own = pageOf(p[PAGES.page]).rows.find(r => r.company === 'Roomier')
  assert.deepEqual([own.place, own.state], ['Calgary, Canada', 'takes orders'])
  const now = JSON.parse(p[PAGES.now])
  now.companies = now.companies.filter(c => c.currency === 'USD')
  now.us_dollar_rates.day = '2026-12-31'
  const ecb = '<Cube time="2026-12-31"><Cube currency="USD" rate="1.0585"/><Cube currency="GBP" rate="0.833"/></Cube>' + p[PAGES.ecb]
  const from = { page: p[PAGES.page] + "\nEuros and pounds are converted at the European Central Bank's rate from December 24.", now, ours: JSON.parse(p[PAGES.ours]), ecb }
  const rows = priceRows(from), sc = rows.find(r => r.company === 'Scaleway')
  assert.deepEqual([sc.price_day, sc.price_month, sc.price_checked_on, sc.availability_checked_on], [6, 169, '2027-01-01', '2026-12-30'])
  assert.equal(rows.find(r => r.company === 'MacDuty' && r.chip === 'M6').price_checked_on, '2026-12-30')
  const check = () => checkPrices({ rows, files: { 'README.md': '' } }, from, [])
  assert.equal(sc.price_month_usd, 178.89)
  assert.deepEqual(check(), [])
  sc.price_month_usd = 181
  assert.match(check().join(), /Scaleway, M4, in dollars/)
  sc.price_month_usd = 178.89
  from.page = from.page.replace('US$181', 'US$170')
  assert.match(check().join(), /Scaleway, M4, guide estimate/)
})
test('the small table at the top counts everybody but us', async () => {
  const h = house(); await go(h)
  const others = new Set(table(h, 'o/prices', 'prices').filter(x => x.company !== 'Roomier' && x.machine === 'Mac mini' && x.chip === 'M6' && x.memory_gb === 16 && x.price_month_usd !== null && !/\b\d+-month minimum\b/i.test(x.note ?? '')).map(x => x.company)).size
  assert.match(h.sets['o/prices'].files['README.md'], new RegExp(`\\| M6, 16 GB \\| month \\| ${others} \\|`)); assert.match(h.sets['o/prices'].files['README.md'], /is without ours/)
})
test('provider corrections: Bookingmac 24 GB minis, xaweho memory and minimum terms, IPHOST Studios, MacWeb M6, and four pre-tax hosts', () => {
  const p = said(), rows = priceRows({ page: p[PAGES.page], now: JSON.parse(p[PAGES.now]), ours: JSON.parse(p[PAGES.ours]), ecb: p[PAGES.ecb] })
  const b6 = rows.find(x => x.company === 'Bookingmac' && x.chip === 'M6' && x.memory_gb === 24)
  const b4 = rows.find(x => x.company === 'Bookingmac' && x.chip === 'M4' && x.memory_gb === 24)
  assert.equal(b6?.machine, 'Mac mini'); assert.match(b6?.note ?? '', /Plan "M6 Max".*4\.4% \+ US\$0\.30/)
  assert.equal(b4?.machine, 'Mac mini'); assert.match(b4?.note ?? '', /Plan "M4 Max".*4\.4% \+ US\$0\.30/)
  const xaw = Object.fromEntries(rows.filter(x => x.company === 'xaweho').map(x => [`${x.chip}:${x.memory_gb}`, x.note]))
  assert.match(xaw['M1:8'] ?? '', /3-month minimum term/); assert.match(xaw['M4:16'] ?? '', /12-month minimum term/); assert.match(xaw['M4:32'] ?? '', /12-month minimum term/); assert.match(xaw['M4 Pro:64'] ?? '', /12-month minimum term/)
  const iph = Object.fromEntries(rows.filter(x => x.company === 'IPHOST' && x.machine === 'Mac Studio').map(x => [x.chip, x.memory_gb]))
  assert.deepEqual(iph, { 'M4 Max': 36, 'M5 Max': 36, 'M1 Ultra': 64 })
  const mw6 = rows.find(x => x.company === 'MacWeb' && x.chip === 'M6')
  assert.deepEqual([mw6?.availability, mw6?.place], ['takes orders', 'New York, US'])
  for (const name of ['Scaleway', 'MacDuty', 'MacHive', 'My Remote Mac']) {
    for (const r of rows.filter(x => x.company === name)) assert.equal(r.tax, 'before tax', `${name} should be before tax`)
  }
  assert.deepEqual(rows.filter(x => x.memory_gb === null), [])
})
test('live unknown stock and unlisted older chips do not block the price update', async () => {
  const p = said(), now = JSON.parse(p[PAGES.now])
  const juuz = now.companies.find(c => c.name === 'JUUZ')
  juuz.kinds = juuz.kinds.filter(k => k.name.startsWith('M6'))
  juuz.from_us_dollars.month = Math.round(139 / 1 * 1.0695 * 100) / 100
  const login = now.companies.find(c => c.name === 'LoginMini')
  login.state = 'unknown'; for (const k of login.kinds) k.available = null
  p[PAGES.now] = JSON.stringify(now)
  const h = house(p), { faults } = await go(h)
  assert.deepEqual(faults, [])
  const out = table(h, 'o/prices', 'prices')
  assert.equal(out.find(x => x.company === 'JUUZ' && x.chip === 'M4' && x.memory_gb === 16)?.availability, 'none')
  assert.equal(out.find(x => x.company === 'LoginMini' && x.chip === 'M4')?.availability, 'not said')
})
test('a second run on the same UTC day appends a fresh by_runner snapshot', () => {
  const r1 = JSON.parse(real('runners.json')), firstRun = waitRows(r1, { by_runner: [], by_hour: [], by_day: [] })
  const sameRun = waitRows(r1, firstRun)
  assert.equal(sameRun.by_runner.length, firstRun.by_runner.length)
  const r2 = { ...r1, counted_at: new Date(Date.parse(r1.counted_at) + 12 * 3_600_000).toISOString() }
  const secondRun = waitRows(r2, firstRun)
  assert.equal(secondRun.by_runner.length, firstRun.by_runner.length * 2)
})

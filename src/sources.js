/** Everything both sets are made from: pages anybody can open. */
const MAC = 'https://roomier.dev/mac/', MINUTE = 60_000
export const PAGES = { runners: MAC + 'github-macos-runners.json', runnersPage: MAC + 'github-macos-runners.md', page: MAC + 'mac-mini-rental-prices.md', now: MAC + 'available-now.json', ours: 'https://roomier.dev/v1/macs', ecb: 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml' }
async function get(url, ask) {
  const r = await ask(url, { headers: { 'user-agent': 'mac-data (github.com/Meridian-15/mac-data)' }, signal: AbortSignal.timeout(30_000) })
  if (!r.ok) throw new Error(`${url} answers ${r.status}.`)
  return r.text()
}
const minute = iso => Math.floor(Date.parse(iso) / MINUTE)
/** The minute the readable page was counted at: "Counted at 01:00 UTC on December 28, 2026". */
const said = md => { const m = /Counted at (\d\d:\d\d) UTC on (\w+ \d+, \d{4})/.exec(md); return m ? minute(`${m[2]} ${m[1]} UTC`) : null }

/** Our count, as numbers and as the page people read, both of the same five minutes, or the one can't be held against the other. */
export async function waitsFrom(ask, at, rest = ms => new Promise(r => setTimeout(r, ms))) {
  for (let i = 0; ; i++) {
    const [json, md] = await Promise.all([get(PAGES.runners, ask), get(PAGES.runnersPage, ask)]), r = JSON.parse(json)
    if (said(md) === minute(r.counted_at)) {
      if (!(at - Date.parse(r.counted_at) < 30 * MINUTE) || r.github_silent_for_seconds > 1800) throw new Error(`Our count of GitHub's Macs stands still since ${r.counted_at}.`)
      return { r, md }
    }
    if (i === 3) throw new Error(`The page and the numbers of our count don't come from the same minute: ${r.counted_at}.`)
    await rest(20_000)
  }
}
export async function pricesFrom(ask, at) {
  const [page, now, ours, ecb] = await Promise.all([PAGES.page, PAGES.now, PAGES.ours, PAGES.ecb].map(u => get(u, ask))), from = { page, now: JSON.parse(now), ours: JSON.parse(ours), ecb }
  if (!(at - Date.parse(from.now.last_checked_at) < 60 * MINUTE)) throw new Error(`The list of who has a Mac stands still since ${from.now.last_checked_at}.`)
  return from
}

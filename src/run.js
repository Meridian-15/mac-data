import * as check from './check.js'
import { hub, passFor } from './hub.js'
import * as prices from './prices.js'
import { pricesFrom, waitsFrom } from './sources.js'
import * as waits from './waits.js'

export const SETS = { waits: 'roomierdev/github-actions-macos-runner-wait-times', prices: 'roomierdev/cloud-mac-mini-rental-prices' }
const minute = iso => `${new Date(iso).toISOString().slice(0, 16).replace('T', ' ')} UTC`
const held = (wrong, what) => { if (wrong.length) throw new Error(`${wrong.length} thing${wrong.length > 1 ? 's' : ''} didn't hold in ${what}:\n- ${wrong.slice(0, 12).join('\n- ')}`) }
const make = {
  async waits(at, repo, set, ask, rest) {
    const from = await waitsFrom(ask, at, rest), { sha, had } = await set.read(['by_runner', 'by_hour', 'by_day']), made = waits.files(repo, from.r, had)
    held(check.waits(made, from, had), 'the waiting times')
    return { made, sha, says: `Count of ${minute(from.r.counted_at)}` }
  },
  async prices(at, repo, set, ask) {
    const from = await pricesFrom(ask, at), { sha, had } = await set.read(['prices']), made = prices.files(repo, from)
    held(check.prices(made, from, had.prices), 'the prices')
    return { made, sha, says: `Prices of ${minute(from.now.last_checked_at)}` }
  }
}
/**
 * Each set for itself, so that a fault in one doesn't hold up the other. A set gets all of its files in one commit, or none.
 * The pass to write is asked for last, when everything has held. `look`: all of it but the upload.
 */
export async function run(at, { env = {}, ask = fetch, rest, look = false, sets = SETS, hide = () => {} } = {}) {
  const done = [], faults = [], secret = [], keep = v => { secret.push(v); hide(v) }
  for (const [name, repo] of Object.entries(sets)) try {
    const set = hub(repo, ask), { made, sha, says } = await make[name](at, repo, set, ask, rest)
    if (look) { done.push(`${repo}: all right, nothing uploaded. ${says}`); continue }
    const oid = await set.write(made.files, sha, says, await passFor(repo, env, ask, keep))
    for (const [path, text] of Object.entries(made.files)) if (await set.file(path, oid) !== text) throw new Error(`${path} reads differently at Hugging Face than what was sent`)
    done.push(`${repo}: ${says}, ${oid}`)
  } catch (e) { faults.push(`${repo} stays as it was. ${secret.reduce((t, s) => t.replaceAll(s, '(pass)'), String(e?.message ?? e))}`) }
  return { done, faults }
}

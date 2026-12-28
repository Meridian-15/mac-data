// Stands in for our pages, for GitHub's "who is this run" and for Hugging Face. It is as strict as they are: no upload without the right pass, and none on an old state.
import { readFileSync } from 'node:fs'
import { files as prices } from '../src/prices.js'
import { PAGES } from '../src/sources.js'
import { files as waits } from '../src/waits.js'

export const real = n => readFileSync(new URL(`real/${n}`, import.meta.url), 'utf8')
export const said = () => ({ [PAGES.runners]: real('runners.json'), [PAGES.runnersPage]: real('runners.md'), [PAGES.page]: real('prices.md'), [PAGES.now]: real('now.json'), [PAGES.ours]: real('ours.json'), [PAGES.ecb]: real('ecb.xml') })
export const AT = Date.parse(JSON.parse(real('runners.json')).counted_at) + 120_000, SETS = { waits: 'o/waits', prices: 'o/prices' }
export const RUN = { ACTIONS_ID_TOKEN_REQUEST_URL: 'https://run.example/id?api-version=2', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'the-runs-own' }
/** Both sets as they stand after the first upload by hand. */
export function first(sets = SETS) {
  const p = said()
  return { [sets.waits]: { n: 1, files: waits(sets.waits, JSON.parse(p[PAGES.runners]), { by_runner: [], by_hour: [], by_day: [] }).files }, [sets.prices]: { n: 1, files: prices(sets.prices, { page: p[PAGES.page], now: JSON.parse(p[PAGES.now]), ours: JSON.parse(p[PAGES.ours]), ecb: p[PAGES.ecb] }).files } }
}
export function house(pages = said(), sets = first(), { trusted = Object.keys(sets) } = {}) {
  const commits = [], asked = []
  const ask = async (url, init = {}) => {
    const u = new URL(url), p = u.pathname, answer = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }), auth = init.headers?.authorization
    if (u.host === 'run.example') return auth === 'Bearer the-runs-own' && u.searchParams.get('audience') === 'https://huggingface.co' && u.searchParams.has('api-version') ? answer({ value: 'who-i-am' }) : answer('no', 401)
    if (u.host !== 'huggingface.co') return url in pages ? pages[url] === null ? answer('away', 503) : answer(pages[url]) : answer('?', 404)
    if (p === '/oauth/token') {
      const b = JSON.parse(init.body), repo = b.resource?.replace(/^datasets\//, ''); asked.push(b.resource)
      if (b.grant_type !== 'urn:ietf:params:oauth:grant-type:token-exchange' || b.subject_token_type !== 'urn:ietf:params:oauth:token-type:id_token' || !b.resource?.startsWith('datasets/')) return answer({ error: 'invalid_request' }, 400)
      return b.subject_token === 'who-i-am' && trusted.includes(repo) ? answer({ access_token: `pass-for-${repo}`, token_type: 'bearer', expires_in: 3600 }) : answer({ error: 'invalid_grant', seen: b.subject_token }, 400)
    }
    const info = /^\/api\/datasets\/([^/]+\/[^/]+)$/.exec(p), up = /^\/api\/datasets\/([^/]+\/[^/]+)\/commit\/main$/.exec(p), file = /^\/datasets\/([^/]+\/[^/]+)\/resolve\/([^/]+)\/(.+)$/.exec(p)
    if (info && sets[info[1]]) return answer({ sha: `s${sets[info[1]].n}`, siblings: Object.keys(sets[info[1]].files).map(rfilename => ({ rfilename })) })
    if (up) {
      if (auth !== `Bearer pass-for-${up[1]}`) return answer('Unauthorized', 401)
      const [head, ...files] = init.body.split('\n').map(l => JSON.parse(l)), r = sets[up[1]]
      if (head.value.parentCommit !== `s${r.n}`) return answer('changed meanwhile', 412)
      for (const { value } of files) r.files[value.path] = Buffer.from(value.content, value.encoding).toString('utf8')
      commits.push([up[1], files.map(f => f.value.path)]); return answer({ commitOid: `s${++r.n}` })
    }
    if (file && sets[file[1]] && file[3] in sets[file[1]].files) return answer(sets[file[1]].files[file[3]])
    return answer('?', 404)
  }
  return { sets, commits, asked, ask }
}

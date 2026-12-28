import { unjsonl } from './words.js'

/** A data set at Hugging Face. Everybody may read it. To write, a run at GitHub shows who it is and gets a pass for this one set, good for an hour (https://huggingface.co/docs/hub/trusted-publishers). No key is stored anywhere. */
const AT = 'https://huggingface.co', soon = () => AbortSignal.timeout(60_000)
const base64 = text => Buffer.from(text, 'utf8').toString('base64')
async function call(ask, url, init, what) {
  const r = await ask(url, { ...init, signal: soon() })
  if (!r.ok) throw new Error(`${what} answers ${r.status}: ${(await r.text()).slice(0, 300)}`)
  return r
}
export const pathOf = repo => `${AT}/datasets/${repo}`

/** `hide` hears of every pass before anything else does, so that no log shows it. */
export async function passFor(repo, env, ask, hide = () => {}) {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: own } = env
  if (!url || !own) throw new Error('Only a run at GitHub with "id-token: write" can upload. Here, use --look.')
  const { value } = await (await call(ask, `${url}&audience=${encodeURIComponent(AT)}`, { headers: { authorization: `Bearer ${own}` } }, 'GitHub, asked who this run is,')).json(); hide(value)
  const { access_token: pass } = await (await call(ask, `${AT}/oauth/token`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange', subject_token_type: 'urn:ietf:params:oauth:token-type:id_token', subject_token: value, resource: `datasets/${repo}` }) }, `Hugging Face, asked for a pass for ${repo},`)).json(); hide(pass)
  return pass
}

export function hub(repo, ask) {
  const file = async (path, sha) => (await call(ask, `${pathOf(repo)}/resolve/${sha}/${path}`, {}, `${repo}, ${path},`)).text()
  const state = async () => { const { sha, siblings } = await (await call(ask, `${AT}/api/datasets/${repo}`, {}, repo)).json(); return { sha, names: siblings.map(s => s.rfilename) } }
  return {
    file, state,
    /** The rows of these tables as they are online. One that isn't there is a fault: a history never begins anew by itself. */
    async read(tables) {
      const { sha, names } = await state(), gone = tables.filter(t => !names.includes(`data/${t}.jsonl`))
      if (gone.length) throw new Error(`${repo} has no ${gone.join(', ')}. The first files are put there by hand.`)
      return { sha, had: Object.fromEntries(await Promise.all(tables.map(async t => [t, unjsonl(await file(`data/${t}.jsonl`, sha))]))) }
    },
    /** All files in one commit, on the state that was read. Did somebody change the set meanwhile, Hugging Face says no. */
    async write(files, sha, summary, pass) {
      const lines = [{ key: 'header', value: { summary, description: '', parentCommit: sha } }, ...Object.entries(files).map(([path, text]) => ({ key: 'file', value: { path, encoding: 'base64', content: base64(text) } }))]
      return (await (await call(ask, `${AT}/api/datasets/${repo}/commit/main`, { method: 'POST', headers: { authorization: `Bearer ${pass}`, 'content-type': 'application/x-ndjson' }, body: lines.map(l => JSON.stringify(l)).join('\n') }, `Hugging Face, given the files of ${repo},`)).json()).commitOid
    }
  }
}

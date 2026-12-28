import { hub, pathOf } from './hub.js'

/** What stands in this folder: the tables of both sets as they are at Hugging Face, and their first answers in the README. */
const between = (text, name, what) => { const [a, b] = [`<!-- ${name} -->`, `<!-- /${name} -->`], i = text.indexOf(a), j = text.indexOf(b); if (i < 0 || j < i) throw new Error(`The README has no place for ${name}`); return `${text.slice(0, i + a.length)}\n${what}\n${text.slice(j)}` }
/** The answer in bold and the first table of a card. */
export function answerOf(card) {
  const lines = card.split('\n'), i = lines.findIndex(l => l.startsWith('**')), t = lines.findIndex((l, n) => n > i && l.startsWith('|')), end = lines.findIndex((l, n) => n > t && !l.startsWith('|'))
  if (i < 0 || t < 0) throw new Error('A card begins differently than before')
  return `${lines[i]}\n\n${lines.slice(t, end).join('\n')}`
}
/** Gives the files of this folder that differ from what is in it. `had` reads one of them, or gives nothing. */
export async function mirror(sets, ask, had) {
  const now = {}; let readme = had('README.md')
  for (const [name, repo] of Object.entries(sets)) {
    const set = hub(repo, ask), { sha, names } = await set.state(), tables = names.filter(n => /^data\/\w+\.(csv|jsonl)$/.test(n))
    if (!tables.length) throw new Error(`${pathOf(repo)} holds no tables`)
    const [card, ...texts] = await Promise.all(['README.md', ...tables].map(n => set.file(n, sha)))
    tables.forEach((n, i) => { now[`${repo.split('/')[1]}/${n.slice(5)}`] = texts[i] })
    readme = between(readme, name, answerOf(card))
  }
  now['README.md'] = readme
  return Object.fromEntries(Object.entries(now).filter(([n, t]) => had(n) !== t))
}

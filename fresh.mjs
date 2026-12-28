// node fresh.mjs   says how old both data sets are, and ends with 1 when one wasn't updated for 26 hours: a run failed twice, or GitHub's clock stands still. Needs no key.
import { SETS } from './src/run.js'
const HOURS = 26
for (const repo of Object.values(SETS)) try {
  const r = await fetch(`https://huggingface.co/api/datasets/${repo}`, { signal: AbortSignal.timeout(30_000) }); if (!r.ok) throw new Error(`answers ${r.status}`)
  const { lastModified } = await r.json(), old = (Date.now() - Date.parse(lastModified)) / 3_600_000
  console.log(`${old < HOURS ? 'fine' : 'OLD '}  ${repo}: ${old.toFixed(1)} hours`); if (!(old < HOURS)) process.exitCode = 1
} catch (e) { console.log(`?     ${repo}: ${e.message}`); process.exitCode = 1 }

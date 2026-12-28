// node update.mjs          reads the pages, checks, and uploads to both data sets. Only works in a run at GitHub.
// node update.mjs --look   the same without the upload, from anywhere
import { appendFileSync } from 'node:fs'
import { run } from './src/run.js'

const atGitHub = !!process.env.GITHUB_ACTIONS, { done, faults } = await run(Date.now(), { env: process.env, look: process.argv.includes('--look'), hide: v => { if (atGitHub) console.log(`::add-mask::${v}`) } })
for (const d of done) console.log(d)
for (const f of faults) console.error(atGitHub ? `::error title=Not updated::${f.replaceAll('%', '%25').replaceAll('\n', '%0A')}` : f)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, [...faults.map(f => `**Not updated.** ${f}`), ...done].join('\n\n') + '\n')
if (faults.length) process.exitCode = 1

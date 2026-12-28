// node mirror.mjs   brings the tables and the README in this folder to what stands at Hugging Face. Needs no key and uploads nothing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { mirror } from './src/mirror.js'
import { SETS } from './src/run.js'

const here = n => join(import.meta.dirname, n), changed = await mirror(SETS, fetch, n => existsSync(here(n)) ? readFileSync(here(n), 'utf8') : undefined)
for (const [n, text] of Object.entries(changed)) { mkdirSync(dirname(here(n)), { recursive: true }); writeFileSync(here(n), text); console.log(n) }
if (!Object.keys(changed).length) console.log('Nothing is new.')

/** Small things all parts use. */
export const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 : 0
export const whole = (a, b) => `${Math.round(100 * a / b)}%`
export const count = n => n.toLocaleString('en-US')
export const middle = list => { const l = [...list].sort((a, b) => a - b), h = l.length >> 1; return l.length % 2 ? l[h] : (l[h - 1] + l[h]) / 2 }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "28 December 2026", from anything that begins with a date. */
export const day = iso => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
export const weekday = iso => new Date(iso).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
export const clock = iso => `${iso.slice(11, 16)} UTC on ${day(iso)}`
export const usd = v => Math.abs(v - Math.round(v)) < .005 ? `US$${count(Math.round(v))}` : `US$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const cell = v => v === null || v === undefined ? '' : /[",\n\r]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v)
export const csv = rows => [Object.keys(rows[0]), ...rows.map(r => Object.values(r))].map(l => l.map(cell).join(',')).join('\n') + '\n'
export const jsonl = rows => rows.map(r => JSON.stringify(r)).join('\n') + '\n'
export const unjsonl = text => text.split('\n').filter(Boolean).map(l => JSON.parse(l))
/** A table as both of its files. */
export const table = (name, rows) => ({ [`data/${name}.csv`]: csv(rows), [`data/${name}.jsonl`]: jsonl(rows) })

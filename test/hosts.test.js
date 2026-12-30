import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { csv, jsonl, unjsonl } from '../src/words.js'

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8')
const rows = unjsonl(read('cloud-mac-hosts/hosts.jsonl'))
const COLUMNS = [
  'host', 'host_url', 'kind', 'monthly_plan', 'pay_by_minute_or_hour',
  'refunds_unused_month_days', 'refund_policy', 'id_check_upfront', 'id_check_policy',
  'rents_m6', 'xcode_preinstalled', 'ios_simulator_preinstalled', 'browser_desktop',
  'one_command_folder_build_sim', 'day_ends_itself', 'admin_by_default',
  'quote', 'quote_url', 'checked_on', 'notes'
]
const YN = new Set(['yes', 'no'])
const YNS = new Set(['yes', 'no', 'not stated'])
const KINDS = new Set(['dedicated', 'per_minute', 'dedicated_and_shared'])
const REFUND_POLICIES = new Set([
  'prorated_daily_to_card', 'prorated_daily', 'no_refund', 'window_24h', 'window_3d', 'window_7d',
  'window_14d', 'eu_consumer_14d_only', 'credit_only', 'case_by_case', 'pay_as_you_go', 'not stated'
])
const ID_POLICIES = new Set(['required_upfront', 'phone_pin_required', 'conditional', 'none', 'not stated'])

test('hosts.csv and hosts.jsonl match row-for-row and stay sorted alphabetically', () => {
  assert.equal(rows.length, 44)
  assert.equal(read('cloud-mac-hosts/hosts.csv'), csv(rows))
  assert.equal(read('cloud-mac-hosts/hosts.jsonl'), jsonl(rows))
  const names = rows.map(r => r.host)
  assert.equal(new Set(names.map(n => n.toLowerCase())).size, rows.length, 'duplicate host')
  const sorted = [...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase(), 'en'))
  assert.deepEqual(names, sorted)
})

test('every host row has valid machine-readable enums, URLs, quotes, and check dates', () => {
  for (const r of rows) {
    assert.deepEqual(Object.keys(r), COLUMNS, r.host)
    assert.match(r.host_url, /^https:\/\//, r.host)
    assert.match(r.quote_url, /^https:\/\//, r.host)
    assert.ok(r.quote.trim().length >= 20, `${r.host}: quote too short`)
    assert.match(r.checked_on, /^\d{4}-\d{2}-\d{2}$/, r.host)
    assert.ok(KINDS.has(r.kind), `${r.host}: bad kind ${r.kind}`)
    assert.ok(YN.has(r.monthly_plan), `${r.host}: bad monthly_plan ${r.monthly_plan}`)
    assert.ok(YN.has(r.pay_by_minute_or_hour), `${r.host}: bad pay_by_minute_or_hour ${r.pay_by_minute_or_hour}`)
    for (const col of [
      'refunds_unused_month_days', 'id_check_upfront', 'rents_m6', 'xcode_preinstalled',
      'ios_simulator_preinstalled', 'browser_desktop', 'one_command_folder_build_sim',
      'day_ends_itself', 'admin_by_default'
    ]) {
      assert.ok(YNS.has(r[col]), `${r.host}: ${col} has invalid value "${r[col]}"`)
    }
    assert.ok(REFUND_POLICIES.has(r.refund_policy), `${r.host}: bad refund_policy ${r.refund_policy}`)
    assert.ok(ID_POLICIES.has(r.id_check_policy), `${r.host}: bad id_check_policy ${r.id_check_policy}`)
    assert.doesNotMatch(JSON.stringify(r), /\u2014|undefined|NaN/, r.host)
  }
})

test('Roomier is included and judged by the same rules as every other host', () => {
  const ours = rows.find(r => r.host === 'Roomier')
  assert.ok(ours)
  assert.equal(ours.admin_by_default, 'no')
  assert.equal(ours.refunds_unused_month_days, 'yes')
  assert.equal(ours.id_check_upfront, 'no')
  assert.match(ours.notes, /standard user by default/i)
  assert.match(ours.notes, /no public IP/i)
  assert.match(ours.notes, /Calgary only/i)
  assert.match(ours.notes, /16 GB M6 only/i)
  assert.doesNotMatch(ours.notes, /cards only/i)
  assert.doesNotMatch(JSON.stringify(ours), /\bvirtual\b|\bVM\b/i)
})

test('every column in hosts.csv is explained in both READMEs', () => {
  for (const file of ['README.md', 'cloud-mac-hosts/README.md']) {
    const text = read(file)
    for (const col of COLUMNS) assert.ok(text.includes(`\`${col}\``), `${file} is missing column ${col}`)
    assert.match(text, /hello@roomier\.dev/)
    assert.match(text, /Roomier/)
    assert.doesNotMatch(text, /\u2014/)
  }
})

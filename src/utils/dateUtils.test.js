import test from 'node:test'
import assert from 'node:assert/strict'
import { formatBillDate, getLocalDateKey, parseBillDate } from './dateUtils.js'

test('legacy en-IN dates are read as day/month/year rather than implementation-dependent dates', () => {
  assert.equal(getLocalDateKey('4/12/2026, 4:54:00 pm'), '2026-12-04')
  assert.equal(parseBillDate('4/12/2026, 4:54:00 pm').getHours(), 16)
})

test('ISO timestamps use the current local calendar date and invalid values are ignored', () => {
  const timestamp = new Date(2026, 11, 4, 10, 30).toISOString()
  assert.equal(getLocalDateKey(timestamp), '2026-12-04')
  assert.equal(getLocalDateKey('not a date'), '')
  assert.equal(formatBillDate('not a date'), 'not a date')
})

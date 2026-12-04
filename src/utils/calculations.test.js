import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateBill, calculateProductTotal, calculateTodaySales } from './calculations.js'

test('decimal product quantities and prices produce accurate rounded totals', () => {
  assert.equal(calculateProductTotal('0.1', '19.9'), 1.99)
  assert.deepEqual(calculateBill([
    { quantity: '0.1', price: '19.9' },
    { quantity: '2', price: '5.25' },
  ], 1), {
    subtotal: 12.49,
    discount: 1,
    grandTotal: 11.49,
    totalQuantity: 2.1,
  })
})

test('today sales excludes older and invalid bills and counts each bill only once', () => {
  const today = new Date(2026, 11, 4, 10, 30)
  const todayTimestamp = today.toISOString()
  const yesterdayTimestamp = new Date(2026, 11, 3, 10, 30).toISOString()
  const bills = [
    { id: 'today', createdAt: todayTimestamp, grandTotal: 125.5 },
    { id: 'today', createdAt: todayTimestamp, grandTotal: 125.5 },
    { id: 'yesterday', createdAt: yesterdayTimestamp, grandTotal: 900 },
    { id: 'invalid', createdAt: 'not a date', grandTotal: 75 },
    { id: 'bad-total', createdAt: todayTimestamp, grandTotal: 'invalid' },
  ]

  assert.equal(calculateTodaySales(bills, today), 125.5)
  assert.equal(calculateTodaySales([
    { id: 'today', createdAt: todayTimestamp, grandTotal: 200 },
  ], today), 200)
})

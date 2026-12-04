import test from 'node:test'
import assert from 'node:assert/strict'
import { deleteBill, getBills, saveBill, subscribeToBills } from './storageService.js'

test('saving an existing bill replaces it and changes notify subscribers', (context) => {
  const store = new Map()
  const listeners = new Map()
  globalThis.localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  }
  globalThis.window = {
    addEventListener: (type, listener) => {
      const current = listeners.get(type) || new Set()
      current.add(listener)
      listeners.set(type, current)
    },
    removeEventListener: (type, listener) => listeners.get(type)?.delete(listener),
    dispatchEvent: (event) => {
      listeners.get(event.type)?.forEach((listener) => listener(event))
    },
  }
  context.after(() => {
    delete globalThis.localStorage
    delete globalThis.window
  })

  let notifications = 0
  const unsubscribe = subscribeToBills(() => { notifications += 1 })
  saveBill({ id: 'one', grandTotal: 10 })
  saveBill({ id: 'one', grandTotal: 20 })

  assert.equal(notifications, 2)
  assert.deepEqual(getBills(), [{ id: 'one', grandTotal: 20 }])

  saveBill({ id: 'two', grandTotal: 5 })
  deleteBill('one')
  assert.deepEqual(getBills(), [{ id: 'two', grandTotal: 5 }])
  assert.equal(notifications, 4)
  unsubscribe()
})

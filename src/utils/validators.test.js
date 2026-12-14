import test from 'node:test'
import assert from 'node:assert/strict'
import { validateCustomer, validateProducts, validateSettings } from './validators.js'

test('customer validation requires a trimmed name and exactly ten numeric digits', () => {
  assert.equal(validateCustomer({ name: '   ', mobile: '1234567890' }).name, 'Customer name is required.')
  assert.equal(validateCustomer({ name: 'Mary-Jane O’Neil', mobile: '1234567890' }).mobile, undefined)
  assert.ok(validateCustomer({ name: 'Customer', mobile: '123456789' }).mobile)
  assert.ok(validateCustomer({ name: 'Customer', mobile: '12345678901' }).mobile)
  assert.ok(validateCustomer({ name: 'Customer', mobile: '12345 6789' }).mobile)
  assert.ok(validateCustomer({ name: 'Customer', mobile: ' 1234567890 ' }).mobile)
})

test('shop settings require a name, ten-digit mobile, and non-empty address', () => {
  const missing = validateSettings({ shopName: '  ', shopMobile: '', shopAddress: ' \n ' })
  assert.ok(missing.shopName)
  assert.ok(missing.shopMobile)
  assert.ok(missing.shopAddress)

  assert.equal(validateSettings({
    shopName: 'Corner Shop & Sons',
    shopMobile: '9876543210',
    shopAddress: 'Line one\nLine two',
  }).shopMobile, undefined)
  assert.ok(validateSettings({
    shopName: 'Corner Shop',
    shopMobile: '+91 9876543210',
    shopAddress: 'Address',
  }).shopMobile)
  assert.ok(validateSettings({
    shopName: 'Corner Shop',
    shopMobile: ' 9876543210',
    shopAddress: 'Address',
  }).shopMobile)
})

test('product validation accepts decimal quantities and rejects invalid quantities and prices', () => {
  assert.deepEqual(validateProducts([{ id: 'one', name: 'Rice', quantity: '0.1', price: '12.5' }]), {})
  assert.ok(validateProducts([{ id: 'one', name: 'Rice', quantity: '-1', price: '12.5' }])['quantity-one'])
  assert.ok(validateProducts([{ id: 'one', name: 'Rice', quantity: '1', price: 'NaN' }])['price-one'])
  assert.equal(validateProducts([{ id: 'zero', name: 'Rice', quantity: '0', price: '12.5' }])['quantity-zero'],
    'Quantity cannot be zero or negative.')
  assert.ok(validateProducts([{ id: 'empty', name: 'Rice', quantity: '', price: '12.5' }])['quantity-empty'])
})

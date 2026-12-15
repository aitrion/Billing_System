import { getLocalDateKey } from './dateUtils.js'

export function roundMoney(value) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

export function calculateTodaySales(bills, currentDate = new Date()) {
  const todayKey = getLocalDateKey(currentDate)
  const seenBills = new Set()
  const sales = (bills || []).reduce((sum, bill) => {
    if (getLocalDateKey(bill.createdAt) !== todayKey) return sum

    const identity = bill.id || bill.invoiceNumber
    if (identity && seenBills.has(identity)) return sum
    if (identity) seenBills.add(identity)

    const total = Number(bill.grandTotal)
    return sum + (Number.isFinite(total) ? total : 0)
  }, 0)

  return roundMoney(sales)
}

export function calculateProductTotal(quantity, price) {
  const safeQuantity = Math.max(0, Number(quantity) || 0);
  const safePrice = Math.max(0, Number(price) || 0);
  return roundMoney(safeQuantity * safePrice);
}

export function calculateBill(products, discount = 0, discountType = 'fixed') {
  const subtotal = roundMoney(products.reduce((sum, product) => {
    return sum + calculateProductTotal(product.quantity, product.price);
  }, 0));
  const safeDiscountValue = Math.max(0, roundMoney(discount));
  const safeDiscount = discountType === 'percentage'
    ? roundMoney(subtotal * Math.min(safeDiscountValue, 100) / 100)
    : Math.min(safeDiscountValue, subtotal);

  return {
    subtotal,
    discount: safeDiscount,
    grandTotal: roundMoney(subtotal - safeDiscount),
    totalQuantity: roundMoney(products.reduce((sum, product) => sum + (Number(product.quantity) || 0), 0)),
  };
}

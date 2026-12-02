export function generateInvoiceNumber(bills) {
  const year = new Date().getFullYear();
  const usedNumbers = new Set((bills || []).map((bill) => bill.invoiceNumber));
  let sequence = 1;

  while (usedNumbers.has(`BILL-${year}-${String(sequence).padStart(4, '0')}`)) {
    sequence += 1;
  }

  return `BILL-${year}-${String(sequence).padStart(4, '0')}`;
}

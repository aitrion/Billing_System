const BILL_KEY = 'billing_system_bills';
const SETTINGS_KEY = 'billing_system_settings';

export const defaultSettings = {
  shopName: 'My Shop',
  shopAddress: '',
  shopMobile: '',
  shopEmail: '',
  gstNumber: '',
  shopLogo: '',
};

function notifyBillsChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('billing:bills-changed'));
  }
}

export function subscribeToBills(listener) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('billing:bills-changed', listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener('billing:bills-changed', listener);
    window.removeEventListener('storage', listener);
  };
}

export function getBills() {
  try {
    return JSON.parse(localStorage.getItem(BILL_KEY)) || [];
  } catch {
    return [];
  }
}

export function saveBill(bill) {
  const bills = getBills();
  localStorage.setItem(BILL_KEY, JSON.stringify([bill, ...bills.filter((item) => item.id !== bill.id)]));
  notifyBillsChanged();
}

export function deleteBill(id) {
  localStorage.setItem(BILL_KEY, JSON.stringify(getBills().filter((bill) => bill.id !== id)));
  notifyBillsChanged();
}

export function getSettings() {
  try {
    return { ...defaultSettings, ...(JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}) };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

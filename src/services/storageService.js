const BILL_KEY = 'billing_system_bills';
const SETTINGS_KEY = 'billing_system_settings';

export const defaultSettings = {
  shopName: 'My Shop',
  shopAddress: 'Enter shop address',
  shopMobile: 'Enter shop mobile number',
  shopEmail: '',
  gstNumber: '',
  shopLogo: '',
};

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
}

export function deleteBill(id) {
  localStorage.setItem(BILL_KEY, JSON.stringify(getBills().filter((bill) => bill.id !== id)));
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

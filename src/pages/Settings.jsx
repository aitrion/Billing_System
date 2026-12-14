import { Save } from 'lucide-react';
import { useState } from 'react';
import Input from '../components/common/Input';
import { getSettings, saveSettings } from '../services/storageService';
import { validateSettings } from '../utils/validators';

export default function Settings() {
  const [settings, setSettings] = useState(getSettings);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');

  const update = (event) => {
    const { name, value } = event.target;
    setSettings((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setSaved(false);
    setSaveError('');
  };
  const submit = (event) => {
    event.preventDefault();
    const nextErrors = validateSettings(settings);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const normalizedSettings = {
      ...settings,
      shopName: settings.shopName.trim(),
      shopMobile: settings.shopMobile.trim(),
      shopAddress: settings.shopAddress.trim(),
      shopLogo: settings.shopLogo?.trim() || '',
    };

    try {
      saveSettings(normalizedSettings);
      setSettings(normalizedSettings);
      setSaved(true);
    } catch (error) {
      setSaveError(`Settings could not be saved: ${error.message}`);
    }
  };

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Configuration</p><h1>Shop Settings</h1></div></header>
      <form className="card settings-form" onSubmit={submit}>
        <div className="form-grid">
          <Input label="Shop Name *" name="shopName" value={settings.shopName} onChange={update} error={errors.shopName} />
          <Input label="Shop Mobile *" name="shopMobile" type="tel" inputMode="numeric" value={settings.shopMobile} onChange={update} error={errors.shopMobile} />
          <label className="field"><span>Shop Address *</span><textarea name="shopAddress" value={settings.shopAddress} onChange={update} aria-invalid={Boolean(errors.shopAddress)} aria-describedby={errors.shopAddress ? 'shopAddress-error' : undefined} />{errors.shopAddress && <span id="shopAddress-error" className="field-error">{errors.shopAddress}</span>}</label>
          <Input label="Shop Email" name="shopEmail" type="email" value={settings.shopEmail} onChange={update} />
          <Input label="GST Number" name="gstNumber" value={settings.gstNumber} onChange={update} />
          <Input label="Logo URL" name="shopLogo" value={settings.shopLogo} onChange={update} placeholder="Optional image URL" />
        </div>
        <div className="form-actions"><button className="button button-primary" type="submit"><Save size={18} /> Save Settings</button>{saved && <span className="success-message" role="status">Settings saved successfully.</span>}{saveError && <span className="field-error" role="alert">{saveError}</span>}</div>
      </form>
    </div>
  )
}

import { Save } from 'lucide-react';
import { useState } from 'react';
import Input from '../components/common/Input';
import { getSettings, saveSettings } from '../services/storageService';

export default function Settings() {
  const [settings, setSettings] = useState(getSettings);
  const [saved, setSaved] = useState(false);

  const update = (event) => setSettings((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = (event) => {
    event.preventDefault();
    saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div>
      <header className="page-header"><div><p className="eyebrow">Configuration</p><h1>Shop Settings</h1></div></header>
      <form className="card settings-form" onSubmit={submit}>
        <div className="form-grid">
          <Input label="Shop Name" name="shopName" value={settings.shopName} onChange={update} required />
          <Input label="Shop Mobile" name="shopMobile" value={settings.shopMobile} onChange={update} />
          <label className="field"><span>Shop Address</span><textarea name="shopAddress" value={settings.shopAddress} onChange={update} /></label>
          <Input label="Shop Email" name="shopEmail" type="email" value={settings.shopEmail} onChange={update} />
          <Input label="GST Number" name="gstNumber" value={settings.gstNumber} onChange={update} />
          <Input label="Logo URL" name="shopLogo" value={settings.shopLogo} onChange={update} placeholder="Optional image URL" />
        </div>
        <div className="form-actions"><button className="button button-primary" type="submit"><Save size={18} /> Save Settings</button>{saved && <span className="success-message">Settings saved successfully.</span>}</div>
      </form>
    </div>
  )
}

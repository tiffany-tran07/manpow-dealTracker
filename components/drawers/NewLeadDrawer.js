import { useState } from 'react';
import { INVESTOR_NAMES } from '@/lib/demo-data.js';
import { hasContactInfo } from '@/lib/logic.js';
import { Button } from '../ui.js';
import Drawer from './Drawer.js';

export default function NewLeadDrawer({ onClose, onCreate }) {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const needsContact = !hasContactInfo(phone, email);
  const submit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onCreate({
      homeowner: data.get('homeowner'),
      homeownerPhone: data.get('homeownerPhone'),
      homeownerEmail: data.get('homeownerEmail'),
      address: data.get('address'),
      city: data.get('city'),
      state: data.get('state'),
      investor: data.get('investor') || null,
      nextStepDate: data.get('nextStepDate') || null
    });
  };
  return (
    <Drawer title="New lead" subtitle="The homeowner name is required." onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>Homeowner name<input name="homeowner" required placeholder="Alex Morgan" /></label>
          <label>Phone<input name="homeownerPhone" type="tel" placeholder="Optional" value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
          <label>Email<input name="homeownerEmail" type="email" placeholder="Optional" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>Address<input name="address" placeholder="123 Main St" /></label>
          <label>City<input name="city" placeholder="Dallas" /></label>
          <label>State<input name="state" defaultValue="TX" /></label>
          <label>Next step date<input name="nextStepDate" type="date" /></label>
          <label>
            Investor
            <select name="investor">
              <option value="">No investor yet</option>
              {INVESTOR_NAMES.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        </div>
        {needsContact && (
          <p className="contact-prompt"><span className="need-dot" aria-hidden="true" />No phone or email.</p>
        )}
        <div className="form-actions"><Button type="submit">Create lead</Button></div>
      </form>
    </Drawer>
  );
}

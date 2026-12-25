import { INVESTOR_NAMES } from '@/lib/demo-data.js';
import { Button } from '../ui.js';
import Drawer from './Drawer.js';

export default function NewLeadDrawer({ onClose, onCreate }) {
  const submit = (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onCreate({
      homeowner: data.get('homeowner'),
      address: data.get('address'),
      city: data.get('city'),
      state: data.get('state'),
      investor: data.get('investor') || null,
      nextStepDate: data.get('nextStepDate') || null
    });
  };
  return (
    <Drawer eyebrow="New lead" title="Add a deal" subtitle="Start with just a homeowner name or address. Add the rest later." onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>Homeowner name<input name="homeowner" required placeholder="Alex Morgan" /></label>
          <label>Address<input name="address" placeholder="123 Main St" /></label>
          <label>City<input name="city" placeholder="Dallas" /></label>
          <label>State<input name="state" defaultValue="TX" /></label>
          <label>Next step date<input name="nextStepDate" type="date" /></label>
          <label>
            Investor
            <select name="investor">
              <option value="">Looking for investor</option>
              {INVESTOR_NAMES.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        </div>
        <div className="form-actions"><Button type="submit">Create lead</Button></div>
      </form>
    </Drawer>
  );
}

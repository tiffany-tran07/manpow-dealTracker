// Demo accounts and synthetic contacts. Used to seed the database and to fill
// the demo account switcher and investor picker in the UI.

export const USERS = [
  { id: 'daniel', name: 'Daniel', role: 'Agent', initials: 'D', email: 'daniel@porchlight.demo' },
  { id: 'ida', name: 'Ida', role: 'Agent', initials: 'I', email: 'ida@porchlight.demo' },
  { id: 'priya', name: 'Priya', role: 'Manager', initials: 'P', email: 'priya@porchlight.demo' }
];

// Demo-only sign-in passwords. They are published in the README and on the
// login screen, and only their hashes are stored in the database.
export const DEMO_PASSWORDS = {
  daniel: 'porchlight-daniel',
  ida: 'porchlight-ida',
  priya: 'porchlight-priya'
};

export const AGENTS = USERS.filter((user) => user.role === 'Agent');

export const userByName = (name) => USERS.find((user) => user.name === name);

export const HOMEOWNER_NAMES = ['Marcus Bell', 'Elena Torres', 'James Whitaker', 'Nina Patel', 'Robert Hayes', 'Tanya Brooks', 'Avery Morgan', 'Luis Ramirez', 'Grace Kim', 'Derrick Cole', 'Maya Thompson', 'Oliver Grant'];

export const INVESTOR_NAMES = ['Northstar Holdings', 'Cedar Street Capital', 'Juniper Partners', 'Westline Investments', 'Oak & Main LLC'];

// Stage for each seeded property, in data/properties.json order.
export const SEEDED_STAGES = [
  'New lead', 'New lead', 'New lead', 'New lead',
  'Evaluating', 'Evaluating', 'Evaluating', 'Evaluating', 'Evaluating',
  'Offer made', 'Offer made', 'Offer made', 'Offer made',
  'Negotiating', 'Negotiating', 'Negotiating', 'Negotiating',
  'Under contract', 'Under contract', 'Under contract', 'Under contract', 'Under contract',
  'Closed', 'Closed', 'Closed', 'Closed',
  'Fell through', 'Fell through',
  'New lead', 'Evaluating'
];

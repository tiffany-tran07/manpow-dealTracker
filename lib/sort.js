import { dealValue } from './logic.js';

// Sort choices for every searchable list. 'default' keeps the list's own order.
const byText = (get) => (a, b) => String(get(a)).localeCompare(String(get(b)));
// Missing dates go last.
const byDate = (key) => (a, b) => String(a[key] || '9999').localeCompare(String(b[key] || '9999'));

export const DEAL_SORTS = [
  ['default', 'Default order'],
  ['name', 'Homeowner A–Z', byText((deal) => deal.homeowner)],
  ['due', 'Due date, soonest', byDate('nextStepDate')],
  ['closing', 'Closing date, soonest', byDate('closingDate')],
  ['newest', 'Newest first', (a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))],
  ['value-high', 'Value, high to low', (a, b) => dealValue(b) - dealValue(a)],
  ['value-low', 'Value, low to high', (a, b) => dealValue(a) - dealValue(b)]
];

export const HOME_SORTS = [
  ['default', 'Default order'],
  ['address', 'Address A–Z', byText((home) => home.address)],
  ['city', 'City A–Z', byText((home) => home.city)],
  ['price-high', 'Price, high to low', (a, b) => b.list_price - a.list_price],
  ['price-low', 'Price, low to high', (a, b) => a.list_price - b.list_price],
  ['beds', 'Most bedrooms', (a, b) => b.beds - a.beds]
];

export function sortBy(items, options, key) {
  const compare = options.find(([value]) => value === key)?.[2];
  return compare ? [...items].sort(compare) : items;
}

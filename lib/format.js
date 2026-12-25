// Date and money helpers shared by the UI, the API, and the rules.
// Dates are plain 'YYYY-MM-DD' strings in the user's local time zone.

export function localDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const toDate = (value) => new Date(`${value}T00:00:00`);

export function addDays(date, amount) {
  const value = toDate(date);
  value.setDate(value.getDate() + amount);
  return localDate(value);
}

export function daysBetween(start, end) {
  return Math.floor((toDate(end) - toDate(start)) / 86400000);
}

export function shortDate(value) {
  return value ? toDate(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'No date';
}

export function longWeekday(value) {
  return toDate(value).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export function formatCurrency(value) {
  return currency.format(value || 0);
}

export function plural(count, word, pluralWord = `${word}s`) {
  return count === 1 ? word : pluralWord;
}

import { useState } from 'react';
import properties from '@/data/properties.json';
import { formatCurrency } from '@/lib/format.js';
import { EmptyState, PageHead, SearchInput, SortSelect } from '../ui.js';
import { HOME_SORTS, sortBy } from '@/lib/sort.js';

const TYPES = [...new Set(properties.map((home) => home.property_type))].sort();
const CITIES = [...new Set(properties.map((home) => home.city))].sort();

// Every property from the seed list, linked to a visible deal when there is one.
export default function HomesView({ deals, onOpen }) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [city, setCity] = useState('all');
  const [sort, setSort] = useState('default');
  const needle = search.toLowerCase();
  const matching = properties.filter((home) =>
    (type === 'all' || home.property_type === type)
    && (city === 'all' || home.city === city)
    && (!needle || `${home.address} ${home.city} ${home.state} ${home.zip}`.toLowerCase().includes(needle)));
  const visible = sortBy(matching, HOME_SORTS, sort);

  return (
    <>
      <PageHead kicker="Homes" title="Properties" sub={`${visible.length} ${visible.length === 1 ? 'home' : 'homes'} · linked to your deals`} />
      <div className="home-filters">
        <SearchInput value={search} onChange={setSearch} label="Search homes" placeholder="Search address or city" />
        <SortSelect options={HOME_SORTS} value={sort} onChange={setSort} />
        <label>Type<select value={type} onChange={(event) => setType(event.target.value)}><option value="all">All types</option>{TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>City<select value={city} onChange={(event) => setCity(event.target.value)}><option value="all">All cities</option>{CITIES.map((item) => <option key={item}>{item}</option>)}</select></label>
      </div>
      <div className="homes-list">
        <div className="homes-head"><span>Property</span><span>Type</span><span>List price</span><span>Linked deal</span></div>
        {visible.map((home) => {
          const linked = deals.find((deal) => deal.propertyId === home.id);
          return (
            <div className="home-row" key={home.id}>
              <div><strong>{home.address}</strong><small>{home.city}, {home.state} {home.zip}</small></div>
              <span>{home.property_type} · {home.beds} bd</span>
              <span>{formatCurrency(home.list_price)}</span>
              {linked
                ? <button className="home-link" onClick={() => onOpen(linked.id)}>{linked.homeowner} · {linked.stage}</button>
                : <span className="no-link">No visible deal</span>}
            </div>
          );
        })}
        {!visible.length && <EmptyState>No homes match those filters.</EmptyState>}
      </div>
    </>
  );
}

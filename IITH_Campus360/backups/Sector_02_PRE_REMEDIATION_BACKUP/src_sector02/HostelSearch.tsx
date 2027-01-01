import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  SECTOR_02_BUILDINGS,
  SECTOR_02_CIRCLE,
  SECTOR_02_HCU,
  SECTOR_02_POIS,
} from './sector02Data';

type FilterCat = 'all' | 'new' | 'old' | 'girls' | 'dining' | 'amenities';

interface SearchItem {
  id: string;
  name: string;
  sub: string;
  cat: FilterCat;
  status: string;
}

export function HostelSearch({
  onSelect,
}: {
  onSelect: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<FilterCat>('all');

  const items = useMemo<SearchItem[]>(() => {
    const out: SearchItem[] = [];
    for (const b of SECTOR_02_BUILDINGS) {
      let c: FilterCat = 'old';
      if (b.cluster === 'new_hostels') c = 'new';
      else if (b.cluster === 'old_girls_hostels') c = 'girls';
      else if (b.cluster === 'mess_a' || b.cluster === 'mess_b') c = 'dining';
      else if (b.category === 'Amenity') c = 'amenities';
      out.push({
        id: b.id,
        name: b.name,
        sub: `${b.floors}F · ${b.category}`,
        cat: c,
        status: b.status,
      });
    }
    out.push({
      id: SECTOR_02_HCU.id,
      name: SECTOR_02_HCU.name,
      sub: 'Office · Near Kautilya',
      cat: 'amenities',
      status: SECTOR_02_HCU.status,
    });
    out.push({
      id: SECTOR_02_CIRCLE.id,
      name: SECTOR_02_CIRCLE.name,
      sub: 'Transit Roundabout',
      cat: 'amenities',
      status: SECTOR_02_CIRCLE.status,
    });
    for (const p of SECTOR_02_POIS) {
      out.push({
        id: p.id,
        name: p.name,
        sub: p.kind.toUpperCase(),
        cat: p.kind === 'food' || p.kind === 'cafe' || p.kind === 'canteen' ? 'dining' : 'amenities',
        status: p.status,
      });
    }
    return out;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (cat !== 'all' && item.cat !== cat) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q);
    });
  }, [items, query, cat]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/15 bg-[#101720]/92 hover:bg-[#1a2431] text-[11px] font-medium text-slate-200 transition-colors"
      >
        <Search className="w-3.5 h-3.5 text-amber-300" />
        Find Hostel
      </button>
    );
  }

  const tabs: { id: FilterCat; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'new', label: 'New' },
    { id: 'old', label: 'Old' },
    { id: 'girls', label: 'Girls' },
    { id: 'dining', label: 'Mess/Food' },
    { id: 'amenities', label: 'Hub/POI' },
  ];

  return (
    <div className="w-[270px] sm:w-[300px] rounded-lg border border-white/15 bg-[#0e151e]/96 text-slate-100 shadow-2xl overflow-hidden">
      <div className="flex items-center gap-2 px-2.5 py-2 border-b border-white/10">
        <Search className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search hostel, mess, HCU, POI..."
          autoFocus
          className="flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
        />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="p-0.5 text-slate-400 hover:text-white"
          aria-label="Close search"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="flex flex-wrap gap-1 px-2 py-1.5 border-b border-white/10">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setCat(t.id)}
            className={`px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors ${
              cat === t.id
                ? 'bg-amber-400/20 text-amber-200 border border-amber-400/50'
                : 'text-slate-300 hover:bg-white/5 border border-transparent'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="max-h-60 overflow-y-auto divide-y divide-white/5">
        {filtered.length === 0 ? (
          <div className="px-3 py-4 text-[11px] text-slate-400 text-center">No matches</div>
        ) : (
          filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-2 hover:bg-white/8 transition-colors flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-medium truncate">{item.name}</div>
                <div className="text-[10px] text-slate-400 truncate">{item.sub}</div>
              </div>
              {item.status !== 'VERIFIED' && (
                <span className="shrink-0 text-[9px] px-1 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                  {item.status === 'PENDING_VERIFICATION' ? 'PEND' : 'PART'}
                </span>
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

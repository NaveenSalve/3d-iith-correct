import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { SECTOR_03_LOCATIONS } from './sector03Data';

export function Sector03Search({ onSelect }: { onSelect: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SECTOR_03_LOCATIONS.slice(0, 8);
    return SECTOR_03_LOCATIONS.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.shortName.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q)
    ).slice(0, 10);
  }, [query]);

  return (
    <div className="relative w-52 sm:w-60">
      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0e151e]/92 border border-white/15">
        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          placeholder="Search SNCC, TiHAN, TRP..."
          className="w-full bg-transparent text-[11px] text-white placeholder:text-slate-400 outline-none"
        />
      </div>
      {open && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 rounded-lg bg-[#0e151e]/96 border border-white/15 max-h-56 overflow-y-auto z-40">
          {results.map((r) => (
            <button
              key={r.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(r.id);
                setQuery(r.shortName);
                setOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 hover:bg-white/10 border-b border-white/5 last:border-none"
            >
              <div className="text-[11px] font-medium text-white truncate">{r.name}</div>
              <div className="text-[10px] text-slate-400 flex items-center justify-between">
                <span>{r.category.replace(/_/g, ' ')}</span>
                <span className={r.restricted ? 'text-amber-300' : 'text-emerald-300'}>
                  {r.restricted ? 'RESTRICTED' : r.verificationStatus}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

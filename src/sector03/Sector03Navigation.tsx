import { Navigation, AlertTriangle } from 'lucide-react';
import { getNavigableSector03Destinations } from './sector03Data';
import type { RouteResult } from './types';

export function Sector03Navigation({
  routeFrom,
  routeTo,
  onChangeFrom,
  onChangeTo,
  onRoute,
  onClear,
  activeRoute,
  routeError,
}: {
  routeFrom: string;
  routeTo: string;
  onChangeFrom: (id: string) => void;
  onChangeTo: (id: string) => void;
  onRoute: () => void;
  onClear: () => void;
  activeRoute: RouteResult | null;
  routeError: string | null;
}) {
  const options = getNavigableSector03Destinations();

  return (
    <div className="flex flex-col gap-2 text-[11px]">
      <div className="flex flex-wrap items-center gap-1.5">
        <select
          value={routeFrom}
          onChange={(e) => onChangeFrom(e.target.value)}
          className="bg-[#18212c] border border-white/15 rounded px-2 py-1 text-white max-w-[180px]"
        >
          {options.map((o) => (
            <option key={`from-${o.id}`} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="text-slate-400">→</span>
        <select
          value={routeTo}
          onChange={(e) => onChangeTo(e.target.value)}
          className="bg-[#18212c] border border-white/15 rounded px-2 py-1 text-white max-w-[180px]"
        >
          {options.map((o) => (
            <option key={`to-${o.id}`} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onRoute}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition-colors"
        >
          <Navigation className="w-3 h-3" />
          Route
        </button>
        {(activeRoute || routeError) && (
          <button
            type="button"
            onClick={onClear}
            className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-slate-200 transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {routeError && (
        <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded bg-red-950/75 border border-red-500/45 text-red-100 text-[10px]">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-300" />
          <span>{routeError}</span>
        </div>
      )}

      {activeRoute && (
        <div className="px-2.5 py-1.5 rounded bg-[#14202b] border border-emerald-500/35 text-slate-100">
          <div className="flex items-center justify-between text-[10px] text-emerald-300 font-semibold mb-1">
            <span>
              {activeRoute.distanceM} m · ~{activeRoute.estimatedMinutes} min walk
            </span>
            <span>Public exterior path</span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-slate-200 max-h-12 overflow-y-auto">
            {activeRoute.turnByTurn.map((s, idx) => (
              <span key={idx}>
                {idx + 1}. {s.instruction}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

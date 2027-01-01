import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  FileCheck2,
  Layers,
  Navigation,
  Route,
  Sun,
  Sunset,
  Moon,
  X,
} from 'lucide-react';
import {
  getNavigableDestinations,
  getSuggestedRoutes,
  SECTOR_02_CAMERA_PRESETS,
} from './sector02Data';
import type { RouteResult, Sector02LayerState, TimeOfDay } from './types';

type DockTab = 'views' | 'route' | 'layers';

export function HostelNavigation({
  activePreset,
  onSelectPreset,
  timeOfDay,
  onSetTimeOfDay,
  layers,
  onToggleLayer,
  routeFrom,
  routeTo,
  onSetRouteFrom,
  onSetRouteTo,
  onRunRoute,
  onClearRoute,
  activeRoute,
  routeError,
  onCapturePng,
  onExportGlb,
  exportingGlb,
  onOpenAudit,
}: {
  activePreset: string;
  onSelectPreset: (id: string) => void;
  timeOfDay: TimeOfDay;
  onSetTimeOfDay: (t: TimeOfDay) => void;
  layers: Sector02LayerState;
  onToggleLayer: (k: keyof Sector02LayerState) => void;
  routeFrom: string;
  routeTo: string;
  onSetRouteFrom: (v: string) => void;
  onSetRouteTo: (v: string) => void;
  onRunRoute: (from: string, to: string) => void;
  onClearRoute: () => void;
  activeRoute: RouteResult | null;
  routeError: string | null;
  onCapturePng: () => void;
  onExportGlb: () => void;
  exportingGlb: boolean;
  onOpenAudit: () => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [tab, setTab] = useState<DockTab>('views');
  const destinations = getNavigableDestinations();
  const suggested = getSuggestedRoutes();

  const layerItems: { key: keyof Sector02LayerState; label: string }[] = [
    { key: 'newHostels', label: 'New Hostels (10F GMP)' },
    { key: 'oldHostels', label: 'Old Hostels (6F A–H)' },
    { key: 'oldGirlsHostels', label: 'Old Girls (I & J)' },
    { key: 'additionalHostels', label: 'Kapila & Additional' },
    { key: 'messAndHcu', label: 'Mess A/B & HCU' },
    { key: 'hostelCircle', label: 'Hostel Circle & Stop' },
    { key: 'foodFacilities', label: 'NESCAFÉ & Wet Canteen' },
    { key: 'roads', label: 'Roads' },
    { key: 'pathways', label: 'Paths & Bridge' },
    { key: 'landscaping', label: 'Lawns & Trees' },
    { key: 'infrastructure', label: 'Benches, Lamps & POIs' },
    { key: 'labels', label: 'Building Labels' },
  ];

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-1.5rem)] max-w-[920px] select-none">
      <div className="rounded-lg border border-white/15 bg-[#0e151e]/94 text-slate-100 shadow-2xl overflow-hidden">
        {/* Compact Dock Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-white/10">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'views', label: 'Camera', Icon: Navigation },
                { id: 'route', label: 'Walk A*', Icon: Route },
                { id: 'layers', label: 'Layers', Icon: Layers },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setExpanded(true);
                }}
                className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  tab === id && expanded
                    ? 'bg-amber-400/20 text-amber-200 border border-amber-400/45'
                    : 'text-slate-300 hover:bg-white/8 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {/* Lighting selector */}
            <div className="hidden sm:flex items-center rounded border border-white/10 bg-black/25 p-0.5">
              {(
                [
                  { id: 'day', Icon: Sun, title: 'Daylight' },
                  { id: 'golden', Icon: Sunset, title: 'Golden Hour' },
                  { id: 'night', Icon: Moon, title: 'Night' },
                ] as const
              ).map(({ id, Icon, title }) => (
                <button
                  key={id}
                  type="button"
                  title={title}
                  onClick={() => onSetTimeOfDay(id)}
                  className={`p-1 rounded transition-colors ${
                    timeOfDay === id ? 'bg-amber-400/25 text-amber-200' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenAudit}
              className="flex items-center gap-1 px-2 py-1 rounded border border-amber-400/40 bg-amber-500/10 hover:bg-amber-500/20 text-[11px] text-amber-200 transition-colors"
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Audit</span>
            </button>
            <button
              type="button"
              onClick={onCapturePng}
              title="Capture current 3D view as PNG"
              className="flex items-center gap-1 px-2 py-1 rounded border border-white/12 hover:bg-white/10 text-[11px] text-slate-200 transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden md:inline">PNG</span>
            </button>
            <button
              type="button"
              onClick={onExportGlb}
              disabled={exportingGlb}
              title="Export Sector 02 GLB"
              className="flex items-center gap-1 px-2 py-1 rounded border border-white/12 hover:bg-white/10 text-[11px] text-slate-200 transition-colors disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{exportingGlb ? '...' : 'GLB'}</span>
            </button>
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-label={expanded ? 'Collapse controls' : 'Expand controls'}
              className="p-1 text-slate-300 hover:text-white"
            >
              {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Expanded Body */}
        {expanded && (
          <div className="px-3 py-2.5">
            {tab === 'views' && (
              <div className="flex flex-wrap gap-1.5">
                {SECTOR_02_CAMERA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPreset(p.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                      activePreset === p.id
                        ? 'bg-amber-400/20 border-amber-400/55 text-amber-100'
                        : 'bg-white/4 border-white/10 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            {tab === 'route' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={routeFrom}
                    onChange={(e) => onSetRouteFrom(e.target.value)}
                    className="flex-1 min-w-[160px] rounded bg-[#151f2b] border border-white/15 px-2 py-1 text-[11px] text-slate-100 outline-none"
                  >
                    {destinations.map((d) => (
                      <option key={`f-${d.id}`} value={d.id}>
                        From: {d.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={routeTo}
                    onChange={(e) => onSetRouteTo(e.target.value)}
                    className="flex-1 min-w-[160px] rounded bg-[#151f2b] border border-white/15 px-2 py-1 text-[11px] text-slate-100 outline-none"
                  >
                    {destinations.map((d) => (
                      <option key={`t-${d.id}`} value={d.id}>
                        To: {d.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onRunRoute(routeFrom, routeTo)}
                    className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-[#0e151e] font-semibold text-[11px] transition-colors"
                  >
                    Route
                  </button>
                  {(activeRoute || routeError) && (
                    <button
                      type="button"
                      onClick={onClearRoute}
                      className="p-1 rounded border border-white/15 text-slate-300 hover:text-white"
                      title="Clear route"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {suggested.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => {
                        onSetRouteFrom(s.from);
                        onSetRouteTo(s.to);
                        onRunRoute(s.from, s.to);
                      }}
                      className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[10px] text-slate-300 transition-colors"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {routeError && (
                  <div className="px-2.5 py-1.5 rounded bg-rose-500/15 border border-rose-400/45 text-[11px] text-rose-200">
                    {routeError}
                  </div>
                )}

                {activeRoute && (
                  <div className="space-y-1 px-2.5 py-1.5 rounded bg-amber-500/12 border border-amber-400/35 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-amber-100 font-medium tabular-nums">
                        {activeRoute.distanceM} m · ~{activeRoute.estimatedMinutes} min walk ·{' '}
                        {activeRoute.nodes.length} waypoints · 0 wall crossings
                      </span>
                    </div>
                    <div className="text-[10px] text-amber-200/90 leading-snug">
                      {activeRoute.turnByTurn.slice(0, 6).join(' · ')}
                      {activeRoute.turnByTurn.length > 6 ? ' …' : ''}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'layers' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {layerItems.map(({ key, label }) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 px-2 py-1 rounded bg-white/4 hover:bg-white/8 border border-white/8 cursor-pointer text-[11px]"
                  >
                    <input
                      type="checkbox"
                      checked={layers[key]}
                      onChange={() => onToggleLayer(key)}
                      className="accent-amber-400"
                    />
                    <span className="truncate">{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

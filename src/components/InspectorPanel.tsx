import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Compass,
  Navigation,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { useCampusStore } from '../stores/useCampusStore';
import { CAMPUS_WALK_GRAPH } from '../data/campusData';
import { formatDuration } from '../navigation/pathfinder';
import { localToLatLon } from '../geography/coords';

export const InspectorPanel: React.FC = () => {
  const buildings = useCampusStore((s) => s.buildings);
  const selectedBuildingId = useCampusStore((s) => s.selectedBuildingId);
  const selectBuilding = useCampusStore((s) => s.selectBuilding);
  const navStartId = useCampusStore((s) => s.navStartId);
  const setNavStartId = useCampusStore((s) => s.setNavStartId);
  const navigateToBuilding = useCampusStore((s) => s.navigateToBuilding);
  const activeRoute = useCampusStore((s) => s.activeRoute);
  const routeError = useCampusStore((s) => s.routeError);
  const isRoutePlaying = useCampusStore((s) => s.isRoutePlaying);
  const setRoutePlaying = useCampusStore((s) => s.setRoutePlaying);
  const routeProgress = useCampusStore((s) => s.routeProgress);
  const setRouteProgress = useCampusStore((s) => s.setRouteProgress);
  const clearRoute = useCampusStore((s) => s.clearRoute);

  const selected = useMemo(
    () => buildings.find((b) => b.id === selectedBuildingId) || null,
    [buildings, selectedBuildingId]
  );

  const startOptions = useMemo(
    () =>
      CAMPUS_WALK_GRAPH.nodes.filter(
        (n) => n.type === 'gate' || n.type === 'entrance'
      ),
    []
  );

  if (!selected && !activeRoute && !routeError) return null;

  const latLon = selected ? localToLatLon(selected.position.x, selected.position.z) : null;

  const verificationLabel =
    selected?.verificationStatus === 'OSM_FOOTPRINT_VERIFIED'
      ? 'OSM polygon verified'
      : selected?.verificationStatus === 'OSM_NODE_REFERENCE'
      ? 'OSM node reference'
      : selected?.verificationStatus === 'VERIFIED_ARCHITECTURAL'
      ? 'Verified architectural ref.'
      : 'Pending GIS verification';

  const statusLabel =
    selected?.status === 'EXISTING'
      ? 'Operational'
      : selected?.status === 'UNDER_CONSTRUCTION'
      ? 'Under construction'
      : 'Proposed (not operational)';

  return (
    <aside className="fixed top-4 right-4 z-30 w-[340px] max-w-[92vw] max-h-[76vh] bg-[#111821]/95 border border-white/12 rounded-xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-white/10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-mono text-slate-400">
            {selected ? selected.id : 'Walking Route'}
          </div>
          <h2 className="text-base font-semibold leading-snug text-white mt-0.5">
            {selected ? selected.name : activeRoute ? activeRoute.toLabel : 'Navigation'}
          </h2>
          {selected && (
            <div className="mt-1 text-xs text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span>{selected.category}</span>
              <span aria-hidden="true">·</span>
              <span>{selected.zone}</span>
              <span aria-hidden="true">·</span>
              <span className={selected.status === 'EXISTING' ? 'text-emerald-400' : selected.status === 'UNDER_CONSTRUCTION' ? 'text-amber-300' : 'text-sky-300'}>
                {statusLabel}
              </span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            selectBuilding(null, false);
            clearRoute();
          }}
          aria-label="Close panel"
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="px-4 py-3.5 overflow-y-auto campus-scroll space-y-4 text-xs">
        {selected && (
          <>
            <p className="text-slate-300 leading-relaxed">{selected.description}</p>

            {/* Unboxed Architectural Metadata Grid */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-2 border-t border-white/8">
              <div>
                <div className="text-[11px] text-slate-500">Levels</div>
                <div className="font-mono tabular-nums text-slate-200 mt-0.5">
                  {selected.floors} {selected.floors === 1 ? 'floor' : 'floors'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Approx. Height</div>
                <div className="font-mono tabular-nums text-slate-200 mt-0.5">
                  {selected.height.toFixed(1)} m
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Footprint</div>
                <div className="font-mono tabular-nums text-slate-200 mt-0.5">
                  {selected.footprint.width} × {selected.footprint.depth} m
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Data Status</div>
                <div className="text-slate-200 mt-0.5">{verificationLabel}</div>
              </div>
            </div>

            {latLon && (
              <div className="pt-2 border-t border-white/8 text-[11px] text-slate-400 font-mono tabular-nums">
                {latLon.lat.toFixed(5)}° N, {latLon.lon.toFixed(5)}° E
                <div className="font-sans text-slate-500 mt-1">
                  Style: {selected.architecturalStyle}
                </div>
              </div>
            )}

            {selected.departments && selected.departments.length > 0 && (
              <div className="pt-2 border-t border-white/8">
                <div className="text-[11px] text-slate-500 mb-1">Key Facilities</div>
                <div className="text-slate-200 leading-relaxed">
                  {selected.departments.join(' · ')}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-white/8 text-[11px] text-slate-500">
              Source: <span className="text-slate-300">{selected.sourceRef}</span>
            </div>

            {/* Navigation Action Controls */}
            <div className="pt-3 border-t border-white/10 space-y-2.5">
              <div className="flex items-center gap-1.5 text-slate-200 font-medium">
                <Compass className="w-3.5 h-3.5 text-[#f59e0b]" />
                <span>Pedestrian Navigation (A*)</span>
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">Starting point</span>
                <select
                  value={navStartId}
                  onChange={(e) => setNavStartId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0b1016] border border-white/12 rounded-md text-xs text-slate-100 outline-none focus:border-[#f59e0b]"
                >
                  {startOptions.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateToBuilding(selected.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0f1419] font-semibold rounded-md transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Walk Here</span>
                </button>
                {(activeRoute || routeError) && (
                  <button
                    type="button"
                    onClick={clearRoute}
                    className="py-2 px-3 border border-white/12 hover:bg-white/10 text-slate-200 rounded-md transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {/* Unavailable Route Error */}
        {routeError && (
          <div className="p-3 bg-amber-500/12 border border-amber-400/30 rounded-md flex items-start gap-2 text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{routeError}</span>
          </div>
        )}

        {/* Computed A* Route Summary & Turn-by-Turn */}
        {activeRoute && (
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[11px] text-slate-400">Shortest Accessible Route</div>
                <div className="text-sm font-semibold text-white tabular-nums mt-0.5">
                  {activeRoute.distanceM} m · {formatDuration(activeRoute.durationSec)} walk
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRoutePlaying(!isRoutePlaying)}
                className="flex items-center gap-1 px-2.5 py-1 bg-white/10 hover:bg-white/18 rounded-md text-slate-100 font-medium"
              >
                {isRoutePlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{isRoutePlaying ? 'Pause' : 'Play'}</span>
              </button>
            </div>

            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={routeProgress}
              onChange={(e) => {
                setRoutePlaying(false);
                setRouteProgress(parseFloat(e.target.value));
              }}
              aria-label="Walking route progress"
              className="w-full accent-[#f59e0b]"
            />

            <div className="space-y-2 max-h-48 overflow-y-auto campus-scroll pr-1">
              {activeRoute.steps.map((step, i) => (
                <div key={`${step.nodeId}-${i}`} className="flex items-start gap-2 text-[11px]">
                  <span className="font-mono text-slate-500 tabular-nums w-4 shrink-0">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-slate-200 flex-1 leading-snug">{step.instruction}</span>
                  <span className="font-mono text-slate-400 tabular-nums shrink-0">
                    {step.distanceM}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

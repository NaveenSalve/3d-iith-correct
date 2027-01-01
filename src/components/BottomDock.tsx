import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Database,
  Map as MapIcon,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Sunset,
  Tag,
  X,
} from 'lucide-react';
import { useCampusStore } from '../stores/useCampusStore';
import { BuildingCategory, CameraPreset, TimeOfDay } from '../types/campus';

const CATEGORIES: (BuildingCategory | 'All')[] = [
  'All',
  'Academic',
  'Library',
  'Hostel',
  'Sports',
  'Research',
  'Dining',
  'Admin',
  'Residential',
  'Gate',
];

const CAMERA_TABS: { id: CameraPreset; label: string }[] = [
  { id: 'aerial', label: 'Aerial' },
  { id: 'topdown', label: 'Top-Down' },
  { id: 'towers', label: 'Towers' },
  { id: 'research', label: 'TRP/TiHAN' },
  { id: 'academic', label: 'Academic' },
  { id: 'hostels', label: 'Hostels' },
  { id: 'sports', label: 'SNCC' },
  { id: 'ground', label: 'Ground' },
];

export const BottomDock: React.FC = () => {
  const buildings = useCampusStore((s) => s.buildings);
  const searchQuery = useCampusStore((s) => s.searchQuery);
  const setSearchQuery = useCampusStore((s) => s.setSearchQuery);
  const activeCategory = useCampusStore((s) => s.activeCategory);
  const setCategory = useCampusStore((s) => s.setCategory);
  const cameraPreset = useCampusStore((s) => s.cameraPreset);
  const setCameraPreset = useCampusStore((s) => s.setCameraPreset);
  const resetCamera = useCampusStore((s) => s.resetCamera);
  const timeOfDay = useCampusStore((s) => s.timeOfDay);
  const setTimeOfDay = useCampusStore((s) => s.setTimeOfDay);
  const showLabels = useCampusStore((s) => s.showLabels);
  const toggleLabels = useCampusStore((s) => s.toggleLabels);
  const dockCollapsed = useCampusStore((s) => s.dockCollapsed);
  const setDockCollapsed = useCampusStore((s) => s.setDockCollapsed);
  const setShowDataModal = useCampusStore((s) => s.setShowDataModal);
  const setShowGisModal = useCampusStore((s) => s.setShowGisModal);
  const selectBuilding = useCampusStore((s) => s.selectBuilding);
  const selectedBuildingId = useCampusStore((s) => s.selectedBuildingId);

  const [searchFocused, setSearchFocused] = useState(false);

  // Keyboard shortcut 'H' to toggle controls dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed(!useCampusStore.getState().dockCollapsed);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDockCollapsed]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return buildings
      .filter((b) => {
        const hay = [
          b.name,
          b.shortName,
          b.category,
          b.zone,
          b.id,
          ...(b.departments || []),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 8);
  }, [buildings, searchQuery]);

  const lightingBtn = (mode: TimeOfDay, label: string, Icon: React.FC<{ className?: string }>) => {
    const active = timeOfDay === mode;
    return (
      <button
        type="button"
        onClick={() => setTimeOfDay(mode)}
        title={label}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
          active
            ? 'bg-[#f59e0b] text-[#0f1419]'
            : 'text-slate-300 hover:text-white hover:bg-white/10'
        }`}
      >
        <Icon className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{label}</span>
      </button>
    );
  };

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
      style={{ width: 'min(960px, 94vw)' }}
    >
      {/* Search Results Popover (above dock when typing) */}
      {!dockCollapsed && searchFocused && searchQuery.trim().length > 0 && (
        <div className="pointer-events-auto w-full max-w-md self-start mb-2 bg-[#111821]/95 border border-white/12 rounded-lg shadow-xl overflow-hidden">
          {searchResults.length === 0 ? (
            <div className="px-4 py-3 text-xs text-slate-400">
              No matching campus buildings or departments found.
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto campus-scroll divide-y divide-white/8">
              {searchResults.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectBuilding(b.id, true);
                    setSearchQuery('');
                    setSearchFocused(false);
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-white/8 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-100 truncate">{b.name}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {b.category} · {b.zone} · {b.status === 'EXISTING' ? 'Operational' : b.status === 'UNDER_CONSTRUCTION' ? 'Under Construction' : 'Proposed'}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0">{b.id.replace('IITH-BLD-', '')}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={() => setDockCollapsed(!dockCollapsed)}
        className="pointer-events-auto mb-1.5 px-3 py-1 bg-[#111821]/92 hover:bg-[#1a2431] border border-white/12 rounded-md text-[11px] font-medium text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
      >
        {dockCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main Dock Container */}
      {!dockCollapsed && (
        <div className="pointer-events-auto w-full bg-[#111821]/94 border border-white/12 rounded-xl shadow-2xl p-3 flex flex-col gap-2.5">
          {/* Row 1: Search + Lighting + Labels + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
                placeholder="Search buildings, departments, hostels, TiHAN..."
                className="w-full pl-9 pr-8 py-1.5 bg-[#0b1016] border border-white/10 focus:border-[#f59e0b] rounded-md text-xs text-slate-100 placeholder:text-slate-500 outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="flex items-center gap-0.5 bg-[#0b1016] p-0.5 rounded-md border border-white/8">
                {lightingBtn('day', 'Day', Sun)}
                {lightingBtn('golden', 'Golden', Sunset)}
                {lightingBtn('night', 'Night', Moon)}
              </div>

              <button
                type="button"
                onClick={toggleLabels}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  showLabels
                    ? 'bg-white/10 border-white/20 text-white'
                    : 'bg-transparent border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Labels</span>
              </button>

              <button
                type="button"
                onClick={resetCamera}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/10 text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGisModal(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#f59e0b]/45 text-[#fcd34d] hover:bg-[#f59e0b]/15 transition-colors whitespace-nowrap shrink-0"
                title="Compare OSM Footprint Alignment"
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>GIS Map</span>
              </button>

              <button
                type="button"
                onClick={() => setShowDataModal(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/10 text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                title="Data Sources, Verification & Exports"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Data</span>
              </button>
            </div>
          </div>

          {/* Row 2: Camera Presets & Category Filters */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pt-2 border-t border-white/8">
            <div className="flex items-center gap-1 overflow-x-auto campus-scroll pb-0.5">
              <span className="text-[11px] text-slate-400 mr-1 whitespace-nowrap shrink-0">View</span>
              {CAMERA_TABS.map((t) => {
                const active = !selectedBuildingId && cameraPreset === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCameraPreset(t.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white text-[#0f1419]'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 overflow-x-auto campus-scroll pb-0.5">
              <span className="text-[11px] text-slate-400 mr-1 whitespace-nowrap shrink-0">Filter</span>
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0ea5e9] text-[#08121a]'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

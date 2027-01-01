import { useState } from 'react';
import { CampusScene } from './scenes/CampusScene';
import { BottomDock } from './components/BottomDock';
import { InspectorPanel } from './components/InspectorPanel';
import { DataAttributionModal } from './components/DataAttributionModal';
import { GisComparisonModal } from './components/GisComparisonModal';
import { useCampusStore } from './stores/useCampusStore';
import { Sector01Scene } from './sector01/Sector01Scene';
import { Sector02Scene } from './sector02/Sector02Scene';
import { Sector03Scene } from './sector03/Sector03Scene';

export default function App() {
  const [viewScope, setViewScope] = useState<'sector01' | 'sector02' | 'sector03' | 'full'>('sector03');
  const setShowDataModal = useCampusStore((s) => s.setShowDataModal);
  const setShowGisModal = useCampusStore((s) => s.setShowGisModal);
  const timeOfDay = useCampusStore((s) => s.timeOfDay);

  const isLightBackdrop = timeOfDay === 'day' || timeOfDay === 'golden';

  if (viewScope === 'sector03') {
    return (
      <Sector03Scene
        onSwitchToSector01={() => setViewScope('sector01')}
        onSwitchToSector02={() => setViewScope('sector02')}
        onSwitchToFullCampus={() => setViewScope('full')}
      />
    );
  }

  if (viewScope === 'sector02') {
    return (
      <div className="relative w-full h-screen overflow-hidden">
        <Sector02Scene
          onSwitchToSector01={() => setViewScope('sector01')}
          onSwitchToFullCampus={() => setViewScope('full')}
        />
        <button
          type="button"
          onClick={() => setViewScope('sector03')}
          className="fixed top-3 right-3 z-30 px-2.5 py-1.5 rounded-lg border border-amber-400/50 bg-[#0e151e]/94 hover:bg-[#1a2431] text-[11px] font-medium text-amber-200 transition-colors"
        >
          Sector 03 →
        </button>
      </div>
    );
  }

  if (viewScope === 'sector01') {
    return (
      <div className="relative w-full h-screen overflow-hidden">
        <Sector01Scene onSwitchToFullCampus={() => setViewScope('full')} />
        <div className="fixed top-4 right-4 z-30 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewScope('sector02')}
            className="px-2.5 py-2 rounded-lg border border-white/25 bg-[#0e151e]/94 hover:bg-[#1a2431] text-[11px] font-medium text-slate-200 transition-colors"
          >
            S02
          </button>
          <button
            type="button"
            onClick={() => setViewScope('sector03')}
            className="px-2.5 py-2 rounded-lg border border-amber-400/50 bg-[#0e151e]/94 hover:bg-[#1a2431] text-[11px] font-medium text-amber-200 transition-colors"
          >
            S03 →
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="relative w-full h-screen overflow-hidden bg-[#0f1419]">
      {/* Full-viewport 3D Campus Digital Twin (preserved intact) */}
      <CampusScene />

      {/* Minimal Top-Left Brand Wordmark (exact OSM centroid) */}
      <header className="fixed top-4 left-4 z-20 flex items-start gap-2 select-none">
        <div
          className={`px-3.5 py-2 rounded-lg border transition-colors pointer-events-none ${
            isLightBackdrop
              ? 'bg-[#111821]/88 border-white/12 text-white'
              : 'bg-[#0b1016]/90 border-white/14 text-white'
          }`}
        >
          <h1
            className="text-sm sm:text-base font-semibold tracking-tight leading-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            IIT Hyderabad Campus360
          </h1>
          <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
            Kandi, Sangareddy · 17.5923° N, 78.1237° E · OSM way/305851274
          </div>
        </div>
        <button
          type="button"
          onClick={() => setViewScope('sector01')}
          className="px-2.5 py-2 rounded-lg border border-white/20 bg-[#111821]/92 hover:bg-[#1a2431] text-[11px] font-medium text-slate-200 transition-colors"
        >
          Sector 01
        </button>
        <button
          type="button"
          onClick={() => setViewScope('sector02')}
          className="px-2.5 py-2 rounded-lg border border-white/20 bg-[#111821]/92 hover:bg-[#1a2431] text-[11px] font-medium text-slate-200 transition-colors"
        >
          Sector 02
        </button>
        <button
          type="button"
          onClick={() => setViewScope('sector03')}
          className="px-2.5 py-2 rounded-lg border border-amber-400/45 bg-[#111821]/92 hover:bg-[#1a2431] text-[11px] font-medium text-amber-200 transition-colors"
        >
          Sector 03
        </button>
      </header>

      {/* Quiet Bottom-Right OSM Attribution & GIS Map Trigger */}
      <div className="fixed bottom-4 right-4 z-20 hidden lg:flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShowGisModal(true)}
          className="px-2.5 py-1 rounded-md bg-[#111821]/88 hover:bg-[#1a2431] border border-[#f59e0b]/40 text-[11px] text-[#fcd34d] transition-colors"
        >
          GIS Alignment
        </button>
        <button
          type="button"
          onClick={() => setShowDataModal(true)}
          className="px-2.5 py-1 rounded-md bg-[#111821]/88 hover:bg-[#1a2431] border border-white/12 text-[11px] text-slate-300 hover:text-white transition-colors"
        >
          © OSM (ODbL)
        </button>
      </div>

      {/* Contextual Building Inspector & A* Navigation Drawer */}
      <InspectorPanel />

      {/* Unified Collapsible Bottom Control Dock */}
      <BottomDock />

      {/* Data Transparency, Attribution & Export Modal */}
      <DataAttributionModal />

      {/* Interactive North-Up OSM Footprint Alignment Comparison Modal */}
      <GisComparisonModal />
    </main>
  );
}

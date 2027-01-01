import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe2,
  ImageDown,
  Moon,
  RotateCcw,
  Sun,
  Sunrise,
  X,
} from 'lucide-react';
import { TimeOfDay } from '../types/campus';
import { SECTOR_01_BUILDINGS, SECTOR_01_CAMERA_PRESETS, SECTOR_01_DATA } from './sector01Data';
import { Sector01BuildingRecord, Sector01VerificationStatus } from './types';

function statusBadgeStyle(status: Sector01VerificationStatus): string {
  if (status === 'VERIFIED') return 'bg-emerald-500/18 text-emerald-300 border-emerald-400/35';
  if (status === 'PARTIALLY_VERIFIED') return 'bg-amber-500/18 text-amber-200 border-amber-400/35';
  return 'bg-slate-500/20 text-slate-300 border-slate-400/35';
}

export interface Sector01LayerToggles {
  roads: boolean;
  pathways: boolean;
  landscaping: boolean;
  infrastructure: boolean;
  context: boolean;
}

interface Sector01NavigationProps {
  selectedId: string | null;
  timeOfDay: TimeOfDay;
  layers: Sector01LayerToggles;
  onToggleLayer: (key: keyof Sector01LayerToggles) => void;
  onSelectBuilding: (id: string | null) => void;
  onCameraPreset: (preset: string) => void;
  onTimeOfDay: (t: TimeOfDay) => void;
  onReset: () => void;
  onCaptureScreenshot: () => void;
  onExportCombinedGlb: () => void;
  onExportBuildingGlb: (id: string) => void;
  onSwitchToFullCampus: () => void;
  onShowMismatchReport: () => void;
}

export function Sector01Navigation({
  selectedId,
  timeOfDay,
  layers,
  onToggleLayer,
  onSelectBuilding,
  onCameraPreset,
  onTimeOfDay,
  onReset,
  onCaptureScreenshot,
  onExportCombinedGlb,
  onExportBuildingGlb,
  onSwitchToFullCampus,
  onShowMismatchReport,
}: Sector01NavigationProps) {
  const [dockOpen, setDockOpen] = useState(true);
  const selected: Sector01BuildingRecord | undefined = SECTOR_01_BUILDINGS.find(
    (b) => b.id === selectedId
  );

  return (
    <>
      {/* Contextual Right Inspector Panel (only shown when a Sector 01 building is selected) */}
      {selected && (
        <aside className="fixed top-4 right-4 bottom-24 z-30 w-80 max-w-[calc(100vw-2rem)] bg-[#0f161f]/95 border border-white/15 rounded-xl text-slate-100 flex flex-col overflow-hidden shadow-2xl">
          <div className="px-4 py-3 border-b border-white/10 flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-mono text-amber-300 tracking-wide">
                {selected.id} · OSM way/{selected.osmWayId}
              </div>
              <h2
                className="text-sm font-semibold text-white leading-snug mt-0.5"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {selected.name}
              </h2>
              <span
                className={`inline-block mt-1.5 px-2 py-0.5 text-[10px] font-mono rounded border ${statusBadgeStyle(
                  selected.status
                )}`}
              >
                {selected.status}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectBuilding(null)}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10"
              aria-label="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white/5 rounded-lg p-2 border border-white/8">
                <div className="text-[10px] text-slate-400">Footprint (OSM)</div>
                <div className="font-mono text-slate-100 mt-0.5">
                  {selected.footprintAreaSqM.toLocaleString()} m²
                </div>
              </div>
              <div className="bg-white/5 rounded-lg p-2 border border-white/8">
                <div className="text-[10px] text-slate-400">Envelope</div>
                <div className="font-mono text-slate-100 mt-0.5">
                  {selected.bbox.widthM}×{selected.bbox.depthM} m
                </div>
              </div>
              <div className="bg-white/5 rounded-lg p-2 border border-white/8">
                <div className="text-[10px] text-slate-400">Coordinates</div>
                <div className="font-mono text-[10px] text-slate-200 mt-0.5">
                  {selected.coordinates.lat}°N, {selected.coordinates.lon}°E
                </div>
              </div>
              <div className="bg-white/5 rounded-lg p-2 border border-white/8">
                <div className="text-[10px] text-slate-400">Levels / Height</div>
                <div className="font-mono text-slate-100 mt-0.5">
                  {selected.floors}F · {selected.heightM} m
                </div>
              </div>
            </div>

            {selected.publishedBuiltUpSqM && (
              <div className="text-[11px] text-slate-300 bg-white/4 px-2.5 py-1.5 rounded border border-white/8">
                Published built-up area:{' '}
                <strong className="text-white">
                  {selected.publishedBuiltUpSqM.toLocaleString()} m²
                </strong>
              </div>
            )}

            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                Architectural Evidence
              </div>
              <ul className="space-y-1 text-[11px] text-slate-200 leading-relaxed list-disc pl-4">
                {selected.keyFeatures.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-wider text-amber-300/90 mb-1">
                Audit &amp; Discrepancy Notes
              </div>
              <ul className="space-y-1 text-[11px] text-amber-100/85 leading-relaxed list-disc pl-4">
                {selected.unresolvedNotes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                Primary References
              </div>
              <div className="flex flex-col gap-1">
                {selected.officialSources.map((url, idx) => (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-[11px] text-sky-300 hover:text-sky-200 truncate"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate">{url.replace(/^https?:\/\//, '')}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="px-4 py-2.5 border-t border-white/10 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onExportBuildingGlb(selected.id)}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0e151d] font-medium text-xs transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export {selected.glbFile}
            </button>
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 max-w-[calc(100vw-2rem)]">
        <div className="bg-[#0e151e]/94 border border-white/14 rounded-xl shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-white/8">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {SECTOR_01_BUILDINGS.map((b) => {
                const active = b.id === selectedId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBuilding(active ? null : b.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-amber-500 text-[#0e151d]'
                        : 'bg-white/6 hover:bg-white/14 text-slate-200'
                    }`}
                  >
                    {b.shortName}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              className="p-1 text-slate-400 hover:text-white shrink-0"
              aria-label="Toggle controls"
            >
              {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          </div>

          {dockOpen && (
            <div className="px-3 py-2 space-y-1.5 text-[11px]">
              {/* Row 1: 6 Inspection Camera Views + Time of Day + Reset */}
              <div className="flex flex-wrap items-center gap-1">
                {Object.entries(SECTOR_01_CAMERA_PRESETS).map(([key, p]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onCameraPreset(key)}
                    className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/6 hover:bg-white/14 text-slate-200 transition-colors"
                  >
                    <Camera className="w-3 h-3 text-slate-400" />
                    {p.label}
                  </button>
                ))}
                <span className="h-4 w-px bg-white/12 mx-0.5" />
                {(
                  [
                    { id: 'day', icon: Sun, label: 'Day' },
                    { id: 'golden', icon: Sunrise, label: 'Golden' },
                    { id: 'night', icon: Moon, label: 'Night' },
                  ] as const
                ).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onTimeOfDay(id)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md transition-colors ${
                      timeOfDay === id
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                        : 'bg-white/6 hover:bg-white/14 text-slate-300 border border-transparent'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onReset}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/6 hover:bg-white/14 text-slate-200"
                >
                  <RotateCcw className="w-3 h-3 text-slate-400" />
                  Reset
                </button>
              </div>

              {/* Row 2: Separate Environment Layer Toggles + Exports + Audit + Full Campus */}
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    { key: 'roads', label: 'Roads' },
                    { key: 'pathways', label: 'Paths' },
                    { key: 'landscaping', label: 'Landscape' },
                    { key: 'infrastructure', label: 'Infra' },
                    { key: 'context', label: 'Context' },
                  ] as const
                ).map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleLayer(key)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md border transition-colors ${
                      layers[key]
                        ? 'bg-emerald-500/18 text-emerald-200 border-emerald-400/35'
                        : 'bg-white/4 text-slate-400 border-white/8 hover:text-slate-200'
                    }`}
                  >
                    {layers[key] ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    {label}
                  </button>
                ))}
                <span className="h-4 w-px bg-white/12 mx-0.5" />
                <button
                  type="button"
                  onClick={onCaptureScreenshot}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/6 hover:bg-white/14 text-slate-200"
                >
                  <ImageDown className="w-3 h-3 text-slate-300" />
                  PNG
                </button>
                <button
                  type="button"
                  onClick={onExportCombinedGlb}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/35 text-amber-200"
                >
                  <Download className="w-3 h-3" />
                  GLB
                </button>
                <button
                  type="button"
                  onClick={onShowMismatchReport}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/6 hover:bg-white/14 text-amber-200"
                >
                  Audit ({SECTOR_01_DATA.spatialMismatchReport.length})
                </button>
                <button
                  type="button"
                  onClick={onSwitchToFullCampus}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/8 hover:bg-white/16 text-white"
                >
                  <Globe2 className="w-3 h-3 text-sky-300" />
                  Full Campus
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

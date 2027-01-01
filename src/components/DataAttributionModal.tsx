import React from 'react';
import { Download, X } from 'lucide-react';
import { useCampusStore } from '../stores/useCampusStore';
import { CAMPUS_ASSETS, CAMPUS_BUILDINGS, CAMPUS_WALK_GRAPH, OSM_CAMPUS_GIS } from '../data/campusData';

export const DataAttributionModal: React.FC = () => {
  const show = useCampusStore((s) => s.showDataModal);
  const setShow = useCampusStore((s) => s.setShowDataModal);
  const triggerExport = useCampusStore((s) => s.triggerExport);

  if (!show) return null;

  const osmPolyVerified = CAMPUS_BUILDINGS.filter((b) => b.verificationStatus === 'OSM_FOOTPRINT_VERIFIED').length;
  const osmNodeRef = CAMPUS_BUILDINGS.filter((b) => b.verificationStatus === 'OSM_NODE_REFERENCE').length;
  const pending = CAMPUS_BUILDINGS.filter((b) => b.verificationStatus === 'PENDING_VERIFICATION').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      onClick={() => setShow(false)}
    >
      <div
        className="w-full max-w-xl bg-[#111821] border border-white/14 rounded-xl shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">OSM Extraction, Verification & Exports</h2>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              way/305851274 · {OSM_CAMPUS_GIS.metadata.areaAcres} acres · 17.59230° N, 78.12372° E
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShow(false)}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs max-h-[75vh] overflow-y-auto campus-scroll">
          {/* Dataset counts */}
          <div className="grid grid-cols-3 gap-4 py-2 border-y border-white/10">
            <div>
              <div className="text-[11px] text-slate-400">OSM Polygons</div>
              <div className="text-lg font-semibold tabular-nums text-emerald-400 mt-0.5">{osmPolyVerified}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">OSM Node Refs</div>
              <div className="text-lg font-semibold tabular-nums text-sky-400 mt-0.5">{osmNodeRef}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Pending CAD</div>
              <div className="text-lg font-semibold tabular-nums text-amber-300 mt-0.5">{pending}</div>
            </div>
          </div>

          <div className="text-slate-300 leading-relaxed">
            Live OpenStreetMap vector extraction imported{' '}
            <span className="font-mono tabular-nums text-white">{OSM_CAMPUS_GIS.boundary.length}</span> boundary vertices,{' '}
            <span className="font-mono tabular-nums text-white">{OSM_CAMPUS_GIS.roads.length}</span> road/footpath segments,{' '}
            <span className="font-mono tabular-nums text-white">{OSM_CAMPUS_GIS.sportsAreas.length}</span> sports polygons, and a connected pedestrian graph of{' '}
            <span className="font-mono tabular-nums text-white">{CAMPUS_WALK_GRAPH.nodes.length}</span> nodes /{' '}
            <span className="font-mono tabular-nums text-white">{CAMPUS_WALK_GRAPH.edges.length}</span> edges.
          </div>

          {/* Unresolved mismatches */}
          <div className="p-3.5 bg-amber-500/10 border border-amber-400/25 rounded-md space-y-1 text-amber-100 leading-relaxed">
            <div className="font-semibold text-amber-300">Unresolved Items & Limitations</div>
            {CAMPUS_ASSETS.unresolvedItems.map((item, idx) => (
              <div key={idx}>• {item}</div>
            ))}
          </div>

          {/* Export buttons */}
          <div className="space-y-2">
            <div className="text-[11px] text-slate-400 font-medium">Download 3D Assets & Geospatial Data</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => triggerExport('glb')}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0f1419] font-semibold rounded-md transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export GLB</span>
              </button>
              <button
                type="button"
                onClick={() => triggerExport('geojson')}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-white/10 hover:bg-white/18 text-white font-medium rounded-md transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>GeoJSON</span>
              </button>
              <button
                type="button"
                onClick={() => triggerExport('json')}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-white/10 hover:bg-white/18 text-white font-medium rounded-md transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON Data</span>
              </button>
            </div>
          </div>

          {/* Source register */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="text-[11px] text-slate-400 font-medium">Source Register & Licensing</div>
            <div className="divide-y divide-white/8">
              {CAMPUS_ASSETS.sources.map((src) => (
                <div key={src.id} className="py-2 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-slate-200">{src.title}</div>
                    <div className="text-[11px] text-slate-500">{src.url}</div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">{src.license}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 pt-1">
            {CAMPUS_ASSETS.licensing.osmAttribution} · {CAMPUS_ASSETS.licensing.geometry} ·{' '}
            {CAMPUS_ASSETS.licensing.textures}
          </div>
        </div>
      </div>
    </div>
  );
};

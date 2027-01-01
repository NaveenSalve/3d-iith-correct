import { X } from 'lucide-react';
import { SECTOR_01_BUILDINGS, SECTOR_01_CONTEXT, SECTOR_01_DATA } from './sector01Data';

export function Sector01SpatialAuditModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  const b = SECTOR_01_DATA.metadata.bounds;
  const pad = 28;
  const minX = b.minX - pad;
  const minZ = b.minZ - pad;
  const vw = b.widthM + pad * 2;
  const vh = b.depthM + pad * 2;

  const polyStr = (pts: { x: number; z: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#0f161f] border border-white/15 rounded-xl text-slate-100 flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2
              className="text-base font-semibold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Sector 01 — Spatial Verification &amp; Coordinate Audit
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Live OpenStreetMap Overpass API polygons centered at 17.5922973° N, 78.1237173° E (ODbL 1.0)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          {/* North-Up OSM Vector Alignment SVG */}
          <div className="bg-[#0b1017] border border-white/10 rounded-lg p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-300 mb-2">
              <span className="font-medium">North-Up Surveyed OSM Footprints (↑ N)</span>
              <span className="font-mono text-[10px] text-slate-400">
                {b.widthM}×{b.depthM} m
              </span>
            </div>
            <svg
              viewBox={`${minX} ${minZ} ${vw} ${vh}`}
              className="w-full h-80 bg-[#0d141d] rounded border border-white/6"
            >
              {/* Roads */}
              {SECTOR_01_CONTEXT.roads.map((r) => (
                <polyline
                  key={r.id}
                  points={polyStr(r.points)}
                  fill="none"
                  stroke={r.highway === 'footway' || r.highway === 'pedestrian' ? '#64748b' : '#94a3b8'}
                  strokeWidth={r.highway === 'footway' || r.highway === 'pedestrian' ? 1.4 : 2.6}
                  strokeOpacity={0.55}
                />
              ))}
              {/* Context buildings */}
              {SECTOR_01_CONTEXT.contextBuildings.map((cb) => (
                <polygon
                  key={cb.id}
                  points={polyStr(cb.polygon)}
                  fill="#334155"
                  fillOpacity={0.45}
                  stroke="#64748b"
                  strokeWidth={0.9}
                />
              ))}
              {/* 5 Sector 01 Buildings */}
              {SECTOR_01_BUILDINGS.map((sb) => {
                const fill =
                  sb.status === 'VERIFIED'
                    ? '#10b981'
                    : sb.status === 'PARTIALLY_VERIFIED'
                    ? '#f59e0b'
                    : '#94a3b8';
                return (
                  <g key={sb.id}>
                    <polygon
                      points={polyStr(sb.polygon)}
                      fill={fill}
                      fillOpacity={0.45}
                      stroke={fill}
                      strokeWidth={1.8}
                    />
                    <text
                      x={sb.position.x}
                      y={sb.position.z}
                      fill="#f8fafc"
                      fontSize={10.5}
                      fontWeight={600}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {sb.shortName}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="mt-2.5 flex items-center gap-4 text-[10px] text-slate-300">
              <span className="flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> VERIFIED (2)
              </span>
              <span className="flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" /> PARTIALLY_VERIFIED (2)
              </span>
              <span className="flex items-center gap-1.5">
                <i className="w-2.5 h-2.5 rounded-sm bg-slate-400 inline-block" /> PENDING_VERIFICATION (1)
              </span>
            </div>
          </div>

          {/* Mismatches & Missing Input Disclosure */}
          <div className="space-y-4">
            <div>
              <h3 className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold mb-2">
                Compass Discrepancies vs Briefing Notes
              </h3>
              <div className="space-y-2">
                {SECTOR_01_DATA.spatialMismatchReport.map((m, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-amber-500/8 border border-amber-400/25 text-[11px]"
                  >
                    <div className="font-semibold text-amber-100">{m.pair}</div>
                    <div className="text-slate-300 mt-0.5">
                      Briefing: <span className="line-through text-slate-400">{m.briefingStatement}</span>
                    </div>
                    <div className="text-emerald-300 mt-0.5">OSM Surveyed: {m.actualOsmRelation}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
                Input Archive Availability
              </h3>
              <ul className="space-y-1 text-[11px] text-slate-300 bg-white/4 border border-white/10 rounded-lg p-2.5 list-disc pl-6">
                {SECTOR_01_DATA.metadata.missingInputFiles.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Pairwise Distance Table */}
          <div className="lg:col-span-2">
            <h3 className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
              Verified Pairwise Distances &amp; True Bearings (OSM Centroids)
            </h3>
            <div className="overflow-x-auto border border-white/10 rounded-lg">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-white/6 text-slate-300">
                    <th className="py-1.5 px-3 font-medium">From</th>
                    <th className="py-1.5 px-3 font-medium">To</th>
                    <th className="py-1.5 px-3 font-medium">Distance</th>
                    <th className="py-1.5 px-3 font-medium">Bearing</th>
                    <th className="py-1.5 px-3 font-medium">Direction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8">
                  {SECTOR_01_DATA.pairwiseDistances.map((d, i) => (
                    <tr key={i} className="hover:bg-white/4">
                      <td className="py-1.5 px-3 text-slate-100">{d.fromName}</td>
                      <td className="py-1.5 px-3 text-slate-100">{d.toName}</td>
                      <td className="py-1.5 px-3 font-mono text-amber-200">{d.distanceM} m</td>
                      <td className="py-1.5 px-3 font-mono text-slate-300">{d.bearingDeg}°</td>
                      <td className="py-1.5 px-3 font-mono text-emerald-300">{d.compassFromTo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

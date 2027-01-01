import { X } from 'lucide-react';
import {
  SECTOR_02_BOUNDS,
  SECTOR_02_BUILDINGS,
  SECTOR_02_CIRCLE,
  SECTOR_02_HCU,
  SECTOR_02_INVENTORY,
  SECTOR_02_ROADS,
  SECTOR_02_VALIDATION,
} from './sector02Data';

export function Sector02AuditModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  const pad = 28;
  const vbX = SECTOR_02_BOUNDS.minX - pad;
  const vbY = SECTOR_02_BOUNDS.minZ - pad;
  const vbW = SECTOR_02_BOUNDS.widthM + pad * 2;
  const vbH = SECTOR_02_BOUNDS.depthM + pad * 2;

  const clusterColor = (cluster: string, status: string) => {
    if (status === 'PENDING_VERIFICATION') return '#f59e0b';
    if (cluster === 'new_hostels') return '#c25440';
    if (cluster === 'old_hostels') return '#94a3b8';
    if (cluster === 'old_girls_hostels') return '#a78bfa';
    if (cluster === 'mess_a' || cluster === 'mess_b') return '#10b981';
    if (cluster === 'additional_hostels') return '#cbd5e1';
    return '#64748b';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-xl border border-white/15 bg-[#0f161f] text-slate-100 shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#0f161f]">
          <div>
            <h2 className="text-sm font-semibold">
              Sector 02 — GIS &amp; HCU Inventory Verification Audit
            </h2>
            <p className="text-[11px] text-slate-400">
              Origin 17.5923° N, 78.1237° E · True North Up (-Z) · Live OSM Overpass Vectors
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 text-slate-300"
            aria-label="Close audit modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {/* North-Up Vector Map */}
          <div className="rounded-lg border border-white/10 bg-[#0a1017] p-3">
            <div className="flex items-center justify-between mb-2 text-[11px] text-slate-300">
              <span>North-Up Surveyed Footprint Map (Official PDF map has North pointing RIGHT)</span>
              <span className="font-mono text-amber-300">↑ N (-Z)</span>
            </div>
            <svg viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`} className="w-full h-64 rounded bg-[#070b10]">
              {SECTOR_02_ROADS.map((r) => (
                <polyline
                  key={r.id}
                  fill="none"
                  stroke={r.highway === 'footway' || r.highway === 'path' ? '#475569' : '#334155'}
                  strokeWidth={r.highway === 'footway' || r.highway === 'path' ? 1.5 : 3.2}
                  points={r.points.map((p) => `${p.x},${p.z}`).join(' ')}
                />
              ))}
              {SECTOR_02_BUILDINGS.map((b) => (
                <polygon
                  key={b.id}
                  points={b.polygon.map((p) => `${p.x},${p.z}`).join(' ')}
                  fill={clusterColor(b.cluster, b.status)}
                  fillOpacity={b.status === 'PENDING_VERIFICATION' ? 0.35 : 0.85}
                  stroke={b.status === 'PARTIALLY_VERIFIED' ? '#fbbf24' : '#0f172a'}
                  strokeWidth={b.status === 'PARTIALLY_VERIFIED' ? 2.2 : 1}
                />
              ))}
              <circle
                cx={SECTOR_02_CIRCLE.position.x}
                cy={SECTOR_02_CIRCLE.position.z}
                r={SECTOR_02_CIRCLE.radiusM}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={3}
              />
              <circle
                cx={SECTOR_02_HCU.position.x}
                cy={SECTOR_02_HCU.position.z}
                r={7}
                fill="#f59e0b"
              />
            </svg>
            <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-slate-300">
              <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm inline-block bg-[#c25440]" /> New Hostels (10F GMP)</span>
              <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm inline-block bg-[#94a3b8]" /> Old Hostels (6F)</span>
              <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm inline-block bg-[#a78bfa]" /> Old Girls (6F)</span>
              <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm inline-block bg-[#10b981]" /> Mess A &amp; B</span>
              <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm inline-block border border-[#38bdf8]" /> Hostel Circle</span>
              <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm inline-block bg-[#f59e0b]" /> HCU / Pending</span>
            </div>
          </div>

          {/* Discrepancy & Data Quirks */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-amber-400/35 bg-amber-500/8 p-3.5 space-y-1.5">
              <div className="font-semibold text-amber-200">HCU Inventory Discrepancy</div>
              <p className="text-[11px] text-slate-200 leading-relaxed">
                {SECTOR_02_INVENTORY.discrepancyNote}
              </p>
              <div className="text-[10px] text-slate-400 pt-1">
                Unmapped official names pending OSM polygon attribution:{' '}
                {SECTOR_02_INVENTORY.unmappedOfficialNames.join(', ')}
              </div>
            </div>

            <div className="rounded-lg border border-sky-400/30 bg-sky-500/8 p-3.5 space-y-1.5">
              <div className="font-semibold text-sky-200">Surveyed OSM Tag Quirks</div>
              <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-200">
                {SECTOR_02_VALIDATION.osmDataQuirks.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Building Verification Ledger */}
          <div className="rounded-lg border border-white/10 overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead className="bg-white/5 text-slate-300">
                <tr>
                  <th className="px-2.5 py-2 font-medium">ID</th>
                  <th className="px-2.5 py-2 font-medium">Name</th>
                  <th className="px-2.5 py-2 font-medium">Cluster</th>
                  <th className="px-2.5 py-2 font-medium">Floors / H</th>
                  <th className="px-2.5 py-2 font-medium">OSM Way</th>
                  <th className="px-2.5 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {SECTOR_02_BUILDINGS.map((b) => (
                  <tr key={b.id} className="hover:bg-white/4">
                    <td className="px-2.5 py-1.5 font-mono text-[10px] text-slate-400">{b.id}</td>
                    <td className="px-2.5 py-1.5 font-medium">{b.name}</td>
                    <td className="px-2.5 py-1.5 text-slate-300">{b.cluster}</td>
                    <td className="px-2.5 py-1.5 tabular-nums text-slate-300">
                      {b.floors}F / {b.heightM}m
                    </td>
                    <td className="px-2.5 py-1.5 font-mono text-[10px] text-slate-400">
                      {b.osmWayId ?? '—'}
                    </td>
                    <td className="px-2.5 py-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-medium border ${
                          b.status === 'VERIFIED'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                            : b.status === 'PARTIALLY_VERIFIED'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                            : 'bg-rose-500/15 text-rose-300 border-rose-400/35'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

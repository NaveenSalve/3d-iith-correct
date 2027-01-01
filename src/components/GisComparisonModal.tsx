import React, { useMemo } from 'react';
import { Crosshair, X } from 'lucide-react';
import { useCampusStore } from '../stores/useCampusStore';
import { CAMPUS_BUILDINGS, OSM_CAMPUS_GIS } from '../data/campusData';
import { CampusBuilding } from '../types/campus';

function statusColor(b: CampusBuilding): string {
  if (b.status === 'UNDER_CONSTRUCTION') return '#f59e0b';
  if (b.status === 'PROPOSED') return '#38bdf8';
  switch (b.category) {
    case 'Library':
      return '#a78bfa';
    case 'Research':
      return '#06b6d4';
    case 'Sports':
      return '#22c55e';
    case 'Hostel':
      return '#fb923c';
    case 'Dining':
      return '#facc15';
    case 'Residential':
      return '#94a3b8';
    case 'Admin':
    case 'Gate':
      return '#f43f5e';
    default:
      return '#60a5fa';
  }
}

export const GisComparisonModal: React.FC = () => {
  const open = useCampusStore((s) => s.showGisModal);
  const setOpen = useCampusStore((s) => s.setShowGisModal);
  const selectBuilding = useCampusStore((s) => s.selectBuilding);
  const setCameraPreset = useCampusStore((s) => s.setCameraPreset);

  const stats = useMemo(() => {
    const footprintVerified = CAMPUS_BUILDINGS.filter((b) => b.verificationStatus === 'OSM_FOOTPRINT_VERIFIED').length;
    const nodeRef = CAMPUS_BUILDINGS.filter((b) => b.verificationStatus === 'OSM_NODE_REFERENCE').length;
    const pending = CAMPUS_BUILDINGS.filter((b) => b.verificationStatus === 'PENDING_VERIFICATION').length;
    return { footprintVerified, nodeRef, pending };
  }, []);

  if (!open) return null;

  const bounds = OSM_CAMPUS_GIS.metadata.bounds;
  const pad = 110;
  const vbX = bounds.minX - pad;
  const vbY = bounds.minZ - pad;
  const vbW = bounds.width + pad * 2;
  const vbH = bounds.depth + pad * 2;

  const toPolyPoints = (pts: { x: number; z: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.z.toFixed(1)}`).join(' ');

  const keyLabels = CAMPUS_BUILDINGS.filter((b) =>
    [
      'IITH-NODE-GATE',
      'IITH-OSM-742765533', // Faculty Tower
      'IITH-OSM-1217761063', // Convention Center
      'IITH-OSM-1110938615', // TRP
      'IITH-NODE-ISTHARA',
      'IITH-OSM-1213984937', // Hospital
      'IITH-OSM-1213984936', // MSH
      'IITH-OSM-1249792332', // Admin
      'IITH-OSM-1249792333', // KRC
      'IITH-OSM-1249792334', // LHC
      'IITH-OSM-1252801129', // DoD
      'IITH-OSM-742438559', // Block A
      'IITH-OSM-742763191', // Block C
      'IITH-NODE-HOSTEL-CIRCLE',
      'IITH-OSM-1214028278', // New Hostel Mess
      'IITH-NODE-TIHAN',
      'IITH-OSM-1242150847', // SNCC
    ].includes(b.id)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] bg-[#0f161f] border border-white/14 rounded-xl shadow-2xl flex flex-col overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">
              OSM Georeferenced Footprint Alignment & Verification
            </h2>
            <p className="text-xs text-slate-400 tabular-nums mt-0.5">
              way/305851274 · {OSM_CAMPUS_GIS.boundary.length} boundary vertices · {OSM_CAMPUS_GIS.metadata.areaAcres} acres · Center 17.59230° N, 78.12372° E (North Up)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCameraPreset('topdown');
                setOpen(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0f1419] text-xs font-semibold rounded-md whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>View 3D Top-Down</span>
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close comparison"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Left: Real Georeferenced OSM Vector Plan (North-Up) */}
          <div className="lg:col-span-7 bg-[#090e14] p-3 flex flex-col border-b lg:border-b-0 lg:border-r border-white/10">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2 px-1">
              <span>Live OSM Vector Map (Click any building polygon to focus in 3D)</span>
              <span className="font-mono">N ↑</span>
            </div>
            <div className="flex-1 min-h-[340px] max-h-[62vh] flex items-center justify-center overflow-hidden rounded border border-white/8 bg-[#0b1118]">
              <svg
                viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
                className="w-full h-full"
                preserveAspectRatio="xMidYMid meet"
              >
                {/* Real 71-vertex campus boundary */}
                <polygon
                  points={toPolyPoints(OSM_CAMPUS_GIS.boundary)}
                  fill="#122119"
                  stroke="#f59e0b"
                  strokeWidth={10}
                  strokeLinejoin="round"
                />

                {/* Real sports ground polygons */}
                {OSM_CAMPUS_GIS.sportsAreas
                  .filter((sp) => sp.leisure !== 'sports_centre')
                  .map((sp) => (
                    <polygon
                      key={sp.id}
                      points={toPolyPoints(sp.points)}
                      fill={sp.sport === 'running' ? '#7c3429' : '#244f2f'}
                      stroke="#4ade80"
                      strokeWidth={3}
                      opacity={0.9}
                    />
                  ))}

                {/* All 195 real OSM roads & paths */}
                {OSM_CAMPUS_GIS.roads.map((r) => {
                  const isTiHAN = r.name.toLowerCase().includes('tihan');
                  const isFoot = r.highway === 'footway' || r.highway === 'path' || r.highway === 'pedestrian' || r.highway === 'cycleway';
                  return (
                    <polyline
                      key={r.id}
                      points={toPolyPoints(r.points)}
                      fill="none"
                      stroke={isTiHAN ? '#06b6d4' : isFoot ? '#64748b' : r.highway === 'trunk' ? '#e2e8f0' : '#94a3b8'}
                      strokeWidth={r.highway === 'trunk' ? 18 : isFoot ? 3 : 6}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      opacity={isFoot ? 0.55 : 0.85}
                    />
                  );
                })}

                {/* All 64 real building footprints */}
                {CAMPUS_BUILDINGS.map((b) =>
                  b.polygon && b.polygon.length >= 3 ? (
                    <polygon
                      key={b.id}
                      points={toPolyPoints(b.polygon)}
                      fill={statusColor(b)}
                      fillOpacity={b.verificationStatus === 'PENDING_VERIFICATION' ? 0.45 : 0.88}
                      stroke={b.verificationStatus === 'OSM_NODE_REFERENCE' ? '#ffffff' : '#0b1118'}
                      strokeWidth={b.verificationStatus === 'OSM_NODE_REFERENCE' ? 4 : 2.5}
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        selectBuilding(b.id, true);
                        setOpen(false);
                      }}
                    >
                      <title>{`${b.name} (${b.verificationStatus})`}</title>
                    </polygon>
                  ) : null
                )}

                {/* Landmark labels */}
                {keyLabels.map((b) => (
                  <g key={`lbl-${b.id}`} pointerEvents="none">
                    <text
                      x={b.position.x}
                      y={b.position.z - Math.max(18, b.footprint.depth * 0.55)}
                      fill="#f8fafc"
                      fontSize={36}
                      fontWeight={600}
                      textAnchor="middle"
                      stroke="#090e14"
                      strokeWidth={10}
                      paintOrder="stroke"
                    >
                      {b.shortName}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* Right: Verification Summary & Unresolved Mismatches */}
          <div className="lg:col-span-5 p-4 overflow-y-auto campus-scroll space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-3 pb-3 border-b border-white/10">
              <div>
                <div className="text-[11px] text-slate-400">OSM Polygons</div>
                <div className="text-lg font-semibold tabular-nums text-emerald-400 mt-0.5">{stats.footprintVerified}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Node Anchored</div>
                <div className="text-lg font-semibold tabular-nums text-sky-400 mt-0.5">{stats.nodeRef}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Pending CAD</div>
                <div className="text-lg font-semibold tabular-nums text-amber-300 mt-0.5">{stats.pending}</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold text-white">Verified South → North Spatial Sequence</h3>
              <ul className="space-y-1 text-slate-300 leading-snug">
                <li>1. Main Gate (NH-65) → 18F Faculty Towers & Staff Tower</li>
                <li>2. Int. Guest House (SW), Convention Centre (W), Hospital (E)</li>
                <li>3. TRP (W), Isthara Food Court (between), TIP/iTIC (E)</li>
                <li>4. MSH (E), Admin Block, DoD (4F), KRC, Lecture Hall Complex</li>
                <li>5. MSME, BioMed, Chemistry, Math/Physics/LA, Research Complex</li>
                <li>6. Academic Blocks A (7F), B, C (7F), Annex, CS & EE, Workshop</li>
                <li>7. Hostel Circle, Old Hostels (6F), Girls I/J, Football/Hockey/Courts</li>
                <li>8. New Hostels (10F): Vishveshwaraiah, Bhabha, Sarabhai, Kalam, Raman, Ramanuja, NH1/2, Kapila</li>
                <li>9. Far North: SNCC (way/1242150847), Athletic Track & TiHAN Testbed (NE)</li>
              </ul>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/10">
              <h3 className="text-xs font-semibold text-amber-300">Unresolved Gaps & Pending Verification</h3>
              <ul className="space-y-1.5 text-slate-300 leading-snug">
                <li>• <strong className="text-white">IITH_Campus360_First_Asset_Collection.zip</strong> was not provided in the workspace.</li>
                <li>• <strong className="text-white">TiHAN Hangar polygon:</strong> Anchored to OSM node 10653818286 + real mapped TiHAN road loop; hangar polygon not yet traced in OSM.</li>
                <li>• <strong className="text-white">Isthara & Hostel Circles:</strong> Anchored to verified OSM POI/bus stop nodes; roundabout curb geometry pending CAD trace.</li>
                <li>• <strong className="text-white">IITH Tower / BVR zone:</strong> Placeholder massing anchored to OSM node 11828738924 (`bvr scient`).</li>
                <li>• <strong className="text-white">Exact roof geometry:</strong> Footprints match surveyed OSM polygons; detailed elevations/facades remain procedural architectural approximations.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

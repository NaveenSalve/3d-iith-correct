import {
  SECTOR_02_BUILDINGS,
  SECTOR_02_CIRCLE,
  SECTOR_02_HCU,
} from './sector02Data';

export interface ProjectedLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  kind: 'new' | 'old' | 'girls' | 'additional' | 'mess' | 'hcu' | 'circle' | 'amenity';
  status: 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'PENDING_VERIFICATION';
}

export interface LabelAnchor3D {
  id: string;
  text: string;
  x: number;
  y: number;
  z: number;
  kind: ProjectedLabel['kind'];
  status: ProjectedLabel['status'];
}

export function getSector02LabelAnchors(): LabelAnchor3D[] {
  const out: LabelAnchor3D[] = [];
  for (const b of SECTOR_02_BUILDINGS) {
    let kind: ProjectedLabel['kind'] = 'old';
    if (b.cluster === 'new_hostels') kind = 'new';
    else if (b.cluster === 'old_girls_hostels') kind = 'girls';
    else if (b.cluster === 'additional_hostels') kind = 'additional';
    else if (b.cluster === 'mess_a' || b.cluster === 'mess_b') kind = 'mess';
    else if (b.cluster === 'food_facilities' || b.category === 'Amenity') kind = 'amenity';
    out.push({
      id: b.id,
      text: b.shortName,
      x: b.position.x,
      y: b.heightM + 4.5,
      z: b.position.z,
      kind,
      status: b.status,
    });
  }
  out.push({
    id: SECTOR_02_HCU.id,
    text: 'HCU Pavilion',
    x: SECTOR_02_HCU.position.x,
    y: 8.5,
    z: SECTOR_02_HCU.position.z,
    kind: 'hcu',
    status: SECTOR_02_HCU.status,
  });
  out.push({
    id: SECTOR_02_CIRCLE.id,
    text: 'Hostel Circle',
    x: SECTOR_02_CIRCLE.position.x,
    y: 11.5,
    z: SECTOR_02_CIRCLE.position.z,
    kind: 'circle',
    status: SECTOR_02_CIRCLE.status,
  });
  return out;
}

const BADGE_STYLE: Record<ProjectedLabel['kind'], string> = {
  new: 'bg-[#5c261d]/92 border-[#f8a08a]/50 text-[#ffece6]',
  old: 'bg-[#1c232d]/90 border-slate-400/40 text-slate-100',
  girls: 'bg-[#3b2f45]/90 border-purple-300/45 text-purple-100',
  additional: 'bg-[#2a2e34]/90 border-amber-300/45 text-amber-100',
  mess: 'bg-[#1f332c]/92 border-emerald-400/50 text-emerald-100',
  hcu: 'bg-[#3a2d15]/94 border-amber-400/60 text-amber-100',
  circle: 'bg-[#10293d]/92 border-sky-400/55 text-sky-100',
  amenity: 'bg-[#1b222c]/88 border-white/25 text-slate-200',
};

const PRIORITY: Record<ProjectedLabel['kind'], number> = {
  circle: 5,
  hcu: 4,
  mess: 4,
  new: 3,
  girls: 3,
  old: 2,
  additional: 2,
  amenity: 1,
};

export function HostelLabels({
  labels,
  selectedId,
  onSelect,
}: {
  labels: ProjectedLabel[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  // Screen-space collision decluttering (always keeps selectedId visible)
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const sorted = [...labels].sort((a, b) => {
    if (a.id === selectedId) return -1;
    if (b.id === selectedId) return 1;
    return PRIORITY[b.kind] - PRIORITY[a.kind];
  });
  const visible = sorted.filter((l) => {
    const w = Math.max(46, l.text.length * 6.4 + 14);
    const h = 20;
    const x = l.x - w / 2;
    const y = l.y - h;
    if (l.id === selectedId) {
      placed.push({ x, y, w, h });
      return true;
    }
    const hit = placed.some(
      (p) => x < p.x + p.w + 4 && x + w + 4 > p.x && y < p.y + p.h + 2 && y + h + 2 > p.y
    );
    if (hit) return false;
    placed.push({ x, y, w, h });
    return true;
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {visible.map((l) => {
        const isSel = l.id === selectedId;
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => onSelect(l.id)}
            style={{
              transform: `translate3d(${Math.round(l.x)}px, ${Math.round(l.y)}px, 0) translate(-50%, -100%)`,
            }}
            className={`pointer-events-auto absolute top-0 left-0 px-1.5 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap transition-opacity ${
              BADGE_STYLE[l.kind]
            } ${isSel ? 'ring-2 ring-amber-400 z-20 opacity-100' : 'opacity-90 hover:opacity-100'}`}
          >
            {l.text}
            {l.status === 'PENDING_VERIFICATION' ? ' *' : ''}
          </button>
        );
      })}
    </div>
  );
}

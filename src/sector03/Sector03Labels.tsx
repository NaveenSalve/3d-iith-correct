import type { Sector03LayerState } from './types';

export interface LabelAnchor {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  priority: number;
  layerKey: keyof Sector03LayerState;
  restricted?: boolean;
}

export interface ProjectedLabel {
  id: string;
  label: string;
  sx: number;
  sy: number;
  restricted?: boolean;
}

export function getSector03LabelAnchors(): LabelAnchor[] {
  return [
    { id: 'IITH-OSM-1242150847', label: 'SNCC', x: -12, y: 18, z: -1076, priority: 100, layerKey: 'sportsComplex' },
    { id: 'IITH-S03-POOL-01', label: 'Swimming Pool', x: 36, y: 7, z: -1134, priority: 86, layerKey: 'sportsComplex' },
    { id: 'IITH-OSM-1242150846', label: 'OAT / Amphitheatre', x: 121, y: 10, z: -1053, priority: 90, layerKey: 'sportsComplex' },
    { id: 'IITH-OSM-1242150845', label: '400m Track', x: 223, y: 8, z: -1105, priority: 88, layerKey: 'sportsGrounds' },
    { id: 'IITH-OSM-742763408', label: 'Football / Cricket', x: 459, y: 8, z: -547, priority: 84, layerKey: 'sportsGrounds' },
    { id: 'IITH-OSM-742763409', label: 'Hockey Ground', x: 540, y: 8, z: -546, priority: 78, layerKey: 'sportsGrounds' },
    { id: 'IITH-OSM-1214028280', label: 'Outdoor Courts', x: 488, y: 6, z: -456, priority: 75, layerKey: 'sportsGrounds' },
    { id: 'IITH-S03-TIHAN-MAIN', label: 'TiHAN Main', x: 236, y: 15, z: -935, priority: 92, layerKey: 'tihan' },
    { id: 'IITH-S03-TIHAN-HANGAR', label: 'TiHAN Hangar', x: 412, y: 16, z: -1042, priority: 89, layerKey: 'tihan', restricted: true },
    { id: 'IITH-S03-TIHAN-TRACK', label: 'TiHAN Test Track', x: 304, y: 10, z: -1195, priority: 85, layerKey: 'tihan', restricted: true },
    { id: 'IITH-S03-TIHAN-DRONE-PAD', label: 'Drone Vertiport', x: 420, y: 6, z: -1148, priority: 76, layerKey: 'tihan', restricted: true },
    { id: 'IITH-OSM-1110938615', label: 'TRP Research Park', x: -392, y: 24, z: 366, priority: 98, layerKey: 'trp' },
  ];
}

export function Sector03Labels({
  labels,
  selectedId,
  onSelect,
}: {
  labels: ProjectedLabel[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (labels.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {labels.map((item) => {
        const isSel = selectedId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            style={{ transform: `translate(-50%, -100%) translate(${item.sx}px, ${item.sy}px)` }}
            className={`pointer-events-auto absolute top-0 left-0 px-1.5 py-0.5 rounded text-[10px] font-medium whitespace-nowrap border transition-colors ${
              isSel
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : item.restricted
                ? 'bg-[#2a1714]/90 text-amber-200 border-amber-500/50 hover:bg-[#3f201b]'
                : 'bg-[#0e151e]/88 text-slate-100 border-white/20 hover:bg-[#1a2431]'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

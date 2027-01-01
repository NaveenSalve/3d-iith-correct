import { ProjectedLabel, Sector01VerificationStatus } from './types';

function statusColor(status: Sector01VerificationStatus): string {
  if (status === 'VERIFIED') return 'bg-emerald-400';
  if (status === 'PARTIALLY_VERIFIED') return 'bg-amber-400';
  return 'bg-slate-400';
}

export function Sector01Labels({
  labels,
  selectedId,
  onSelect,
}: {
  labels: ProjectedLabel[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none">
      {labels.map((lbl) => {
        if (!lbl.visible) return null;
        const isSelected = lbl.id === selectedId;
        return (
          <button
            key={lbl.id}
            type="button"
            onClick={() => onSelect(lbl.id)}
            style={{
              transform: `translate(${lbl.x}px, ${lbl.y}px) translate(-50%, -100%)`,
            }}
            className={`pointer-events-auto absolute top-0 left-0 flex items-center gap-1.5 px-2 py-1 rounded-md border text-left transition-colors ${
              isSelected
                ? 'bg-[#f59e0b] border-[#fef3c7] text-[#111827] shadow-lg'
                : 'bg-[#0e151d]/88 hover:bg-[#1a2533] border-white/18 text-slate-100'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusColor(lbl.status)}`} />
            <span className="text-[11px] font-medium whitespace-nowrap leading-none">
              {lbl.name}
            </span>
            <span
              className={`text-[9px] font-mono leading-none ${
                isSelected ? 'text-[#1f2937]' : 'text-slate-400'
              }`}
            >
              {lbl.code.replace('IITH-', '')}
            </span>
          </button>
        );
      })}
    </div>
  );
}

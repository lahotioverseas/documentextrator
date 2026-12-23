import React, { useState } from 'react';
import { AlertTriangle, AlertCircle, Info, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import type { ReviewItem, ReviewDoc } from '../lib/reviewChecks';

const DOC_LABEL: Record<ReviewDoc, string> = {
  invoice: 'Invoice',
  packing: 'Packing List',
  bl: 'B/L Instruction',
  coo: 'Certificate of Origin',
  boe: 'Bill of Exchange',
  bencert: 'Beneficiary Certificates'
};

const LEVEL = {
  error: { icon: AlertCircle, row: 'border-red-200 bg-red-50', text: 'text-red-800', chip: 'bg-red-600 text-white', label: 'Must fix' },
  check: { icon: AlertTriangle, row: 'border-amber-200 bg-amber-50', text: 'text-amber-900', chip: 'bg-amber-500 text-white', label: 'Please check' },
  info: { icon: Info, row: 'border-slate-200 bg-slate-50', text: 'text-slate-700', chip: 'bg-slate-500 text-white', label: 'To fill in' }
} as const;

/** "Needs checking": the places the generator could not be sure of, each with a link to its document. */
export const NeedsCheckingPanel: React.FC<{ items: ReviewItem[]; onOpen: (doc: ReviewDoc) => void }> = ({ items, onOpen }) => {
  const errors = items.filter(i => i.level === 'error').length;
  const checks = items.filter(i => i.level === 'check').length;
  const [open, setOpen] = useState<boolean>(errors + checks > 0);

  if (!items.length) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        <CheckCircle2 className="w-4 h-4" />
        <span className="font-bold">Needs checking: nothing found.</span>
        <span>Every field was filled from the LC and the uploads.</span>
      </div>
    );
  }

  const tone = errors ? LEVEL.error : checks ? LEVEL.check : LEVEL.info;
  return (
    <div className={`rounded-xl border ${tone.row}`}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer ${tone.text}`}
      >
        <span className="flex items-center gap-2 text-sm font-bold">
          <tone.icon className="w-4 h-4" />
          Needs checking ({items.length})
          {errors > 0 && <span className="px-1.5 py-0.5 rounded text-[10px] bg-red-600 text-white">{errors} must fix</span>}
          {checks > 0 && <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500 text-white">{checks} to check</span>}
        </span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {open && (
        <ul className="px-4 pb-4 space-y-2">
          {items.map(item => {
            const L = LEVEL[item.level];
            return (
              <li key={item.id} className={`flex items-start gap-3 rounded-lg border bg-white px-3 py-2 ${L.row}`}>
                <L.icon className={`w-4 h-4 mt-0.5 shrink-0 ${L.text}`} />
                <div className="min-w-0 flex-1">
                  <div className={`text-xs font-bold ${L.text}`}>
                    {item.title}
                    {item.clauseRef && <span className="ml-2 font-mono text-[10px] text-blue-700">LC {item.clauseRef}</span>}
                  </div>
                  {item.detail && <div className="text-[11px] text-slate-600 break-words">{item.detail}</div>}
                </div>
                <span className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold ${L.chip}`}>{L.label}</span>
                <button
                  type="button"
                  onClick={() => onOpen(item.doc)}
                  className="shrink-0 text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                >
                  Open {DOC_LABEL[item.doc]}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default NeedsCheckingPanel;

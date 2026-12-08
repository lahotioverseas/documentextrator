import React, { useState } from 'react';

const PRESETS = ['COPY', 'ORIGINAL', 'DUPLICATE', 'TRIPLICATE'];

/**
 * The word printed in the top-right corner of the invoice / packing list. The docs team picks
 * COPY or ORIGINAL per set, or types their own wording ("Custom...").
 */
export default function CopyLabelPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const isCustom = !!value && !PRESETS.includes(value);
  const [editing, setEditing] = useState(false);

  if (editing || isCustom) {
    return (
      <input
        autoFocus={editing}
        defaultValue={value}
        placeholder="Type label"
        title="Word printed in the top-right corner (leave empty for none)"
        onBlur={(e) => { setEditing(false); onChange(e.target.value.trim().toUpperCase()); }}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        className="w-28 text-xs font-bold text-slate-700 tracking-wider text-right bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5"
      />
    );
  }

  return (
    <select
      value={value}
      onChange={(e) => (e.target.value === '__custom' ? setEditing(true) : onChange(e.target.value))}
      title="Word printed in the top-right corner"
      className="text-xs font-bold text-slate-700 tracking-wider bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5 cursor-pointer"
    >
      {PRESETS.map(p => <option key={p} value={p}>{p}</option>)}
      <option value="">(none)</option>
      <option value="__custom">Custom…</option>
    </select>
  );
}

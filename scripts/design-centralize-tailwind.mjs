// يحوّل كلاسات Tailwind اللي فيها لون ثابت إلى توكنات النظام
import fs from 'fs';
import path from 'path';

const MAP = {
  white: 'var(--sys-surface)',
  black: 'var(--sys-text)',
  'gray-50': 'var(--sys-surface-2)',
  'gray-100': 'var(--sys-surface-3)',
  'gray-200': 'var(--sys-border)',
  'gray-300': 'var(--sys-border-strong)',
  'gray-400': 'var(--sys-text-3)',
  'gray-500': 'var(--sys-text-3)',
  'gray-600': 'var(--sys-text-2)',
  'gray-700': 'var(--sys-text-2)',
  'gray-800': 'var(--sys-text)',
  'gray-900': 'var(--sys-text)',
  'slate-50': 'var(--sys-surface-2)',
  'slate-100': 'var(--sys-surface-3)',
  'slate-200': 'var(--sys-border)',
  'slate-300': 'var(--sys-border-strong)',
  'slate-400': 'var(--sys-text-3)',
  'slate-500': 'var(--sys-text-3)',
  'slate-600': 'var(--sys-text-2)',
  'slate-700': 'var(--sys-text-2)',
  'slate-800': 'var(--sys-text)',
  'slate-900': 'var(--sys-text)',
  'zinc-500': 'var(--sys-text-3)',
  'zinc-900': 'var(--sys-text)',
  'green-50': 'var(--sys-success-soft)',
  'green-100': 'var(--sys-success-soft)',
  'green-200': 'var(--sys-success-soft)',
  'green-500': 'var(--sys-success)',
  'green-600': 'var(--sys-success)',
  'green-700': 'var(--sys-success-text)',
  'green-800': 'var(--sys-success-text)',
  'emerald-50': 'var(--sys-success-soft)',
  'emerald-100': 'var(--sys-success-soft)',
  'emerald-200': 'var(--sys-success-soft)',
  'emerald-500': 'var(--sys-success)',
  'emerald-600': 'var(--sys-success)',
  'emerald-700': 'var(--sys-success-text)',
  'emerald-800': 'var(--sys-success-text)',
  'teal-600': 'var(--sys-success)',
  'red-50': 'var(--sys-danger-soft)',
  'red-100': 'var(--sys-danger-soft)',
  'red-200': 'var(--sys-danger-soft)',
  'red-500': 'var(--sys-danger)',
  'red-600': 'var(--sys-danger)',
  'red-700': 'var(--sys-danger-text)',
  'red-800': 'var(--sys-danger-text)',
  'rose-50': 'var(--sys-danger-soft)',
  'rose-100': 'var(--sys-danger-soft)',
  'rose-200': 'var(--sys-danger-soft)',
  'rose-500': 'var(--sys-danger)',
  'rose-600': 'var(--sys-danger)',
  'rose-700': 'var(--sys-danger-text)',
  'rose-800': 'var(--sys-danger-text)',
  'amber-50': 'var(--sys-warning-soft)',
  'amber-100': 'var(--sys-warning-soft)',
  'amber-200': 'var(--sys-warning-soft)',
  'amber-500': 'var(--sys-warning)',
  'amber-600': 'var(--sys-warning)',
  'amber-700': 'var(--sys-warning-text)',
  'yellow-50': 'var(--sys-warning-soft)',
  'yellow-500': 'var(--sys-warning)',
  'orange-50': 'var(--sys-warning-soft)',
  'orange-600': 'var(--sys-warning)',
  'orange-700': 'var(--sys-warning-text)',
  'blue-50': 'var(--sys-info-soft)',
  'blue-100': 'var(--sys-info-soft)',
  'blue-200': 'var(--sys-info-soft)',
  'blue-500': 'var(--sys-info)',
  'blue-600': 'var(--sys-info)',
  'blue-700': 'var(--sys-info-text)',
  'sky-50': 'var(--sys-info-soft)',
  'sky-600': 'var(--sys-info)',
  'cyan-50': 'var(--sys-info-soft)',
  'cyan-600': 'var(--sys-info)',
  'indigo-50': 'var(--sys-info-soft)',
  'indigo-500': 'var(--sys-info)',
  'indigo-600': 'var(--sys-info)',
  'violet-50': 'var(--sys-brand-soft)',
  'violet-600': 'var(--sys-brand)',
  'purple-50': 'var(--sys-brand-soft)',
  'purple-600': 'var(--sys-brand)',
  'fuchsia-600': 'var(--sys-brand)',
  'pink-600': 'var(--sys-brand)',
  'lime-600': 'var(--sys-success)',
  'stone-500': 'var(--sys-text-3)',
  'neutral-500': 'var(--sys-text-3)',
};

const files = [];
function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (!['node_modules', '.next', 'out'].includes(f.name)) walk(p); continue; }
    if (f.name.endsWith('.tsx')) files.push(p);
  }
}
walk('src');

const FAMILY = { gray: 'var(--sys-text-3)', slate: 'var(--sys-text-3)', zinc: 'var(--sys-text-3)', neutral: 'var(--sys-text-3)', stone: 'var(--sys-text-3)', green: 'var(--sys-success)', emerald: 'var(--sys-success)', teal: 'var(--sys-success)', lime: 'var(--sys-success)', red: 'var(--sys-danger)', rose: 'var(--sys-danger)', amber: 'var(--sys-warning)', yellow: 'var(--sys-warning)', orange: 'var(--sys-warning)', blue: 'var(--sys-info)', sky: 'var(--sys-info)', cyan: 'var(--sys-info)', indigo: 'var(--sys-info)', violet: 'var(--sys-brand)', purple: 'var(--sys-brand)', fuchsia: 'var(--sys-brand)', pink: 'var(--sys-brand)' };
const RE = /\b(bg|text|border|from|to|via|ring|divide|outline|shadow|fill|stroke|decoration|caret|accent)-((?:white|black|(?:gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}))(\/[0-9]{1,3})?\b/g;

let touched = 0, replaced = 0;
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const out = src.replace(RE, (m, util, name, op) => {
    const token = MAP[name] || FAMILY[name.replace(/-[0-9]+$/, '')];
    if (!token) return m;
    replaced++;
    if (op) {
      const pct = op.slice(1);
      return `${util}-[color:color-mix(in_srgb,${token}_${pct}%,transparent)]`;
    }
    return `${util}-[color:${token}]`;
  });
  if (out !== src) { fs.writeFileSync(f, out); touched++; }
}
console.log(`ملفات: ${touched} | كلاسات اتحوّلت: ${replaced}`);

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCurrency(amount, currency = 'INR') {
  const num = Number(amount);
  if (Number.isNaN(num)) return '—';
  const symbol = currency === 'INR' ? '₹' : currency + ' ';
  return `${symbol}${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateBatchId(existingBatches) {
  const year = new Date().getFullYear();
  const nums = existingBatches
    .map((b) => {
      const match = String(b.batch_id).match(/(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `FT-${year}-${String(next).padStart(3, '0')}`;
}

export function getPublicTraceUrl(batchId) {
  const base = window.location.origin + window.location.pathname;
  return `${base}#trace/${encodeURIComponent(batchId)}`;
}

export const ROLE_META = {
  farmer: {
    label: 'Farmer',
    short: 'Farmer',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-600',
    description: 'Registers harvest batches, views farms, prints QR labels, and supports Hindi voice entry.',
  },
  inspector: {
    label: 'Quality Inspector',
    short: 'Inspector',
    color: 'bg-sky-100 text-sky-800 border-sky-200',
    dot: 'bg-sky-600',
    description: 'Performs quality inspections and attaches lab measurements & evidence references.',
  },
  transporter: {
    label: 'Transporter',
    short: 'Transporter',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    dot: 'bg-amber-600',
    description: 'Records pickup, dispatch quantity, transit conditions, and two-sided handovers.',
  },
  distributor: {
    label: 'Distributor / Wholesaler',
    short: 'Distributor',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    dot: 'bg-indigo-600',
    description: 'Confirms incoming batch receipt, flags quantity mismatches, and records price milestones.',
  },
  retailer: {
    label: 'Retailer',
    short: 'Retailer',
    color: 'bg-teal-100 text-teal-800 border-teal-200',
    dot: 'bg-teal-600',
    description: 'Confirms store intake and logs disclosed retail price milestones for customers.',
  },
  admin: {
    label: 'Administrator',
    short: 'Admin',
    color: 'bg-slate-200 text-slate-800 border-slate-300',
    dot: 'bg-slate-700',
    description: 'Verifies participant accounts, investigates alerts, manages recalls, and reviews metrics.',
  },
  customer: {
    label: 'Customer (Public)',
    short: 'Customer',
    color: 'bg-lime-100 text-lime-800 border-lime-200',
    dot: 'bg-lime-600',
    description: 'Read-only public view unlocked by scanning a produce batch QR label.',
  },
};

export const STATUS_STYLES = {
  Harvested: 'bg-lime-100 text-lime-800 border-lime-200',
  Inspected: 'bg-sky-100 text-sky-800 border-sky-200',
  'Needs Review': 'bg-amber-100 text-amber-800 border-amber-300',
  Failed: 'bg-red-100 text-red-800 border-red-200',
  'In Transit': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'At Distributor': 'bg-violet-100 text-violet-800 border-violet-200',
  'At Retail': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Recalled: 'bg-red-600 text-white border-red-700',
  Pass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Fail: 'bg-red-100 text-red-800 border-red-200',
  Confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Pending: 'bg-amber-100 text-amber-800 border-amber-200',
  'Mismatch Flagged': 'bg-orange-100 text-orange-800 border-orange-300',
  Rejected: 'bg-red-100 text-red-800 border-red-200',
  Verified: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Suspended: 'bg-red-100 text-red-800 border-red-200',
};

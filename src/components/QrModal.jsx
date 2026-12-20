import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Printer, ShieldCheck } from 'lucide-react';
import { Modal } from './ui';
import { formatDate, getPublicTraceUrl } from '../utils/format';
import { generateQrDataUrl } from '../utils/qr';

export function QrLabelModal({ open, onClose, batch, farm, onOpenTrace }) {
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const traceUrl = batch ? getPublicTraceUrl(batch.batch_id) : '';

  useEffect(() => {
    if (!open || !batch) return;
    generateQrDataUrl(traceUrl, 240).then(setQrUrl);
  }, [open, batch, traceUrl]);

  if (!batch) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(traceUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Batch QR Label"
      subtitle="Print and affix this tamper-evident label to crates or retail packs."
      maxWidth="max-w-md"
    >
      <div
        id="printable-qr-label"
        className="mx-auto rounded-2xl border-2 border-emerald-900 bg-white p-5 text-center shadow-xs"
      >
        <div className="flex items-center justify-center gap-2 text-emerald-800">
          <ShieldCheck className="h-5 w-5" />
          <span className="font-display text-sm font-extrabold uppercase tracking-wider">
            FarmTrace Verified ID
          </span>
        </div>

        <p className="mt-2 font-mono text-xl font-bold tracking-tight text-[#142318]">
          {batch.batch_id}
        </p>

        <div className="my-4 flex justify-center">
          {qrUrl ? (
            <img
              src={qrUrl}
              alt={`QR code for ${batch.batch_id}`}
              className="h-48 w-48 rounded-xl border border-stone-200 p-1.5"
            />
          ) : (
            <div className="flex h-48 w-48 items-center justify-center rounded-xl border border-dashed border-stone-300 text-xs text-stone-400">
              Generating QR…
            </div>
          )}
        </div>

        <div className="rounded-xl bg-[#f4f7f1] p-3 text-left text-xs text-stone-700">
          <div className="flex justify-between py-0.5">
            <span className="text-stone-500">Produce</span>
            <span className="font-semibold text-[#142318]">
              {batch.crop} ({batch.quantity} {batch.unit})
            </span>
          </div>
          <div className="flex justify-between py-0.5">
            <span className="text-stone-500">Origin</span>
            <span className="font-semibold text-[#142318]">
              {farm ? `${farm.district}, ${farm.state}` : 'Verified Farm'}
            </span>
          </div>
          <div className="flex justify-between py-0.5">
            <span className="text-stone-500">Harvested</span>
            <span className="font-semibold text-[#142318]">
              {formatDate(batch.harvest_date)}
            </span>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-snug text-stone-500">
          Scan to view origin, inspection evidence, handover history & disclosed prices.
        </p>
      </div>

      <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={copyLink}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Link Copied' : 'Copy URL'}
        </button>

        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Label
          </button>
          <button
            onClick={() => {
              onClose();
              onOpenTrace?.(batch.batch_id);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#166534] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#14532d]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Open Public Page
          </button>
        </div>
      </div>
    </Modal>
  );
}

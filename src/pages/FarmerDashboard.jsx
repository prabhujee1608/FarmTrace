import React, { useState } from 'react';
import {
  CloudOff,
  ExternalLink,
  Mic,
  MicOff,
  Plus,
  QrCode,
  RefreshCw,
  Sprout,
  Upload,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Badge, Card, Modal, SectionHeader, StatCard } from '../components/ui';
import { QrLabelModal } from '../components/QrModal';
import { CROP_PRESETS, getCropImage } from '../data/seed';
import { formatDate, todayISO } from '../utils/format';

const HINDI_SAMPLE_PROMPTS = [
  { text: '500 किलो टमाटर' },
  { text: '1000 किलो गेहूं' },
  { text: '300 किलो आलू' },
  { text: '400 किलो प्याज' },
];

export function FarmerDashboard({ navigate }) {
  const { state, offlineMode, createBatch, syncOfflineQueue, showToast } = useStore();
  const [createOpen, setCreateOpen] = useState(false);
  const [qrBatch, setQrBatch] = useState(null);
  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [form, setForm] = useState({
    crop: 'Tomatoes',
    variety: 'Pusa Ruby',
    farm_id: state?.farms[0]?.farm_id || 'farm-up-01',
    harvest_date: todayISO(),
    quantity: 500,
    unit: 'kg',
    grade: 'Grade A',
    notes: '',
    photo: '',
  });

  const batches = state?.batches || [];
  const offlineQueue = state?.offlineQueue || [];
  const totalKg = batches.reduce((acc, b) => acc + Number(b.quantity || 0), 0);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, photo: reader.result }));
    reader.readAsDataURL(file);
  };

  const parseHindiVoice = (transcript) => {
    setVoiceTranscript(transcript);
    const numMatch = transcript.match(/(\d+)/);
    const lower = transcript.toLowerCase();
    let crop = form.crop;
    if (lower.includes('टमाटर') || lower.includes('tomato')) crop = 'Tomatoes';
    else if (lower.includes('आलू') || lower.includes('potato')) crop = 'Potatoes';
    else if (lower.includes('गेहूं') || lower.includes('wheat')) crop = 'Wheat';
    else if (lower.includes('धान') || lower.includes('चावल') || lower.includes('paddy')) crop = 'Basmati Paddy';
    else if (lower.includes('आम') || lower.includes('mango')) crop = 'Alphonso Mangoes';
    else if (lower.includes('प्याज') || lower.includes('onion')) crop = 'Onions';
    else if (lower.includes('सेब') || lower.includes('apple')) crop = 'Apples';

    setForm((f) => ({
      ...f,
      crop,
      quantity: numMatch ? Number(numMatch[1]) : f.quantity,
      unit: lower.includes('क्विंटल') ? 'quintal' : 'kg',
    }));
    showToast(`Voice captured: "${transcript}"`, 'info');
  };

  const startHindiVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      const sample = HINDI_SAMPLE_PROMPTS[Math.floor(Math.random() * HINDI_SAMPLE_PROMPTS.length)];
      parseHindiVoice(sample.text);
      return;
    }
    try {
      const recog = new SR();
      recog.lang = 'hi-IN';
      recog.interimResults = false;
      recog.maxAlternatives = 1;
      setListening(true);
      recog.onresult = (event) => {
        parseHindiVoice(event.results?.[0]?.[0]?.transcript || '');
        setListening(false);
      };
      recog.onerror = () => {
        setListening(false);
        showToast('Mic unavailable — tap a Hindi sample chip.', 'warning');
      };
      recog.onend = () => setListening(false);
      recog.start();
    } catch {
      setListening(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.crop.trim() || Number(form.quantity) <= 0) return;
    const result = await createBatch(form);
    setCreateOpen(false);
    setVoiceTranscript('');
    setForm((f) => ({ ...f, notes: '', photo: '' }));
    if (result && !result.offline) setQrBatch(result);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 pb-14">
      <SectionHeader
        eyebrow="Farmer"
        title="Harvest Batches"
        description="Add a harvest lot to generate its Batch ID and printable QR code."
        actions={
          <>
            {offlineQueue.length > 0 && (
              <button
                onClick={syncOfflineQueue}
                className="inline-flex items-center gap-2 rounded-xl border border-[#cf9c52] bg-[#f6e2be] px-4 py-2 text-sm font-bold text-[#6b410a] hover:bg-[#edd2a1]"
              >
                <RefreshCw className="h-4 w-4" />
                Sync {offlineQueue.length} Draft{offlineQueue.length > 1 ? 's' : ''}
              </button>
            )}
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5c3a1e] px-4 py-2.5 text-sm font-bold text-[#faf4ec] hover:bg-[#432813]"
            >
              <Plus className="h-4 w-4" />
              New Batch
            </button>
          </>
        }
      />

      {offlineMode && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#cf9c52] bg-[#f6e8cf] px-4 py-3 text-xs font-semibold text-[#6b410a]">
          <CloudOff className="h-4 w-4 shrink-0" />
          Offline mode is on. New batches will save as drafts until you reconnect.
        </div>
      )}

      {/* Simple 3-stat summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Sprout} label="Batches" value={batches.length} tone="brown" />
        <StatCard icon={QrCode} label="Total Harvest" value={`${totalKg.toLocaleString('en-IN')} kg`} tone="emerald" />
        <StatCard icon={CloudOff} label="Pending Drafts" value={offlineQueue.length} tone={offlineQueue.length ? 'amber' : 'slate'} />
      </div>

      {/* Clean Batch Table/List */}
      <Card className="overflow-hidden">
        <div className="border-b border-[#e2d3bf] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[#2b1e14]">Your Batches</h2>
        </div>
        <div className="divide-y divide-[#e8dccb]">
          {batches.map((b) => {
            const farm = state.farms.find((f) => f.farm_id === b.farm_id);
            return (
              <div
                key={b.batch_id}
                className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:px-5"
              >
                <div className="flex items-center gap-3.5">
                  <img
                    src={b.photo}
                    alt={b.crop}
                    className="h-12 w-12 shrink-0 rounded-xl object-cover border border-[#d6c3ad]"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#7a4b25]">{b.batch_id}</span>
                      <span className="font-display text-sm font-bold text-[#2b1e14]">{b.crop}</span>
                      <Badge label={b.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-[#6f5741]">
                      {b.quantity} {b.unit} · {farm ? `${farm.district}, ${farm.state}` : 'Farm'} · {formatDate(b.harvest_date)}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setQrBatch(b)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#5c3a1e] px-3 py-1.5 text-xs font-bold text-[#faf4ec] hover:bg-[#432813]"
                  >
                    <QrCode className="h-3.5 w-3.5" /> QR Label
                  </button>
                  <button
                    onClick={() => navigate(`trace/${b.batch_id}`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#cbb49a] bg-white px-3 py-1.5 text-xs font-semibold text-[#4b3523] hover:bg-[#f2e8dc]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> View
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Add Batch Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={offlineMode ? 'Save Offline Draft' : 'New Harvest Batch'}
        subtitle="Use the form or speak in Hindi to fill it quickly."
        maxWidth="max-w-lg"
      >
        <div className="mb-4 rounded-xl border border-[#d6c3ad] bg-[#f1e5d5] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#4b3523]">Hindi Voice Entry</span>
            <button
              type="button"
              onClick={startHindiVoice}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                listening ? 'bg-[#8c2d23] text-white animate-pulse' : 'bg-[#5c3a1e] text-[#faf4ec]'
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {listening ? 'Listening…' : 'Speak'}
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {HINDI_SAMPLE_PROMPTS.map((p) => (
              <button
                key={p.text}
                type="button"
                onClick={() => parseHindiVoice(p.text)}
                className="rounded-lg border border-[#d2bfa7] bg-[#faf4ec] px-2.5 py-1 text-[11px] font-semibold text-[#4b3523] hover:bg-[#e7d8c5]"
              >
                {p.text}
              </button>
            ))}
          </div>
          {voiceTranscript && (
            <p className="mt-2 font-mono text-[11px] text-[#5c3a1e]">Heard: "{voiceTranscript}"</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs font-semibold text-[#4b3523]">
              Crop
              <input
                list="crop-presets"
                required
                value={form.crop}
                onChange={(e) => setForm({ ...form, crop: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
              />
              <datalist id="crop-presets">
                {Object.keys(CROP_PRESETS).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label className="block text-xs font-semibold text-[#4b3523]">
              Quantity
              <input
                type="number"
                min="1"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-[#4b3523]">
              Unit
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
              >
                <option value="kg">kg</option>
                <option value="quintal">quintal</option>
                <option value="crates">crates</option>
                <option value="ton">ton</option>
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#4b3523]">
              Farm
              <select
                value={form.farm_id}
                onChange={(e) => setForm({ ...form, farm_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
              >
                {state?.farms.map((f) => (
                  <option key={f.farm_id} value={f.farm_id}>
                    {f.name} ({f.district})
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#4b3523]">
              Harvest Date
              <input
                type="date"
                required
                value={form.harvest_date}
                onChange={(e) => setForm({ ...form, harvest_date: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>

          <label className="flex items-center gap-3 text-xs font-semibold text-[#4b3523]">
            <img
              src={form.photo || getCropImage(form.crop)}
              alt="Preview"
              className="h-10 w-14 rounded-lg object-cover border border-[#d6c3ad]"
            />
            <span className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#cbb49a] bg-white px-3 py-2 text-xs font-semibold hover:bg-[#f2e8dc]">
              <Upload className="h-3.5 w-3.5" /> Optional Photo
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[#cbb49a] px-4 py-2 text-xs font-semibold text-[#4b3523]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#5c3a1e] px-5 py-2 text-xs font-bold text-[#faf4ec] hover:bg-[#432813]"
            >
              {offlineMode ? 'Save Draft' : 'Create Batch'}
            </button>
          </div>
        </form>
      </Modal>

      <QrLabelModal
        open={Boolean(qrBatch)}
        onClose={() => setQrBatch(null)}
        batch={qrBatch}
        farm={state?.farms.find((f) => f.farm_id === qrBatch?.farm_id)}
        onOpenTrace={(id) => navigate(`trace/${id}`)}
      />
    </div>
  );
}

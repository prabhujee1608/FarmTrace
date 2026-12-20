import React, { useState } from 'react';
import {
  CloudOff,
  ExternalLink,
  MapPin,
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
  { text: '500 किलो टमाटर', crop: 'Tomatoes', qty: 500, unit: 'kg', variety: 'Pusa Ruby' },
  { text: '1000 किलो गेहूं', crop: 'Wheat', qty: 1000, unit: 'kg', variety: 'Sharbati' },
  { text: '300 किलो आलू', crop: 'Potatoes', qty: 300, unit: 'kg', variety: 'Kufri Jyoti' },
  { text: '400 किलो प्याज', crop: 'Onions', qty: 400, unit: 'kg', variety: 'Nashik Red' },
];

export function FarmerDashboard({ navigate }) {
  const {
    state,
    activeUser,
    offlineMode,
    createBatch,
    syncOfflineQueue,
    showToast,
  } = useStore();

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
    reader.onload = () => {
      setForm((f) => ({ ...f, photo: reader.result }));
    };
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
    else if (lower.includes('धान') || lower.includes('चावल') || lower.includes('paddy') || lower.includes('basmati')) crop = 'Basmati Paddy';
    else if (lower.includes('आम') || lower.includes('mango')) crop = 'Alphonso Mangoes';
    else if (lower.includes('प्याज') || lower.includes('onion')) crop = 'Onions';
    else if (lower.includes('सेब') || lower.includes('apple')) crop = 'Apples';

    setForm((f) => ({
      ...f,
      crop,
      quantity: numMatch ? Number(numMatch[1]) : f.quantity,
      unit: lower.includes('क्विंटल') || lower.includes('quintal') ? 'quintal' : 'kg',
    }));
    showToast(`Hindi voice parsed: "${transcript}"`, 'info');
  };

  const startHindiVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      // Friendly fallback for browsers without Web Speech API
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
        const text = event.results?.[0]?.[0]?.transcript || '';
        parseHindiVoice(text);
        setListening(false);
      };
      recog.onerror = () => {
        setListening(false);
        showToast('Microphone unavailable — tap a quick Hindi prompt below!', 'warning');
      };
      recog.onend = () => setListening(false);
      recog.start();
    } catch {
      setListening(false);
      showToast('Voice API unavailable — use a quick Hindi prompt chip.', 'warning');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.crop.trim() || Number(form.quantity) <= 0) return;
    const result = await createBatch(form);
    setCreateOpen(false);
    setVoiceTranscript('');
    setForm((f) => ({ ...f, notes: '', photo: '' }));
    if (result && !result.offline) {
      setQrBatch(result);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 pb-16">
      <SectionHeader
        eyebrow={`Farmer Workspace · ${activeUser?.org || 'Green Valley Farm'}`}
        title="Register Harvest Batches & QR Labels"
        description="Create digital identities for every harvest lot, print tamper-evident QR labels, or save offline drafts when rural connectivity drops."
        actions={
          <>
            {offlineQueue.length > 0 && (
              <button
                onClick={syncOfflineQueue}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-100 px-4 py-2.5 text-sm font-bold text-amber-900 transition hover:bg-amber-200"
              >
                <RefreshCw className="h-4 w-4" />
                Sync {offlineQueue.length} Offline Draft{offlineQueue.length > 1 ? 's' : ''}
              </button>
            )}
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#14532d]"
            >
              <Plus className="h-4 w-4" />
              New Harvest Batch
            </button>
          </>
        }
      />

      {/* Offline Banner */}
      {offlineMode && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
          <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div className="text-sm">
            <p className="font-bold">Offline-First Capture Active</p>
            <p className="text-xs text-amber-900">
              Any new harvest batch will be saved locally as a draft in your pending sync queue. Toggle Online in the top bar and click <strong>Sync Offline Drafts</strong> to publish & anchor hashes.
            </p>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Sprout} label="Registered Batches" value={batches.length} sub="Unique FT-2026 IDs" tone="emerald" />
        <StatCard icon={MapPin} label="Verified Farms" value={state?.farms.length || 0} sub="Off-chain contact privacy" tone="sky" />
        <StatCard icon={QrCode} label="Total Harvest Logged" value={`${totalKg.toLocaleString('en-IN')} kg`} sub="Across active lots" tone="indigo" />
        <StatCard
          icon={CloudOff}
          label="Offline Drafts"
          value={offlineQueue.length}
          sub={offlineQueue.length ? 'Waiting to sync' : 'All synced & hashed'}
          tone={offlineQueue.length ? 'amber' : 'emerald'}
        />
      </div>

      {/* Offline Draft Queue */}
      {offlineQueue.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-extrabold text-amber-950">
                Pending Offline Drafts ({offlineQueue.length})
              </h2>
              <p className="text-xs text-amber-900/80">
                Not yet anchored or visible publicly until synced and validated.
              </p>
            </div>
            <button
              onClick={syncOfflineQueue}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Sync Now
            </button>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {offlineQueue.map((d) => (
              <div key={d.draft_id} className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-xs">
                <p className="font-bold text-[#142318]">{d.label}</p>
                <p className="text-[11px] text-stone-500">Draft saved · Harvest {formatDate(d.data.harvest_date)}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Batch List */}
      <div className="grid gap-4 md:grid-cols-2">
        {batches.map((b) => {
          const farm = state.farms.find((f) => f.farm_id === b.farm_id);
          return (
            <Card key={b.batch_id} className="overflow-hidden">
              <div className="flex flex-col sm:flex-row">
                <img
                  src={b.photo}
                  alt={b.crop}
                  className="h-36 w-full object-cover sm:h-auto sm:w-36 shrink-0"
                />
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-bold text-emerald-700">{b.batch_id}</p>
                        <h3 className="font-display text-lg font-extrabold text-[#142318]">
                          {b.crop}
                        </h3>
                      </div>
                      <Badge label={b.status} />
                    </div>
                    <p className="mt-1 text-xs text-stone-600">
                      {b.quantity} {b.unit} · {b.grade} · {b.variety}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {farm ? `${farm.name}, ${farm.district}, ${farm.state}` : 'Farm'} · {formatDate(b.harvest_date)}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => setQrBatch(b)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#166534] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#14532d]"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      QR Label
                    </button>
                    <button
                      onClick={() => navigate(`trace/${b.batch_id}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Public Page
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Create Batch Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={offlineMode ? 'Save Offline Harvest Draft' : 'Register New Harvest Batch'}
        subtitle="Generates a unique Batch ID, QR code & SHA-256 record hash."
        maxWidth="max-w-xl"
      >
        {/* Hindi Voice Assistant Strip */}
        <div className="mb-4 rounded-xl border border-emerald-200 bg-[#f2f8f0] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-emerald-900">Hindi Voice Entry (आवाज़ से जोड़ें)</p>
              <p className="text-[11px] text-emerald-800/80">
                Speak e.g. "500 किलो टमाटर" or tap a quick Hindi sample below.
              </p>
            </div>
            <button
              type="button"
              onClick={startHindiVoice}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                listening
                  ? 'bg-red-600 text-white animate-pulse'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {listening ? 'Listening…' : 'Speak Hindi'}
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {HINDI_SAMPLE_PROMPTS.map((p) => (
              <button
                key={p.text}
                type="button"
                onClick={() => parseHindiVoice(p.text)}
                className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                🎙 "{p.text}"
              </button>
            ))}
          </div>
          {voiceTranscript && (
            <p className="mt-2 font-mono text-[11px] text-emerald-800">
              Captured: "{voiceTranscript}"
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-stone-700">
              Crop
              <input
                list="crop-presets"
                required
                value={form.crop}
                onChange={(e) => setForm({ ...form, crop: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-[#142318] focus:border-emerald-600 focus:outline-none"
                placeholder="e.g. Tomatoes"
              />
              <datalist id="crop-presets">
                {Object.keys(CROP_PRESETS).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              Variety
              <input
                value={form.variety}
                onChange={(e) => setForm({ ...form, variety: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-[#142318] focus:border-emerald-600 focus:outline-none"
                placeholder="e.g. Pusa Ruby"
              />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-xs font-semibold text-stone-700">
              Quantity
              <input
                type="number"
                min="1"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-[#142318] focus:border-emerald-600 focus:outline-none"
              />
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              Unit
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#142318]"
              >
                <option value="kg">kg</option>
                <option value="quintal">quintal</option>
                <option value="crates">crates</option>
                <option value="ton">ton</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              Grade
              <select
                value={form.grade}
                onChange={(e) => setForm({ ...form, grade: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#142318]"
              >
                <option value="Grade A">Grade A</option>
                <option value="Export Grade">Export Grade</option>
                <option value="Premium">Premium</option>
                <option value="Grade B">Grade B</option>
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-stone-700">
              Farm Location
              <select
                value={form.farm_id}
                onChange={(e) => setForm({ ...form, farm_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-[#142318]"
              >
                {state?.farms.map((f) => (
                  <option key={f.farm_id} value={f.farm_id}>
                    {f.name} — {f.district}, {f.state}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              Harvest Date
              <input
                type="date"
                required
                value={form.harvest_date}
                onChange={(e) => setForm({ ...form, harvest_date: e.target.value })}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-[#142318]"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-stone-700">
            Optional Harvest Photo (stored off-chain)
            <div className="mt-1 flex items-center gap-3">
              <img
                src={form.photo || getCropImage(form.crop)}
                alt="Preview"
                className="h-12 w-16 rounded-lg object-cover border border-stone-200"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50">
                <Upload className="h-3.5 w-3.5" />
                Upload Photo
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>
          </label>

          <label className="block text-xs font-semibold text-stone-700">
            Handling Notes
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Packed in 25 kg ventilated crates."
              className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-[#142318] focus:border-emerald-600 focus:outline-none"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#166534] px-5 py-2 text-xs font-bold text-white hover:bg-[#14532d]"
            >
              {offlineMode ? 'Save Offline Draft' : 'Create Batch & Generate QR'}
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

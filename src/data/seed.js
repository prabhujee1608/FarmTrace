import { deriveTxHash, sha256Hex } from '../utils/crypto';

/**
 * Generates crisp inline SVG crop illustrations (data URLs) so the app
 * never depends on external image URLs that could break or 404.
 */
export function makeCropArtwork(label, bg1, bg2, accent, emoji) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="400" height="240" fill="url(#g)"/>
      <circle cx="335" cy="50" r="85" fill="${accent}" opacity="0.22"/>
      <circle cx="65" cy="210" r="95" fill="${accent}" opacity="0.16"/>
      <rect x="24" y="24" width="352" height="192" rx="18" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.22)"/>
      <text x="200" y="122" font-size="68" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
      <text x="200" y="182" font-family="Inter, sans-serif" font-size="18" font-weight="700" fill="#ffffff" text-anchor="middle" letter-spacing="0.5">${label}</text>
    </svg>
  `.trim();
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export const CROP_PRESETS = {
  Tomatoes: {
    image: makeCropArtwork('Heirloom Tomatoes', '#991b1b', '#dc2626', '#fca5a5', '🍅'),
    defaultUnit: 'kg',
  },
  'Basmati Paddy': {
    image: makeCropArtwork('Basmati Paddy', '#854d0e', '#ca8a04', '#fde047', '🌾'),
    defaultUnit: 'kg',
  },
  'Alphonso Mangoes': {
    image: makeCropArtwork('Alphonso Mangoes', '#c2410c', '#ea580c', '#fed7aa', '🥭'),
    defaultUnit: 'kg',
  },
  Potatoes: {
    image: makeCropArtwork('Organic Potatoes', '#57534e', '#78716c', '#d6d3d1', '🥔'),
    defaultUnit: 'kg',
  },
  Onions: {
    image: makeCropArtwork('Red Onions', '#6b21a8', '#9333ea', '#e9d5ff', '🧅'),
    defaultUnit: 'kg',
  },
  Wheat: {
    image: makeCropArtwork('Sharbati Wheat', '#92400e', '#d97706', '#fef08a', '🌾'),
    defaultUnit: 'kg',
  },
  Apples: {
    image: makeCropArtwork('Himachal Apples', '#9f1239', '#e11d48', '#fecdd3', '🍎'),
    defaultUnit: 'kg',
  },
};

export function getCropImage(crop) {
  const key = Object.keys(CROP_PRESETS).find((k) =>
    String(crop || '').toLowerCase().includes(k.toLowerCase().split(' ')[0])
  );
  if (key) return CROP_PRESETS[key].image;
  return makeCropArtwork(crop || 'Fresh Produce', '#14532d', '#16a34a', '#bbf7d0', '🥬');
}

export async function buildSeedState() {
  const users = [
    {
      user_id: 'usr-farmer-1',
      name: 'Ramesh Yadav',
      role: 'farmer',
      org: 'Green Valley Farm',
      contact: '+91 98XXX-XX210 (Off-chain private)',
      location: 'Barabanki, Uttar Pradesh',
      verification_status: 'Verified',
      wallet: '0x71C7…4E9B',
    },
    {
      user_id: 'usr-farmer-2',
      name: 'Harpreet Kaur',
      role: 'farmer',
      org: 'Satluj Grain Collective',
      contact: '+91 97XXX-XX884 (Off-chain private)',
      location: 'Karnal, Haryana',
      verification_status: 'Verified',
      wallet: '0x29F4…A1C2',
    },
    {
      user_id: 'usr-inspector-1',
      name: 'Dr. Priya Nair',
      role: 'inspector',
      org: 'AgriSure Quality Labs',
      contact: '+91 99XXX-XX102 (Off-chain private)',
      location: 'Lucknow, Uttar Pradesh',
      verification_status: 'Verified',
      wallet: '0x54B1…88D0',
    },
    {
      user_id: 'usr-transporter-1',
      name: 'Vikram Singh',
      role: 'transporter',
      org: 'KisanFresh Logistics',
      contact: '+91 96XXX-XX441 (Off-chain private)',
      location: 'NH-27 Corridor, UP',
      verification_status: 'Verified',
      wallet: '0x9A03…F761',
    },
    {
      user_id: 'usr-distributor-1',
      name: 'Ananya Patel',
      role: 'distributor',
      org: 'FreshMandi Wholesale',
      contact: '+91 98XXX-XX770 (Off-chain private)',
      location: 'Kanpur, Uttar Pradesh',
      verification_status: 'Verified',
      wallet: '0xC41E…32A9',
    },
    {
      user_id: 'usr-retailer-1',
      name: 'Suresh Gupta',
      role: 'retailer',
      org: 'HarvestMart Retail',
      contact: '+91 94XXX-XX309 (Off-chain private)',
      location: 'Lucknow, Uttar Pradesh',
      verification_status: 'Verified',
      wallet: '0xD882…61F3',
    },
    {
      user_id: 'usr-retailer-2',
      name: 'Meera Joshi',
      role: 'retailer',
      org: 'DailyGreens Supermarket',
      contact: '+91 95XXX-XX912 (Off-chain private)',
      location: 'Pune, Maharashtra',
      verification_status: 'Pending',
      wallet: '0x4E19…B908',
    },
    {
      user_id: 'usr-admin-1',
      name: 'Arjun Mehta',
      role: 'admin',
      org: 'FarmTrace Governance',
      contact: 'admin@farmtrace.demo (Off-chain private)',
      location: 'New Delhi',
      verification_status: 'Verified',
      wallet: '0x00F1…A001',
    },
  ];

  const farms = [
    {
      farm_id: 'farm-up-01',
      farmer_user_id: 'usr-farmer-1',
      name: 'Green Valley Farm',
      village: 'Safedabad',
      district: 'Barabanki',
      state: 'Uttar Pradesh',
      area: '6.5 acres',
      certification: 'GAP Registered',
    },
    {
      farm_id: 'farm-hr-02',
      farmer_user_id: 'usr-farmer-2',
      name: 'Satluj Grain Collective',
      village: 'Nilokheri',
      district: 'Karnal',
      state: 'Haryana',
      area: '14 acres',
      certification: 'Organic Transition',
    },
    {
      farm_id: 'farm-mh-03',
      farmer_user_id: 'usr-farmer-1',
      name: 'Konkan Orchard Plot',
      village: 'Dapoli',
      district: 'Ratnagiri',
      state: 'Maharashtra',
      area: '4.2 acres',
      certification: 'GI Tagged Zone',
    },
  ];

  const batches = [
    {
      batch_id: 'FT-2026-001',
      farm_id: 'farm-up-01',
      farmer_id: 'usr-farmer-1',
      crop: 'Heirloom Tomatoes',
      variety: 'Pusa Ruby',
      harvest_date: '2026-12-12',
      quantity: 500,
      unit: 'kg',
      grade: 'Grade A',
      status: 'At Retail',
      recalled: false,
      recall_reason: '',
      photo: CROP_PRESETS.Tomatoes.image,
      notes: 'Hand-picked morning harvest, packed in ventilated 25 kg crates.',
      created_at: '2026-12-12T06:30:00Z',
    },
    {
      batch_id: 'FT-2026-002',
      farm_id: 'farm-hr-02',
      farmer_id: 'usr-farmer-2',
      crop: 'Basmati Paddy',
      variety: 'Pusa 1121',
      harvest_date: '2026-12-14',
      quantity: 1200,
      unit: 'kg',
      grade: 'Export Grade',
      status: 'In Transit',
      recalled: false,
      recall_reason: '',
      photo: CROP_PRESETS['Basmati Paddy'].image,
      notes: 'Low-moisture grain lot stored in breathable jute sacks.',
      created_at: '2026-12-14T07:15:00Z',
    },
    {
      batch_id: 'FT-2026-003',
      farm_id: 'farm-mh-03',
      farmer_id: 'usr-farmer-1',
      crop: 'Alphonso Mangoes',
      variety: 'Ratnagiri GI',
      harvest_date: '2026-12-16',
      quantity: 350,
      unit: 'kg',
      grade: 'Premium',
      status: 'Needs Review',
      recalled: false,
      recall_reason: '',
      photo: CROP_PRESETS['Alphonso Mangoes'].image,
      notes: 'Early orchard batch awaiting secondary ripeness review.',
      created_at: '2026-12-16T05:45:00Z',
    },
    {
      batch_id: 'FT-2026-004',
      farm_id: 'farm-up-01',
      farmer_id: 'usr-farmer-1',
      crop: 'Organic Potatoes',
      variety: 'Kufri Jyoti',
      harvest_date: '2026-12-19',
      quantity: 800,
      unit: 'kg',
      grade: 'Grade A',
      status: 'Harvested',
      recalled: false,
      recall_reason: '',
      photo: CROP_PRESETS.Potatoes.image,
      notes: 'Freshly dug and cured; awaiting initial quality inspection.',
      created_at: '2026-12-19T08:00:00Z',
    },
  ];

  const qualityChecks = [
    {
      check_id: 'qc-001',
      batch_id: 'FT-2026-001',
      inspector_id: 'usr-inspector-1',
      result: 'Pass',
      measurements: {
        moisture: '93.4%',
        brix: '5.1 °Bx',
        pesticide: 'Below MRL (Compliant)',
        temperature: '12.5 °C',
        visualGrade: 'Grade A — Firm, Uniform Red',
      },
      evidence_uri: 'ipfs://QmTomatoLabReportFT2026001.pdf',
      evidence_label: 'AgriSure Lab Certificate #AS-8842',
      notes: 'No fungal spots or bruising detected. Cleared for cold-chain dispatch.',
      checked_at: '2026-12-12T10:15:00Z',
    },
    {
      check_id: 'qc-002',
      batch_id: 'FT-2026-002',
      inspector_id: 'usr-inspector-1',
      result: 'Pass',
      measurements: {
        moisture: '13.2%',
        grainLength: '8.3 mm avg',
        pesticide: 'Zero Residue Detected',
        temperature: '21.0 °C',
        visualGrade: 'Export Grade — Clean Lot',
      },
      evidence_uri: 'ipfs://QmBasmatiCertFT2026002.pdf',
      evidence_label: 'Moisture & Grain Cert #AS-8910',
      notes: 'Passes moisture threshold (<14%) for bulk freight.',
      checked_at: '2026-12-14T11:30:00Z',
    },
    {
      check_id: 'qc-003',
      batch_id: 'FT-2026-003',
      inspector_id: 'usr-inspector-1',
      result: 'Needs Review',
      measurements: {
        moisture: '81.0%',
        brix: '14.2 °Bx',
        pesticide: 'Pending Re-test',
        temperature: '19.4 °C',
        visualGrade: 'Mixed Maturity (12% unripe)',
      },
      evidence_uri: '',
      evidence_label: '',
      notes: 'Secondary sample requested before dispatch approval. Hold release.',
      checked_at: '2026-12-16T12:20:00Z',
    },
  ];

  const transfers = [
    {
      transfer_id: 'trf-001',
      batch_id: 'FT-2026-001',
      sender_id: 'usr-farmer-1',
      receiver_id: 'usr-transporter-1',
      stage: 'Farm → Transporter',
      from_location: 'Green Valley Farm, Barabanki',
      to_location: 'KisanFresh Cold Hub, Lucknow',
      dispatch_qty: 500,
      received_qty: 500,
      unit: 'kg',
      vehicle: 'UP-32-KT-4412 (Reefer 12°C)',
      status: 'Confirmed',
      mismatch_kg: 0,
      dispatched_at: '2026-12-12T13:00:00Z',
      received_at: '2026-12-12T15:10:00Z',
      notes: 'All 20 crates sealed with tamper-evident tag #SE-104.',
    },
    {
      transfer_id: 'trf-002',
      batch_id: 'FT-2026-001',
      sender_id: 'usr-transporter-1',
      receiver_id: 'usr-distributor-1',
      stage: 'Transporter → Distributor',
      from_location: 'KisanFresh Cold Hub, Lucknow',
      to_location: 'FreshMandi Wholesale, Kanpur',
      dispatch_qty: 500,
      received_qty: 495,
      unit: 'kg',
      vehicle: 'UP-32-KT-4412 (Reefer 12°C)',
      status: 'Mismatch Flagged',
      mismatch_kg: 5,
      dispatched_at: '2026-12-13T06:00:00Z',
      received_at: '2026-12-13T09:45:00Z',
      notes: '5 kg weight difference recorded at weighbridge (moisture loss + 2 crushed crates). Flagged automatically for audit.',
    },
    {
      transfer_id: 'trf-003',
      batch_id: 'FT-2026-001',
      sender_id: 'usr-distributor-1',
      receiver_id: 'usr-retailer-1',
      stage: 'Distributor → Retailer',
      from_location: 'FreshMandi Wholesale, Kanpur',
      to_location: 'HarvestMart Retail, Lucknow',
      dispatch_qty: 495,
      received_qty: 495,
      unit: 'kg',
      vehicle: 'UP-78-FM-2201',
      status: 'Confirmed',
      mismatch_kg: 0,
      dispatched_at: '2026-12-14T05:30:00Z',
      received_at: '2026-12-14T08:15:00Z',
      notes: 'Store intake complete. Retail QR shelf labels printed.',
    },
    {
      transfer_id: 'trf-004',
      batch_id: 'FT-2026-002',
      sender_id: 'usr-farmer-2',
      receiver_id: 'usr-distributor-1',
      stage: 'Farm → Distributor',
      from_location: 'Satluj Grain Collective, Karnal',
      to_location: 'FreshMandi Wholesale, Kanpur',
      dispatch_qty: 1200,
      received_qty: null,
      unit: 'kg',
      vehicle: 'HR-05-GR-7820',
      status: 'Pending',
      mismatch_kg: 0,
      dispatched_at: '2026-12-15T09:00:00Z',
      received_at: null,
      notes: 'In transit via NH-44. Awaiting receiver confirmation.',
    },
  ];

  const priceEvents = [
    {
      price_id: 'prc-001',
      batch_id: 'FT-2026-001',
      stage: 'Farm-Gate Sale',
      seller_id: 'usr-farmer-1',
      buyer_id: 'usr-distributor-1',
      amount: 18,
      currency: 'INR',
      unit: 'kg',
      quantity: 500,
      event_time: '2026-12-12T12:45:00Z',
      note: 'Disclosed farm-gate procurement price.',
    },
    {
      price_id: 'prc-002',
      batch_id: 'FT-2026-001',
      stage: 'Wholesale Price',
      seller_id: 'usr-distributor-1',
      buyer_id: 'usr-retailer-1',
      amount: 26,
      currency: 'INR',
      unit: 'kg',
      quantity: 495,
      event_time: '2026-12-13T16:10:00Z',
      note: 'Includes cold transport, grading & mandi fee.',
    },
    {
      price_id: 'prc-003',
      batch_id: 'FT-2026-001',
      stage: 'Retail Shelf Price',
      seller_id: 'usr-retailer-1',
      buyer_id: null,
      amount: 38,
      currency: 'INR',
      unit: 'kg',
      quantity: 495,
      event_time: '2026-12-14T09:00:00Z',
      note: 'Disclosed consumer retail price at HarvestMart.',
    },
    {
      price_id: 'prc-004',
      batch_id: 'FT-2026-002',
      stage: 'Farm-Gate Sale',
      seller_id: 'usr-farmer-2',
      buyer_id: 'usr-distributor-1',
      amount: 46,
      currency: 'INR',
      unit: 'kg',
      quantity: 1200,
      event_time: '2026-12-15T08:30:00Z',
      note: 'Disclosed mandi purchase price (Pusa 1121).',
    },
  ];

  // Build tamper-evident AuditEvents with real SHA-256 hashes
  const rawAudit = [
    {
      event_id: 'evt-001',
      batch_id: 'FT-2026-001',
      event_type: 'BATCH_CREATED',
      actor_id: 'usr-farmer-1',
      created_at: '2026-12-12T06:30:00Z',
      summary: 'Harvest batch registered: 500 kg Heirloom Tomatoes (Barabanki, UP)',
      payload: { batch_id: 'FT-2026-001', crop: 'Heirloom Tomatoes', quantity: 500, unit: 'kg', harvest_date: '2026-12-12', farm: 'farm-up-01' },
    },
    {
      event_id: 'evt-002',
      batch_id: 'FT-2026-001',
      event_type: 'QUALITY_CHECK',
      actor_id: 'usr-inspector-1',
      created_at: '2026-12-12T10:15:00Z',
      summary: 'Quality inspection recorded: Pass (AgriSure Lab Certificate #AS-8842)',
      payload: { check_id: 'qc-001', batch_id: 'FT-2026-001', result: 'Pass', evidence_uri: 'ipfs://QmTomatoLabReportFT2026001.pdf' },
    },
    {
      event_id: 'evt-003',
      batch_id: 'FT-2026-001',
      event_type: 'PRICE_MILESTONE',
      actor_id: 'usr-farmer-1',
      created_at: '2026-12-12T12:45:00Z',
      summary: 'Disclosed price milestone: Farm-Gate Sale at ₹18/kg',
      payload: { price_id: 'prc-001', batch_id: 'FT-2026-001', stage: 'Farm-Gate Sale', amount: 18, currency: 'INR', unit: 'kg' },
    },
    {
      event_id: 'evt-004',
      batch_id: 'FT-2026-001',
      event_type: 'TRANSFER_CONFIRMED',
      actor_id: 'usr-transporter-1',
      created_at: '2026-12-12T15:10:00Z',
      summary: 'Handover confirmed: Farm → Transporter (500 kg / 500 kg)',
      payload: { transfer_id: 'trf-001', batch_id: 'FT-2026-001', dispatch_qty: 500, received_qty: 500, status: 'Confirmed' },
    },
    {
      event_id: 'evt-005',
      batch_id: 'FT-2026-001',
      event_type: 'QUANTITY_MISMATCH',
      actor_id: 'usr-distributor-1',
      created_at: '2026-12-13T09:45:00Z',
      summary: 'Alert: 5 kg mismatch flagged (500 kg dispatched → 495 kg received)',
      payload: { transfer_id: 'trf-002', batch_id: 'FT-2026-001', dispatch_qty: 500, received_qty: 495, mismatch_kg: 5 },
    },
    {
      event_id: 'evt-006',
      batch_id: 'FT-2026-001',
      event_type: 'PRICE_MILESTONE',
      actor_id: 'usr-distributor-1',
      created_at: '2026-12-13T16:10:00Z',
      summary: 'Disclosed price milestone: Wholesale Price at ₹26/kg',
      payload: { price_id: 'prc-002', batch_id: 'FT-2026-001', stage: 'Wholesale Price', amount: 26, currency: 'INR', unit: 'kg' },
    },
    {
      event_id: 'evt-007',
      batch_id: 'FT-2026-001',
      event_type: 'RETAIL_INTAKE',
      actor_id: 'usr-retailer-1',
      created_at: '2026-12-14T08:15:00Z',
      summary: 'Retail intake confirmed at HarvestMart Retail (495 kg)',
      payload: { transfer_id: 'trf-003', batch_id: 'FT-2026-001', dispatch_qty: 495, received_qty: 495, status: 'Confirmed' },
    },
    {
      event_id: 'evt-008',
      batch_id: 'FT-2026-001',
      event_type: 'PRICE_MILESTONE',
      actor_id: 'usr-retailer-1',
      created_at: '2026-12-14T09:00:00Z',
      summary: 'Disclosed price milestone: Retail Shelf Price at ₹38/kg',
      payload: { price_id: 'prc-003', batch_id: 'FT-2026-001', stage: 'Retail Shelf Price', amount: 38, currency: 'INR', unit: 'kg' },
    },
    {
      event_id: 'evt-009',
      batch_id: 'FT-2026-002',
      event_type: 'BATCH_CREATED',
      actor_id: 'usr-farmer-2',
      created_at: '2026-12-14T07:15:00Z',
      summary: 'Harvest batch registered: 1200 kg Basmati Paddy (Karnal, Haryana)',
      payload: { batch_id: 'FT-2026-002', crop: 'Basmati Paddy', quantity: 1200, unit: 'kg', harvest_date: '2026-12-14', farm: 'farm-hr-02' },
    },
    {
      event_id: 'evt-010',
      batch_id: 'FT-2026-002',
      event_type: 'QUALITY_CHECK',
      actor_id: 'usr-inspector-1',
      created_at: '2026-12-14T11:30:00Z',
      summary: 'Quality inspection recorded: Pass (Moisture & Grain Cert #AS-8910)',
      payload: { check_id: 'qc-002', batch_id: 'FT-2026-002', result: 'Pass', evidence_uri: 'ipfs://QmBasmatiCertFT2026002.pdf' },
    },
    {
      event_id: 'evt-011',
      batch_id: 'FT-2026-002',
      event_type: 'TRANSFER_DISPATCHED',
      actor_id: 'usr-farmer-2',
      created_at: '2026-12-15T09:00:00Z',
      summary: 'Dispatch recorded: 1200 kg en route to FreshMandi Wholesale',
      payload: { transfer_id: 'trf-004', batch_id: 'FT-2026-002', dispatch_qty: 1200, status: 'Pending' },
    },
    {
      event_id: 'evt-012',
      batch_id: 'FT-2026-003',
      event_type: 'BATCH_CREATED',
      actor_id: 'usr-farmer-1',
      created_at: '2026-12-16T05:45:00Z',
      summary: 'Harvest batch registered: 350 kg Alphonso Mangoes (Ratnagiri, MH)',
      payload: { batch_id: 'FT-2026-003', crop: 'Alphonso Mangoes', quantity: 350, unit: 'kg', harvest_date: '2026-12-16', farm: 'farm-mh-03' },
    },
    {
      event_id: 'evt-013',
      batch_id: 'FT-2026-003',
      event_type: 'QUALITY_CHECK',
      actor_id: 'usr-inspector-1',
      created_at: '2026-12-16T12:20:00Z',
      summary: 'Quality inspection flagged: Needs Review (Secondary re-test requested)',
      payload: { check_id: 'qc-003', batch_id: 'FT-2026-003', result: 'Needs Review', evidence_uri: '' },
    },
    {
      event_id: 'evt-014',
      batch_id: 'FT-2026-004',
      event_type: 'BATCH_CREATED',
      actor_id: 'usr-farmer-1',
      created_at: '2026-12-19T08:00:00Z',
      summary: 'Harvest batch registered: 800 kg Organic Potatoes (Barabanki, UP)',
      payload: { batch_id: 'FT-2026-004', crop: 'Organic Potatoes', quantity: 800, unit: 'kg', harvest_date: '2026-12-19', farm: 'farm-up-01' },
    },
  ];

  const auditEvents = [];
  for (let i = 0; i < rawAudit.length; i++) {
    const item = rawAudit[i];
    const record_hash = await sha256Hex(item.payload);
    const tx_hash = await deriveTxHash(record_hash, item.created_at, i + 1);
    auditEvents.push({
      ...item,
      record_hash,
      tx_hash,
      network: 'Polygon Amoy Testnet (Simulated)',
      block_number: 18421050 + i * 17,
      anchored: true,
    });
  }

  return {
    version: 1,
    users,
    farms,
    batches,
    qualityChecks,
    transfers,
    priceEvents,
    auditEvents,
    offlineQueue: [],
    lastTraceMs: 142,
    traceCount: 1,
  };
}

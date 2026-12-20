import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { buildSeedState, getCropImage } from '../data/seed';
import { deriveTxHash, sha256Hex } from '../utils/crypto';
import { generateBatchId } from '../utils/format';

const STORAGE_KEY = 'farmtrace_state_v1';
const USER_KEY = 'farmtrace_active_user_v1';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeUserId, setActiveUserId] = useState(() => {
    return localStorage.getItem(USER_KEY) || 'usr-farmer-1';
  });
  const [offlineMode, setOfflineMode] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  // Initial load from localStorage or seeded demo state
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.batches && parsed.auditEvents) {
            if (mounted) {
              setState(parsed);
              setLoading(false);
            }
            return;
          }
        }
      } catch (e) {
        console.warn('Could not load saved FarmTrace state, re-seeding:', e);
      }
      const seeded = await buildSeedState();
      if (mounted) {
        setState(seeded);
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to persist state to localStorage:', e);
    }
  }, [state]);

  useEffect(() => {
    if (activeUserId) {
      localStorage.setItem(USER_KEY, activeUserId);
    }
  }, [activeUserId]);

  const activeUser = state?.users.find((u) => u.user_id === activeUserId) || state?.users[0] || null;

  const appendAuditEvent = useCallback(async (prev, { batch_id, event_type, actor_id, summary, payload }) => {
    const created_at = new Date().toISOString();
    const record_hash = await sha256Hex(payload);
    const seq = prev.auditEvents.length + 1;
    const tx_hash = await deriveTxHash(record_hash, created_at, seq);
    const evt = {
      event_id: `evt-${String(seq).padStart(3, '0')}-${Math.random().toString(36).slice(2, 5)}`,
      batch_id,
      event_type,
      actor_id,
      created_at,
      summary,
      payload,
      record_hash,
      tx_hash,
      network: 'Polygon Amoy Testnet (Simulated)',
      block_number: 18421050 + seq * 17,
      anchored: true,
    };
    return evt;
  }, []);

  const resetDemoData = useCallback(async () => {
    const seeded = await buildSeedState();
    setState(seeded);
    setActiveUserId('usr-farmer-1');
    setOfflineMode(false);
    showToast('Demo data reset to original blueprint scenario.', 'info');
  }, [showToast]);

  const createBatch = useCallback(
    async (form) => {
      if (!state) return null;
      if (offlineMode) {
        const draft = {
          draft_id: 'draft-' + Date.now(),
          type: 'BATCH_CREATE',
          actor_id: activeUser?.user_id || 'usr-farmer-1',
          created_at: new Date().toISOString(),
          label: `${form.quantity} ${form.unit} ${form.crop}`,
          data: form,
        };
        setState((prev) => ({
          ...prev,
          offlineQueue: [draft, ...(prev.offlineQueue || [])],
        }));
        showToast('Saved offline as draft. Sync when connectivity returns.', 'warning');
        return { offline: true, draft };
      }

      const batch_id = generateBatchId(state.batches);
      const created_at = new Date().toISOString();
      const farm =
        state.farms.find((f) => f.farm_id === form.farm_id) ||
        state.farms[0];
      const newBatch = {
        batch_id,
        farm_id: farm.farm_id,
        farmer_id: activeUser?.user_id || 'usr-farmer-1',
        crop: form.crop.trim(),
        variety: form.variety?.trim() || 'Standard',
        harvest_date: form.harvest_date,
        quantity: Number(form.quantity),
        unit: form.unit || 'kg',
        grade: form.grade || 'Grade A',
        status: 'Harvested',
        recalled: false,
        recall_reason: '',
        photo: form.photo || getCropImage(form.crop),
        notes: form.notes?.trim() || '',
        created_at,
      };
      const payload = {
        batch_id,
        crop: newBatch.crop,
        quantity: newBatch.quantity,
        unit: newBatch.unit,
        harvest_date: newBatch.harvest_date,
        farm: newBatch.farm_id,
      };
      const evt = await appendAuditEvent(state, {
        batch_id,
        event_type: 'BATCH_CREATED',
        actor_id: newBatch.farmer_id,
        summary: `Harvest batch registered: ${newBatch.quantity} ${newBatch.unit} ${newBatch.crop} (${farm.district}, ${farm.state})`,
        payload,
      });

      setState((prev) => ({
        ...prev,
        batches: [newBatch, ...prev.batches],
        auditEvents: [...prev.auditEvents, evt],
      }));
      showToast(`Batch ${batch_id} created with QR code & SHA-256 anchor!`);
      return newBatch;
    },
    [state, activeUser, offlineMode, appendAuditEvent, showToast]
  );

  const addQualityCheck = useCallback(
    async (form) => {
      if (!state) return null;
      const check_id = 'qc-' + String(state.qualityChecks.length + 1).padStart(3, '0') + '-' + Date.now().toString().slice(-3);
      const checked_at = new Date().toISOString();
      const qc = {
        check_id,
        batch_id: form.batch_id,
        inspector_id: activeUser?.user_id || 'usr-inspector-1',
        result: form.result,
        measurements: {
          moisture: form.moisture || '—',
          brix: form.brix || '—',
          pesticide: form.pesticide || 'Pending',
          temperature: form.temperature || '—',
          visualGrade: form.visualGrade || 'Inspected',
        },
        evidence_uri: form.evidence_uri?.trim() || '',
        evidence_label: form.evidence_label?.trim() || (form.evidence_uri ? 'Attached Lab Evidence' : ''),
        notes: form.notes?.trim() || '',
        checked_at,
      };
      const nextStatus =
        form.result === 'Pass'
          ? 'Inspected'
          : form.result === 'Fail'
          ? 'Failed'
          : 'Needs Review';

      const payload = {
        check_id,
        batch_id: form.batch_id,
        result: form.result,
        evidence_uri: qc.evidence_uri,
      };
      const evt = await appendAuditEvent(state, {
        batch_id: form.batch_id,
        event_type: 'QUALITY_CHECK',
        actor_id: qc.inspector_id,
        summary: `Quality inspection recorded: ${form.result}${qc.evidence_label ? ` (${qc.evidence_label})` : ' (No certificate attached)'}`,
        payload,
      });

      setState((prev) => ({
        ...prev,
        qualityChecks: [qc, ...prev.qualityChecks],
        batches: prev.batches.map((b) =>
          b.batch_id === form.batch_id && b.status !== 'Recalled'
            ? { ...b, status: b.status === 'At Retail' ? b.status : nextStatus }
            : b
        ),
        auditEvents: [...prev.auditEvents, evt],
      }));
      showToast(`Quality check (${form.result}) saved for ${form.batch_id}.`);
      return qc;
    },
    [state, activeUser, appendAuditEvent, showToast]
  );

  const createTransfer = useCallback(
    async (form) => {
      if (!state) return null;
      const transfer_id = 'trf-' + String(state.transfers.length + 1).padStart(3, '0') + '-' + Date.now().toString().slice(-3);
      const dispatched_at = new Date().toISOString();
      const sender = state.users.find((u) => u.user_id === (form.sender_id || activeUser?.user_id));
      const receiver = state.users.find((u) => u.user_id === form.receiver_id);
      const batch = state.batches.find((b) => b.batch_id === form.batch_id);

      const trf = {
        transfer_id,
        batch_id: form.batch_id,
        sender_id: sender?.user_id || activeUser?.user_id,
        receiver_id: form.receiver_id,
        stage: `${sender ? sender.role.charAt(0).toUpperCase() + sender.role.slice(1) : 'Sender'} → ${receiver ? receiver.role.charAt(0).toUpperCase() + receiver.role.slice(1) : 'Receiver'}`,
        from_location: form.from_location || sender?.org || 'Origin',
        to_location: form.to_location || receiver?.org || 'Destination',
        dispatch_qty: Number(form.dispatch_qty),
        received_qty: null,
        unit: batch?.unit || 'kg',
        vehicle: form.vehicle?.trim() || 'Not specified',
        status: 'Pending',
        mismatch_kg: 0,
        dispatched_at,
        received_at: null,
        notes: form.notes?.trim() || '',
      };

      const evt = await appendAuditEvent(state, {
        batch_id: form.batch_id,
        event_type: 'TRANSFER_DISPATCHED',
        actor_id: trf.sender_id,
        summary: `Dispatch initiated: ${trf.dispatch_qty} ${trf.unit} (${trf.from_location} → ${trf.to_location})`,
        payload: {
          transfer_id,
          batch_id: form.batch_id,
          dispatch_qty: trf.dispatch_qty,
          status: 'Pending',
        },
      });

      setState((prev) => ({
        ...prev,
        transfers: [trf, ...prev.transfers],
        batches: prev.batches.map((b) =>
          b.batch_id === form.batch_id && !b.recalled ? { ...b, status: 'In Transit' } : b
        ),
        auditEvents: [...prev.auditEvents, evt],
      }));
      showToast(`Handover dispatched for ${form.batch_id}. Awaiting receiver confirmation.`);
      return trf;
    },
    [state, activeUser, appendAuditEvent, showToast]
  );

  const confirmTransfer = useCallback(
    async ({ transfer_id, received_qty, action = 'confirm', notes = '' }) => {
      if (!state) return null;
      const trf = state.transfers.find((t) => t.transfer_id === transfer_id);
      if (!trf) return null;

      const receiver = state.users.find((u) => u.user_id === trf.receiver_id);
      const recvQty = Number(received_qty);
      const mismatch_kg = action === 'reject' ? trf.dispatch_qty : Math.abs(trf.dispatch_qty - recvQty);
      const status =
        action === 'reject'
          ? 'Rejected'
          : mismatch_kg > 0
          ? 'Mismatch Flagged'
          : 'Confirmed';

      const received_at = new Date().toISOString();
      const updated = {
        ...trf,
        received_qty: action === 'reject' ? 0 : recvQty,
        mismatch_kg: Number(mismatch_kg.toFixed(2)),
        status,
        received_at,
        notes: notes ? `${trf.notes ? trf.notes + ' | ' : ''}Receiver: ${notes}` : trf.notes,
      };

      let nextBatchStatus = null;
      if (action !== 'reject') {
        if (receiver?.role === 'retailer') nextBatchStatus = 'At Retail';
        else if (receiver?.role === 'distributor') nextBatchStatus = 'At Distributor';
      }

      const eventType =
        action === 'reject'
          ? 'TRANSFER_REJECTED'
          : mismatch_kg > 0
          ? 'QUANTITY_MISMATCH'
          : receiver?.role === 'retailer'
          ? 'RETAIL_INTAKE'
          : 'TRANSFER_CONFIRMED';

      const summary =
        action === 'reject'
          ? `Handover rejected by ${receiver?.org || 'Receiver'}`
          : mismatch_kg > 0
          ? `Alert: ${mismatch_kg} ${trf.unit} mismatch flagged (${trf.dispatch_qty} ${trf.unit} dispatched → ${recvQty} ${trf.unit} received)`
          : receiver?.role === 'retailer'
          ? `Retail intake confirmed at ${receiver?.org || 'Retailer'} (${recvQty} ${trf.unit})`
          : `Handover confirmed: ${trf.stage} (${recvQty} ${trf.unit} / ${trf.dispatch_qty} ${trf.unit})`;

      const evt = await appendAuditEvent(state, {
        batch_id: trf.batch_id,
        event_type: eventType,
        actor_id: activeUser?.user_id || trf.receiver_id,
        summary,
        payload: {
          transfer_id,
          batch_id: trf.batch_id,
          dispatch_qty: trf.dispatch_qty,
          received_qty: updated.received_qty,
          mismatch_kg: updated.mismatch_kg,
          status,
        },
      });

      setState((prev) => ({
        ...prev,
        transfers: prev.transfers.map((t) => (t.transfer_id === transfer_id ? updated : t)),
        batches: prev.batches.map((b) =>
          b.batch_id === trf.batch_id && nextBatchStatus && !b.recalled
            ? { ...b, status: nextBatchStatus }
            : b
        ),
        auditEvents: [...prev.auditEvents, evt],
      }));

      if (status === 'Mismatch Flagged') {
        showToast(`Mismatch alert flagged: ${mismatch_kg} ${trf.unit} difference recorded.`, 'warning');
      } else if (status === 'Rejected') {
        showToast(`Handover rejected and logged to audit trail.`, 'error');
      } else {
        showToast(`Handover confirmed for ${trf.batch_id}.`);
      }
      return updated;
    },
    [state, activeUser, appendAuditEvent, showToast]
  );

  const addPriceEvent = useCallback(
    async (form) => {
      if (!state) return null;
      const price_id = 'prc-' + String(state.priceEvents.length + 1).padStart(3, '0') + '-' + Date.now().toString().slice(-3);
      const event_time = new Date().toISOString();
      const batch = state.batches.find((b) => b.batch_id === form.batch_id);
      const pe = {
        price_id,
        batch_id: form.batch_id,
        stage: form.stage,
        seller_id: form.seller_id || activeUser?.user_id,
        buyer_id: form.buyer_id || null,
        amount: Number(form.amount),
        currency: 'INR',
        unit: form.unit || batch?.unit || 'kg',
        quantity: Number(form.quantity || batch?.quantity || 0),
        event_time,
        note: form.note?.trim() || 'Disclosed price milestone.',
      };

      const evt = await appendAuditEvent(state, {
        batch_id: form.batch_id,
        event_type: 'PRICE_MILESTONE',
        actor_id: activeUser?.user_id || pe.seller_id,
        summary: `Disclosed price milestone: ${pe.stage} at ₹${pe.amount}/${pe.unit}`,
        payload: {
          price_id,
          batch_id: form.batch_id,
          stage: pe.stage,
          amount: pe.amount,
          currency: pe.currency,
          unit: pe.unit,
        },
      });

      setState((prev) => ({
        ...prev,
        priceEvents: [...prev.priceEvents, pe],
        auditEvents: [...prev.auditEvents, evt],
      }));
      showToast(`Price milestone ₹${pe.amount}/${pe.unit} recorded.`);
      return pe;
    },
    [state, activeUser, appendAuditEvent, showToast]
  );

  const updateUserVerification = useCallback(
    (user_id, verification_status) => {
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.user_id === user_id ? { ...u, verification_status } : u
        ),
      }));
      showToast(`Participant status updated to ${verification_status}.`);
    },
    [showToast]
  );

  const toggleRecall = useCallback(
    async (batch_id, reason = '') => {
      if (!state) return;
      const batch = state.batches.find((b) => b.batch_id === batch_id);
      if (!batch) return;
      const nextRecalled = !batch.recalled;
      const evt = await appendAuditEvent(state, {
        batch_id,
        event_type: nextRecalled ? 'BATCH_RECALLED' : 'RECALL_CLEARED',
        actor_id: activeUser?.user_id || 'usr-admin-1',
        summary: nextRecalled
          ? `RECALL ISSUED: ${reason || 'Quality/safety review initiated by administrator.'}`
          : `Recall cleared by administrator.`,
        payload: { batch_id, recalled: nextRecalled, reason },
      });

      setState((prev) => ({
        ...prev,
        batches: prev.batches.map((b) =>
          b.batch_id === batch_id
            ? {
                ...b,
                recalled: nextRecalled,
                recall_reason: nextRecalled ? reason || 'Quality/safety review initiated.' : '',
                status: nextRecalled ? 'Recalled' : 'Needs Review',
              }
            : b
        ),
        auditEvents: [...prev.auditEvents, evt],
      }));
      showToast(
        nextRecalled
          ? `Recall notice issued for ${batch_id}. Retailers notified.`
          : `Recall lifted for ${batch_id}.`,
        nextRecalled ? 'error' : 'info'
      );
    },
    [state, activeUser, appendAuditEvent, showToast]
  );

  const syncOfflineQueue = useCallback(async () => {
    if (!state || !state.offlineQueue?.length) return;
    if (offlineMode) {
      showToast('Disable Offline Mode first to sync pending drafts.', 'warning');
      return;
    }
    const drafts = [...state.offlineQueue];
    let currentBatches = [...state.batches];
    const newAudit = [];
    for (const draft of drafts) {
      if (draft.type === 'BATCH_CREATE') {
        const batch_id = generateBatchId(currentBatches);
        const farm = state.farms.find((f) => f.farm_id === draft.data.farm_id) || state.farms[0];
        const b = {
          batch_id,
          farm_id: farm.farm_id,
          farmer_id: draft.actor_id,
          crop: draft.data.crop.trim(),
          variety: draft.data.variety?.trim() || 'Standard',
          harvest_date: draft.data.harvest_date,
          quantity: Number(draft.data.quantity),
          unit: draft.data.unit || 'kg',
          grade: draft.data.grade || 'Grade A',
          status: 'Harvested',
          recalled: false,
          recall_reason: '',
          photo: draft.data.photo || getCropImage(draft.data.crop),
          notes: (draft.data.notes || '') + ' (Synced from offline draft)',
          created_at: new Date().toISOString(),
        };
        currentBatches = [b, ...currentBatches];
        const record_hash = await sha256Hex({ batch_id, crop: b.crop, quantity: b.quantity, offline_sync: true });
        const tx_hash = await deriveTxHash(record_hash, b.created_at, state.auditEvents.length + newAudit.length + 1);
        newAudit.push({
          event_id: `evt-sync-${Date.now()}-${newAudit.length}`,
          batch_id,
          event_type: 'BATCH_CREATED',
          actor_id: draft.actor_id,
          created_at: b.created_at,
          summary: `Offline draft synced: ${b.quantity} ${b.unit} ${b.crop} (${farm.district}, ${farm.state})`,
          payload: { batch_id, crop: b.crop, quantity: b.quantity, offline_sync: true },
          record_hash,
          tx_hash,
          network: 'Polygon Amoy Testnet (Simulated)',
          block_number: 18421050 + (state.auditEvents.length + newAudit.length + 1) * 17,
          anchored: true,
        });
      }
    }
    setState((prev) => ({
      ...prev,
      batches: currentBatches,
      auditEvents: [...prev.auditEvents, ...newAudit],
      offlineQueue: [],
    }));
    showToast(`Synced ${drafts.length} offline draft${drafts.length > 1 ? 's' : ''} and anchored hashes!`);
  }, [state, offlineMode, showToast]);

  const recordTraceMetric = useCallback((ms) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        lastTraceMs: ms,
        traceCount: (prev.traceCount || 0) + 1,
      };
    });
  }, []);

  // Demo-only tamper simulator: modifies an event payload in memory WITHOUT updating record_hash
  // so judges can see real SHA-256 verification detect tampering instantly.
  const simulateTamper = useCallback(
    (event_id) => {
      setState((prev) => ({
        ...prev,
        auditEvents: prev.auditEvents.map((e) =>
          e.event_id === event_id
            ? {
                ...e,
                payload: { ...e.payload, _tampered_demo: true, tampered_note: 'Unauthorized edit simulated' },
              }
            : e
        ),
      }));
      showToast('Simulated tampering applied! Click Verify Integrity to detect it.', 'warning');
    },
    [showToast]
  );

  const restoreTamper = useCallback(
    async (event_id) => {
      const target = state?.auditEvents.find((e) => e.event_id === event_id);
      if (!target) return;
      const cleanPayload = { ...target.payload };
      delete cleanPayload._tampered_demo;
      delete cleanPayload.tampered_note;
      setState((prev) => ({
        ...prev,
        auditEvents: prev.auditEvents.map((e) =>
          e.event_id === event_id ? { ...e, payload: cleanPayload } : e
        ),
      }));
      showToast('Original event payload restored.', 'info');
    },
    [state, showToast]
  );

  return (
    <StoreContext.Provider
      value={{
        state,
        loading,
        activeUser,
        setActiveUserId,
        offlineMode,
        setOfflineMode,
        toast,
        showToast,
        createBatch,
        addQualityCheck,
        createTransfer,
        confirmTransfer,
        addPriceEvent,
        updateUserVerification,
        toggleRecall,
        syncOfflineQueue,
        resetDemoData,
        recordTraceMetric,
        simulateTamper,
        restoreTamper,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

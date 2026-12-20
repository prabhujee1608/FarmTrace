import React, { useState } from 'react';
import {
  Blocks,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Lock,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Card, SectionHeader } from '../components/ui';
import { sha256Hex, shortHash } from '../utils/crypto';
import { formatDateTime } from '../utils/format';

const SOLIDITY_PREVIEW = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract FarmTrace {
    struct Batch { address creator; uint256 createdAt; bool exists; }
    mapping(address => bool) public verifiedParticipants;
    mapping(bytes32 => Batch) public batches;

    event BatchCreated(bytes32 indexed batchId, address indexed creator);
    event EventRecorded(bytes32 indexed batchId, bytes32 indexed recordHash, string eventType);

    modifier onlyVerified() {
        require(verifiedParticipants[msg.sender], "Unverified participant");
        _;
    }

    function createBatch(bytes32 batchId) external onlyVerified {
        require(!batches[batchId].exists, "Batch already exists");
        batches[batchId] = Batch(msg.sender, block.timestamp, true);
        emit BatchCreated(batchId, msg.sender);
    }

    function recordEvent(bytes32 batchId, bytes32 recordHash, string calldata eventType)
        external onlyVerified
    {
        require(batches[batchId].exists, "Unknown batch");
        emit EventRecorded(batchId, recordHash, eventType);
    }
}`;

const ARCHITECTURE_SPLIT = [
  { onChain: 'Batch ID & creator address ref', offChain: 'Farmer contact details & private profile data' },
  { onChain: 'Event type & sequence reference', offChain: 'Full lab inspection reports & PDF certificates' },
  { onChain: 'Compact SHA-256 hash of event record', offChain: 'Harvest photos, videos, invoices & documents' },
  { onChain: 'Timestamp & testnet tx reference', offChain: 'Private commercial contracts & detailed terms' },
];

export function LedgerPage({ navigate }) {
  const { state } = useStore();
  const [copied, setCopied] = useState(false);
  const [verifyMap, setVerifyMap] = useState({});
  const [verifying, setVerifying] = useState(false);

  const events = [...(state?.auditEvents || [])].reverse();

  const verifyAll = async () => {
    setVerifying(true);
    const out = {};
    for (const evt of events) {
      const h = await sha256Hex(evt.payload);
      out[evt.event_id] = h === evt.record_hash;
    }
    setVerifyMap(out);
    setVerifying(false);
  };

  const copySolidity = async () => {
    try {
      await navigator.clipboard.writeText(SOLIDITY_PREVIEW);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const allChecked = Object.keys(verifyMap).length > 0;
  const tamperedCount = Object.values(verifyMap).filter((ok) => !ok).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 pb-16">
      <SectionHeader
        eyebrow="Blockchain Proof & Architecture"
        title="On-Chain Hashes & Smart Contract"
        description="FarmTrace keeps heavy files and private personal data off-chain while anchoring compact SHA-256 event hashes for tamper-evident verification."
        actions={
          <button
            onClick={verifyAll}
            disabled={verifying}
            className="inline-flex items-center gap-2 rounded-xl bg-[#166534] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#14532d] disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {verifying ? 'Recomputing SHA-256…' : 'Verify All Event Hashes'}
          </button>
        }
      />

      {allChecked && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold ${
            tamperedCount > 0
              ? 'border-red-300 bg-red-50 text-red-800'
              : 'border-emerald-300 bg-emerald-50 text-emerald-800'
          }`}
        >
          {tamperedCount > 0 ? (
            <>
              <ShieldX className="h-5 w-5" />
              {tamperedCount} event hash mismatch detected! Inspect the highlighted row below.
            </>
          ) : (
            <>
              <CheckCircle2 className="h-5 w-5" />
              Verified all {events.length} SHA-256 event hashes live in your browser — 100% integrity intact.
            </>
          )}
        </div>
      )}

      {/* On-Chain vs Off-Chain Table */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2">
            <Database className="h-5 w-5 text-emerald-700" />
            <h2 className="font-display text-lg font-extrabold text-[#142318]">
              On-Chain vs Off-Chain Data Split
            </h2>
          </div>
          <div className="overflow-hidden rounded-xl border border-stone-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f6f8f4] text-[11px] uppercase tracking-wider text-stone-600">
                <tr>
                  <th className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1">
                      <Blocks className="h-3.5 w-3.5 text-emerald-700" /> On-Chain (Small Proof)
                    </span>
                  </th>
                  <th className="px-4 py-2.5">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3.5 w-3.5 text-stone-600" /> Off-Chain (Full Info)
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {ARCHITECTURE_SPLIT.map((row, idx) => (
                  <tr key={idx}>
                    <td className="bg-emerald-50/30 px-4 py-3 font-medium text-[#142318]">
                      {row.onChain}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{row.offChain}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-stone-500">
            Simulated testnet mode (Polygon Amoy) computes real client-side SHA-256 hashes via Web Crypto API. The reference Solidity contract is saved in <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[11px]">contracts/FarmTrace.sol</code>.
          </p>
        </Card>

        {/* Solidity Contract Preview */}
        <Card className="overflow-hidden bg-[#0e1f15] text-emerald-50 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
            <span className="font-mono text-xs font-semibold text-emerald-300">
              contracts/FarmTrace.sol (Prototype Reference)
            </span>
            <button
              onClick={copySolidity}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="max-h-72 overflow-auto p-4 font-mono text-[11px] leading-relaxed text-emerald-100/90">
            {SOLIDITY_PREVIEW}
          </pre>
        </Card>
      </div>

      {/* Live Audit Event Ledger */}
      <Card className="overflow-hidden">
        <div className="border-b border-stone-100 px-5 py-4">
          <h2 className="font-display text-lg font-extrabold text-[#142318]">
            Anchored Event Proof Ledger ({events.length} Events)
          </h2>
          <p className="text-xs text-stone-500">
            Network: Polygon Amoy Testnet (Simulated with real SHA-256 digests).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f6f8f4] text-[11px] uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-5 py-3">Batch</th>
                <th className="px-5 py-3">Event Type</th>
                <th className="px-5 py-3">Record Hash (SHA-256)</th>
                <th className="px-5 py-3">Tx Ref / Block</th>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Integrity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {events.map((e) => {
                const status = verifyMap[e.event_id];
                return (
                  <tr
                    key={e.event_id}
                    className={status === false ? 'bg-red-50' : 'hover:bg-stone-50/70'}
                  >
                    <td className="px-5 py-3">
                      <button
                        onClick={() => navigate(`trace/${e.batch_id}`)}
                        className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 hover:underline"
                      >
                        {e.batch_id} <ExternalLink className="h-3 w-3" />
                      </button>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-bold text-stone-700">
                        {e.event_type}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-stone-700" title={e.record_hash}>
                      {shortHash(e.record_hash, 14, 10)}
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-emerald-700" title={e.tx_hash}>
                      {shortHash(e.tx_hash, 10, 6)}
                      <span className="ml-1.5 text-[10px] text-stone-400">#{e.block_number}</span>
                    </td>
                    <td className="px-5 py-3 text-stone-500 whitespace-nowrap">
                      {formatDateTime(e.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      {status === true ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          ✓ Verified
                        </span>
                      ) : status === false ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          ✕ Tampered
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500">
                          Anchored
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

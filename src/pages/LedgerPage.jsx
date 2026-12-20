import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, ShieldCheck, ShieldX } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Card, SectionHeader } from '../components/ui';
import { sha256Hex, shortHash } from '../utils/crypto';
import { formatDateTime } from '../utils/format';

const SOLIDITY_PREVIEW = `pragma solidity ^0.8.20;

contract FarmTrace {
    struct Batch { address creator; uint256 createdAt; bool exists; }
    mapping(bytes32 => Batch) public batches;

    event BatchCreated(bytes32 indexed batchId, address indexed creator);
    event EventRecorded(bytes32 indexed batchId, bytes32 indexed recordHash, string eventType);

    function createBatch(bytes32 batchId) external {
        require(!batches[batchId].exists, "Exists");
        batches[batchId] = Batch(msg.sender, block.timestamp, true);
        emit BatchCreated(batchId, msg.sender);
    }

    function recordEvent(bytes32 batchId, bytes32 recordHash, string calldata eventType) external {
        require(batches[batchId].exists, "Unknown");
        emit EventRecorded(batchId, recordHash, eventType);
    }
}`;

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
      out[evt.event_id] = (await sha256Hex(evt.payload)) === evt.record_hash;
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

  const tamperedCount = Object.values(verifyMap).filter((ok) => !ok).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 pb-14">
      <SectionHeader
        eyebrow="Blockchain Proof"
        title="Event Hashes & Smart Contract"
        description="Compact SHA-256 hashes prove integrity while private data stays off-chain."
        actions={
          <button
            onClick={verifyAll}
            disabled={verifying}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5c3a1e] px-4 py-2.5 text-sm font-bold text-[#faf4ec] hover:bg-[#432813]"
          >
            <ShieldCheck className="h-4 w-4" />
            {verifying ? 'Verifying…' : 'Verify All Hashes'}
          </button>
        }
      />

      {Object.keys(verifyMap).length > 0 && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold ${
            tamperedCount > 0 ? 'bg-[#f6deda] text-[#8c2d23]' : 'bg-[#e3eee1] text-[#285935]'
          }`}
        >
          {tamperedCount > 0 ? <ShieldX className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
          {tamperedCount > 0
            ? `${tamperedCount} tampered event detected.`
            : `All ${events.length} SHA-256 hashes verified.`}
        </div>
      )}

      {/* On-Chain vs Off-Chain Data Split (Blueprint Section 6) */}
      <Card className="overflow-hidden">
        <div className="border-b border-[#e2d3bf] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[#2b1e14]">
            What Goes On-Chain vs Off-Chain
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f1e5d5] text-[11px] uppercase tracking-wider text-[#6f5741]">
              <tr>
                <th className="px-5 py-2.5">On-Chain (Small Proof)</th>
                <th className="px-5 py-2.5">Off-Chain (Full Information)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8dccb]">
              <tr><td className="px-5 py-2.5 font-medium text-[#2b1e14]">Batch ID &amp; creator reference</td><td className="px-5 py-2.5 text-[#6f5741]">Farmer contact details &amp; private profile data</td></tr>
              <tr><td className="px-5 py-2.5 font-medium text-[#2b1e14]">Event type &amp; event reference</td><td className="px-5 py-2.5 text-[#6f5741]">Full inspection reports &amp; certificates</td></tr>
              <tr><td className="px-5 py-2.5 font-medium text-[#2b1e14]">SHA-256 hash of the event record</td><td className="px-5 py-2.5 text-[#6f5741]">Photos, videos, invoices &amp; documents</td></tr>
              <tr><td className="px-5 py-2.5 font-medium text-[#2b1e14]">Timestamp / tx reference</td><td className="px-5 py-2.5 text-[#6f5741]">Detailed prices &amp; confidential contracts</td></tr>
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="overflow-hidden bg-[#2b1a0f] text-[#f5e7d5]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <span className="font-mono text-xs font-semibold text-[#ebc48e]">contracts/FarmTrace.sol</span>
          <button
            onClick={copySolidity}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/20"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre className="max-h-60 overflow-auto p-4 font-mono text-[11px] leading-relaxed">
          {SOLIDITY_PREVIEW}
        </pre>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-[#e2d3bf] px-5 py-3.5">
          <h2 className="font-display text-base font-bold text-[#2b1e14]">Audit Ledger ({events.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f1e5d5] text-[11px] uppercase tracking-wider text-[#6f5741]">
              <tr>
                <th className="px-5 py-3">Batch</th>
                <th className="px-5 py-3">Event</th>
                <th className="px-5 py-3">SHA-256 Hash</th>
                <th className="px-5 py-3">Time</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8dccb]">
              {events.map((e) => {
                const status = verifyMap[e.event_id];
                return (
                  <tr key={e.event_id} className={status === false ? 'bg-[#f6deda]' : ''}>
                    <td className="px-5 py-3">
                      <button onClick={() => navigate(`trace/${e.batch_id}`)} className="font-mono font-bold text-[#7a4b25] hover:underline">
                        {e.batch_id}
                      </button>
                    </td>
                    <td className="px-5 py-3 font-mono text-[11px] text-[#4b3523]">{e.event_type}</td>
                    <td className="px-5 py-3 font-mono text-[11px] text-[#6f5741]">{shortHash(e.record_hash, 12, 8)}</td>
                    <td className="px-5 py-3 text-[#6f5741] whitespace-nowrap">{formatDateTime(e.created_at)}</td>
                    <td className="px-5 py-3">
                      {status === true ? (
                        <span className="rounded-full bg-[#e3eee1] px-2 py-0.5 text-[10px] font-bold text-[#285935]">Valid</span>
                      ) : status === false ? (
                        <span className="rounded-full bg-[#8c2d23] px-2 py-0.5 text-[10px] font-bold text-white">Tampered</span>
                      ) : (
                        <span className="rounded-full bg-[#efe2d1] px-2 py-0.5 text-[10px] font-semibold text-[#5c3a1e]">Anchored</span>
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

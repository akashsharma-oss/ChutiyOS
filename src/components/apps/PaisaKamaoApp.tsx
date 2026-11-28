import React, { useState } from 'react';
import { ArrowDownLeft, Coins, Gift, QrCode, Sparkles, Check } from 'lucide-react';
import { UpiTransaction } from '../../types/os';
import { PAISA_KAMAO_BOUNTIES } from '../../data/initialOsData';
import { playUpiSuccessSound } from '../../utils/audio';

interface PaisaKamaoAppProps {
  balance: number;
  transactions: UpiTransaction[];
  claimedBountyIds: string[];
  volume: number;
  onEarn: (counterparty: string, amount: number, note: string, bountyId?: string) => void;
  onLog: (subsystem: 'SQLITE' | 'LVGL', message: string) => void;
  onToast: (msg: string) => void;
}

export const PaisaKamaoApp: React.FC<PaisaKamaoAppProps> = ({
  balance,
  transactions,
  claimedBountyIds,
  volume,
  onEarn,
  onLog,
  onToast,
}) => {
  const [tab, setTab] = useState<'earn' | 'receive'>('earn');
  const [requestAmount, setRequestAmount] = useState('250');
  const [requestFrom, setRequestFrom] = useState('Sharma Ji ka Beta');
  const [scratchReward, setScratchReward] = useState<number | null>(null);

  const handleClaimBounty = (bounty: (typeof PAISA_KAMAO_BOUNTIES)[number]) => {
    if (claimedBountyIds.includes(bounty.id)) return;
    onEarn(bounty.title, bounty.reward, bounty.desc, bounty.id);
    playUpiSuccessSound(volume);
    onLog('SQLITE', `UPI CREDIT +₹${bounty.reward} claimed ("${bounty.title}")`);
    onToast(`+₹${bounty.reward} credited to Paisa Kamao!`);
  };

  const handleScratch = () => {
    const prizes = [21, 51, 101, 11, 75];
    const won = prizes[Math.floor(Math.random() * prizes.length)];
    setScratchReward(won);
    onEarn('ChutiyOS Scratch Card', won, 'Lucky Cashback Bonus');
    playUpiSuccessSound(volume);
    onLog('SQLITE', `Cashback ₹${won} credited to /data/upi_ledger.db`);
    onToast(`Won ₹${won} cashback!`);
  };

  const handleSimulateCollect = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(1, Number(requestAmount) || 0);
    onEarn(requestFrom || 'UPI Sender', amt, 'UPI Collect Received');
    playUpiSuccessSound(volume);
    onLog('SQLITE', `UPI RECEIVE +₹${amt} from ${requestFrom}`);
    onToast(`Received ₹${amt} via Paisa Kamao`);
  };

  const earnedTotal = transactions
    .filter((t) => t.direction === 'credit')
    .reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">Paisa Kamao</div>
          <div className="text-[10px] font-mono text-emerald-400">UPI Receive & Cashback · 16.4 MB</div>
        </div>
        <span className="text-xs font-mono font-semibold text-emerald-300 tabular-nums">
          ₹{balance.toLocaleString('en-IN')}
        </span>
      </div>

      {/* Mode Tabs */}
      <div className="grid grid-cols-2 p-1 bg-[#11151E] border-b border-white/10 text-xs">
        <button
          onClick={() => setTab('earn')}
          className={`py-1.5 rounded-md font-medium transition-colors ${
            tab === 'earn' ? 'bg-[#1F2737] text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Cashback & Bounties
        </button>
        <button
          onClick={() => setTab('receive')}
          className={`py-1.5 rounded-md font-medium transition-colors ${
            tab === 'receive' ? 'bg-[#1F2737] text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Receive QR
        </button>
      </div>

      {tab === 'earn' ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-3 os-scroll">
          {/* Lifetime Earned Card */}
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-950/70 to-[#151A25] border border-emerald-500/30 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-emerald-200/80 flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-emerald-400" />
                Total Earned on ChutiyOS
              </div>
              <div className="text-2xl font-display font-bold text-white mt-1 tabular-nums">
                ₹{earnedTotal.toLocaleString('en-IN')}
              </div>
            </div>
            <button
              onClick={handleScratch}
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-semibold flex items-center gap-1.5 transition-colors shrink-0"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>{scratchReward ? `Scratch Again` : 'Scratch Card'}</span>
            </button>
          </div>

          {scratchReward && (
            <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Latest Scratch Bonus
              </span>
              <span className="font-mono font-bold tabular-nums">+₹{scratchReward}</span>
            </div>
          )}

          {/* Active Bounties */}
          <div className="space-y-2">
            <div className="text-[11px] font-medium text-slate-400">Mohalla UPI Bounties</div>
            {PAISA_KAMAO_BOUNTIES.map((b) => {
              const claimed = claimedBountyIds.includes(b.id);
              return (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-[#151A25] border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{b.title}</div>
                    <div className="text-[10px] text-slate-400 truncate">{b.desc}</div>
                  </div>
                  <button
                    onClick={() => handleClaimBounty(b)}
                    disabled={claimed}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold tabular-nums shrink-0 flex items-center gap-1 transition-colors ${
                      claimed
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    {claimed ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Claimed</span>
                      </>
                    ) : (
                      <span>+₹{b.reward}</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 os-scroll">
          {/* Receive QR Box */}
          <div className="p-4 rounded-xl bg-[#151A25] border border-white/10 text-center space-y-2.5">
            <div className="w-32 h-32 mx-auto rounded-xl bg-white p-2 flex items-center justify-center">
              <QrCode className="w-24 h-24 text-slate-950" />
            </div>
            <div className="text-xs font-semibold text-white">chutiyos@upi</div>
            <div className="text-[10px] font-mono text-slate-400">
              libqrencode C++ QR · Zero GMS dependency
            </div>
          </div>

          {/* Request / Simulate Incoming Payment */}
          <form onSubmit={handleSimulateCollect} className="p-3 rounded-xl bg-[#151A25] border border-white/10 space-y-2.5">
            <div className="text-xs font-semibold text-white">Simulate Incoming UPI Credit</div>
            <input
              type="text"
              value={requestFrom}
              onChange={(e) => setRequestFrom(e.target.value)}
              placeholder="Sender Name"
              className="w-full bg-[#0B0E14] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-400"
            />
            <div className="flex gap-2">
              <input
                type="number"
                value={requestAmount}
                onChange={(e) => setRequestAmount(e.target.value)}
                min={1}
                className="w-24 bg-[#0B0E14] border border-white/10 rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-400 tabular-nums"
              />
              <button
                type="submit"
                className="flex-1 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center justify-center gap-1"
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                <span>Collect ₹{requestAmount || 0}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

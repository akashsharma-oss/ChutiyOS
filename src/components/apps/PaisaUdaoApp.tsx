import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, QrCode, Send, ShieldCheck, Wallet } from 'lucide-react';
import { UpiTransaction } from '../../types/os';
import { UPI_PAYEES } from '../../data/initialOsData';
import { playDtmfTone, playUpiSuccessSound } from '../../utils/audio';

interface PaisaUdaoAppProps {
  balance: number;
  transactions: UpiTransaction[];
  volume: number;
  onSpend: (counterparty: string, upiId: string, amount: number, note: string) => void;
  onLog: (subsystem: 'SQLITE' | 'LVGL', message: string) => void;
  onToast: (msg: string) => void;
}

export const PaisaUdaoApp: React.FC<PaisaUdaoAppProps> = ({
  balance,
  transactions,
  volume,
  onSpend,
  onLog,
  onToast,
}) => {
  const [step, setStep] = useState<'home' | 'amount' | 'pin' | 'success'>('home');
  const [selectedPayee, setSelectedPayee] = useState(UPI_PAYEES[0]);
  const [customUpi, setCustomUpi] = useState('');
  const [amountStr, setAmountStr] = useState('50');
  const [note, setNote] = useState('');
  const [pin, setPin] = useState('');
  const [scanOpen, setScanOpen] = useState(false);

  const parsedAmount = Math.max(0, Number(amountStr) || 0);

  const handleStartPay = (payee: { name: string; upiId: string; initials: string; color: string }) => {
    setSelectedPayee(payee);
    setAmountStr('50');
    setNote('');
    setPin('');
    setStep('amount');
  };

  const handleCustomPay = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customUpi.trim();
    if (!clean) return;
    handleStartPay({
      name: clean.split('@')[0] || clean,
      upiId: clean.includes('@') ? clean : `${clean}@chutiy`,
      initials: clean.slice(0, 2).toUpperCase(),
      color: '#D97706',
    });
    setCustomUpi('');
  };

  const handleProceedToPin = () => {
    if (parsedAmount <= 0) {
      onToast('Enter a valid amount');
      return;
    }
    if (parsedAmount > balance) {
      onToast('Insufficient balance — open Paisa Kamao!');
      return;
    }
    setPin('');
    setStep('pin');
  };

  const handlePinKey = (digit: string) => {
    playDtmfTone(digit, volume);
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      setTimeout(() => {
        onSpend(selectedPayee.name, selectedPayee.upiId, parsedAmount, note.trim() || 'Paisa Udao Instant');
        playUpiSuccessSound(volume);
        onLog('SQLITE', `UPI DEBIT ₹${parsedAmount} -> ${selectedPayee.upiId} (libcurl TLS)`);
        setStep('success');
      }, 220);
    }
  };

  if (step === 'success') {
    return (
      <div className="flex flex-col items-center justify-between h-full bg-gradient-to-b from-emerald-950/80 via-[#0E121A] to-[#0E121A] p-6 text-center">
        <div className="mt-10 flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-9 h-9 text-emerald-400" />
          </div>
          <div className="text-xs font-mono text-emerald-400 uppercase tracking-wider">
            UPI Payment Sent
          </div>
          <div className="text-3xl font-display font-bold text-white mt-2 tabular-nums">
            ₹{parsedAmount.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-slate-300 mt-1">
            Paid to <span className="font-semibold text-white">{selectedPayee.name}</span>
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-0.5">{selectedPayee.upiId}</div>
        </div>

        <div className="w-full space-y-3">
          <div className="p-3 rounded-xl bg-[#151A25] border border-white/10 text-xs flex justify-between">
            <span className="text-slate-400">Remaining Balance</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              ₹{balance.toLocaleString('en-IN')}
            </span>
          </div>
          <button
            onClick={() => setStep('home')}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  if (step === 'pin') {
    return (
      <div className="flex flex-col justify-between h-full bg-[#0E121A] p-4 text-white">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-xs font-semibold text-slate-200">Enter 4-Digit UPI PIN</span>
            <button
              onClick={() => setStep('amount')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="mt-4 p-3 rounded-xl bg-[#151A25] border border-white/10 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-white">{selectedPayee.name}</div>
              <div className="text-[10px] font-mono text-slate-400">{selectedPayee.upiId}</div>
            </div>
            <div className="text-sm font-mono font-bold text-amber-400 tabular-nums">
              ₹{parsedAmount}
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 my-6">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`w-10 h-11 rounded-xl border flex items-center justify-center text-lg font-mono ${
                  pin.length > i
                    ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                    : 'border-white/15 bg-[#151A25] text-slate-500'
                }`}
              >
                {pin.length > i ? '•' : ''}
              </div>
            ))}
          </div>
          <p className="text-center text-[11px] text-slate-400">
            Enter any 4 digits to authorize via OpenSSL SHA-256
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '⌫'].map((k) => (
            <button
              key={k}
              onClick={() => {
                if (k === '⌫') {
                  setPin((p) => p.slice(0, -1));
                } else if (k !== '*') {
                  handlePinKey(k);
                }
              }}
              className="h-11 rounded-xl bg-[#161C28] hover:bg-[#202838] active:scale-95 text-sm font-semibold text-white transition-all"
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (step === 'amount') {
    return (
      <div className="flex flex-col justify-between h-full bg-[#0E121A] p-4 text-white">
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-xs font-semibold text-white">Pay with Paisa Udao</span>
            <button
              onClick={() => setStep('home')}
              className="text-xs text-slate-400 hover:text-white"
            >
              Back
            </button>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-[#151A25] border border-white/10">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: selectedPayee.color }}
            >
              {selectedPayee.initials}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{selectedPayee.name}</div>
              <div className="text-[10px] font-mono text-slate-400 truncate">{selectedPayee.upiId}</div>
            </div>
          </div>

          <div className="text-center py-2">
            <div className="text-[11px] text-slate-400 mb-1">Amount (INR)</div>
            <div className="flex items-center justify-center gap-1">
              <span className="text-2xl font-display font-bold text-amber-400">₹</span>
              <input
                type="number"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="w-32 bg-transparent text-3xl font-display font-bold text-white text-center focus:outline-none tabular-nums"
                min={1}
              />
            </div>
            <div className="flex items-center justify-center gap-2 mt-3">
              {[20, 50, 100, 500].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setAmountStr(String(preset))}
                  className="px-2.5 py-1 rounded-lg bg-[#161C28] hover:bg-[#21293B] text-[11px] font-mono text-slate-200 tabular-nums"
                >
                  +₹{preset}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Add note (e.g. Chai Samosa, Auto)"
            className="w-full bg-[#151A25] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <button
          onClick={handleProceedToPin}
          className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950 flex items-center justify-center gap-1.5 transition-colors"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Proceed to Pay ₹{parsedAmount}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0E121A] text-slate-100">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-[#151A25] border-b border-white/10 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold text-white">Paisa Udao</div>
          <div className="text-[10px] font-mono text-amber-400">UPI Spend · 18.6 MB RSS</div>
        </div>
        <button
          onClick={() => setScanOpen((s) => !s)}
          className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-semibold flex items-center gap-1"
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>{scanOpen ? 'Close QR' : 'Scan QR'}</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 os-scroll">
        {/* Wallet Card */}
        <div className="p-3.5 rounded-xl bg-gradient-to-br from-[#231910] to-[#151A25] border border-amber-500/30">
          <div className="flex items-center justify-between text-[11px] text-amber-200/80">
            <span className="flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-amber-400" />
              chutiyos@upi Balance
            </span>
            <span className="font-mono text-[10px]">NPCI Light</span>
          </div>
          <div className="text-2xl font-display font-bold text-white mt-1 tabular-nums">
            ₹{balance.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Simulated QR Scanner */}
        {scanOpen && (
          <div className="p-3 rounded-xl bg-black border border-amber-400/40 text-center space-y-2">
            <div className="w-28 h-28 mx-auto rounded-xl border-2 border-dashed border-amber-400/70 flex items-center justify-center bg-amber-500/5">
              <QrCode className="w-12 h-12 text-amber-400" />
            </div>
            <p className="text-[11px] text-slate-300">Detected merchant QR: Tapri Chaiwala</p>
            <button
              onClick={() => {
                setScanOpen(false);
                handleStartPay(UPI_PAYEES[0]);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-semibold"
            >
              Pay Tapri Chaiwala
            </button>
          </div>
        )}

        {/* Pay via UPI ID */}
        <form onSubmit={handleCustomPay} className="flex gap-1.5">
          <input
            type="text"
            value={customUpi}
            onChange={(e) => setCustomUpi(e.target.value)}
            placeholder="Pay UPI ID (e.g. dost@upi)"
            className="flex-1 bg-[#151A25] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            aria-label="Pay UPI ID"
            className="px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Quick Payees */}
        <div>
          <div className="text-[11px] font-medium text-slate-400 mb-2">Quick Pay Contacts</div>
          <div className="grid grid-cols-2 gap-2">
            {UPI_PAYEES.map((p) => (
              <button
                key={p.upiId}
                onClick={() => handleStartPay(p)}
                className="p-2.5 rounded-xl bg-[#151A25] hover:bg-[#1D2332] border border-white/10 flex items-center gap-2 text-left transition-colors"
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                  style={{ backgroundColor: p.color }}
                >
                  {p.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-white truncate">{p.name}</div>
                  <div className="text-[9px] font-mono text-slate-400 truncate">{p.upiId}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Debits */}
        <div>
          <div className="text-[11px] font-medium text-slate-400 mb-1.5">Recent Ledger</div>
          <div className="bg-[#151A25] border border-white/10 rounded-xl divide-y divide-white/5">
            {transactions.slice(0, 5).map((tx) => (
              <div key={tx.id} className="px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-2">
                  <ArrowUpRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      tx.direction === 'debit' ? 'text-rose-400' : 'text-emerald-400 rotate-180'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-white truncate">{tx.counterparty}</div>
                    <div className="text-[9px] text-slate-400 truncate">
                      {tx.note} · {tx.time}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                    tx.direction === 'debit' ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {tx.direction === 'debit' ? '-' : '+'}₹{tx.amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

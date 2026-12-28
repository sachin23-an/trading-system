import { ArrowRight } from 'lucide-react';
import { FLASK_API_ENDPOINTS } from '../data/sampleData';
import { FACTOR_META } from '../lib/scoring';
import type { FactorKey } from '../types/trading';
import { ScoreRuler, VoteCell } from './SignalPrimitives';

interface GuideViewProps {
  onOpenLearn: () => void;
  onOpenApiModal: () => void;
}

const FACTOR_ORDER: FactorKey[] = ['trend', 'momentum', 'rsi', 'vix', 'volatility'];

export function GuideView({ onOpenLearn, onOpenApiModal }: GuideViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            How the 5-Factor System Works
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8] max-w-2xl">
            Every decision follows five transparent rules wired directly to <span className="font-mono text-[#CBD5E1]">config.py</span> and <span className="font-mono text-[#CBD5E1]">engine.py</span> — no black box.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenLearn}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#60A5FA] hover:text-[#93C5FD] whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <span>Try it in Learn Lab</span>
          <ArrowRight size={15} />
        </button>
      </div>

      {/* Decision Rule Visualizer */}
      <section className="surface-card rounded-lg p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Adding up the five votes</h2>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Each factor votes <strong className="text-[#34D399]">+1</strong>, <strong className="text-[#E2E8F0]">0</strong>, or <strong className="text-[#F87171]">-1</strong>. Sum all five at the close; trades execute at the next open.
          </p>
        </div>
        <div className="py-2"><ScoreRuler total={3} /></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-[#222832] text-sm">
          <div>
            <div className="font-semibold text-[#34D399]">Total +3 to +5 → BUY</div>
            <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">Sized to risk at most 1% of the account with a 4×ATR stop-loss, max 5 positions, max 20% per stock.</p>
          </div>
          <div>
            <div className="font-semibold text-[#FBBF24]">Total 0 to +2 → WAIT</div>
            <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">Keep the stock if already owned, or stay in cash if not.</p>
          </div>
          <div>
            <div className="font-semibold text-[#F87171]">Total -5 to -1 → SELL</div>
            <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">Exit at the next open. Portfolio-wide trading halts after a 15% drawdown.</p>
          </div>
        </div>
      </section>

      {/* 5-Factor Rules Table */}
      <section className="surface-card rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-[#222832]">
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">The five factors (exact backend rules)</h2>
          <p className="mt-0.5 text-xs text-[#64748B]">Identical thresholds used in <span className="font-mono">factors.py</span>, the backtest, and Learn Lab.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#0F1216] border-b border-[#222832] text-xs font-medium text-[#94A3B8]">
                <th className="py-3 pl-6 pr-4 whitespace-nowrap">Factor</th>
                <th className="py-3 px-4 min-w-[200px]">Plain-English question</th>
                <th className="py-3 px-4 min-w-[180px]"><span className="inline-flex items-center gap-1.5"><span>Votes</span><VoteCell vote={1} compact /></span></th>
                <th className="py-3 px-4 min-w-[180px]"><span className="inline-flex items-center gap-1.5"><span>Votes</span><VoteCell vote={0} compact /></span></th>
                <th className="py-3 pl-4 pr-6 min-w-[180px]"><span className="inline-flex items-center gap-1.5"><span>Votes</span><VoteCell vote={-1} compact /></span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D232C]">
              {FACTOR_ORDER.map((key) => {
                const f = FACTOR_META[key];
                return (
                  <tr key={key} className="align-top">
                    <td className="py-4 pl-6 pr-4 font-semibold text-[#F8FAFC] whitespace-nowrap">{f.label}</td>
                    <td className="py-4 px-4 text-[#E2E8F0]">{f.question}</td>
                    <td className="py-4 px-4 text-xs text-[#94A3B8] leading-relaxed">{f.positiveRule}</td>
                    <td className="py-4 px-4 text-xs text-[#94A3B8] leading-relaxed">{f.neutralRule}</td>
                    <td className="py-4 pl-4 pr-6 text-xs text-[#94A3B8] leading-relaxed">{f.negativeRule}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live Flask API Endpoints */}
      <section className="surface-card rounded-lg p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Live Python Flask API</h2>
            <p className="mt-1 text-xs text-[#94A3B8] max-w-2xl">
              This React frontend is connected end-to-end to four live JSON endpoints served by Flask (<span className="font-mono">app.py</span>).
            </p>
          </div>
          <button type="button" onClick={onOpenApiModal} className="text-xs font-medium text-[#60A5FA] hover:underline cursor-pointer">
            Open API Modal
          </button>
        </div>

        <div className="divide-y divide-[#222832]">
          {FLASK_API_ENDPOINTS.map((ep) => (
            <div key={ep.path} className="py-4 first:pt-2 last:pb-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[#60A5FA] bg-[#132033] border border-[#1E3A5F] px-2 py-0.5 rounded">{ep.method}</span>
                <code className="font-mono text-sm font-medium text-[#F8FAFC]">{ep.path}</code>
              </div>
              <p className="text-xs text-[#94A3B8]">{ep.purpose}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

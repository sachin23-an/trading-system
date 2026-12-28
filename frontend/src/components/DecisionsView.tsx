import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpDown, RefreshCw, Search, X } from 'lucide-react';
import type { Decision, DecisionsApiResponse, StockDecisionRow } from '../types/trading';
import { buildVoteDetails, formatSignedPct, formatVote } from '../lib/scoring';
import { DecisionLabel, ScoreRuler, VoteCell } from './SignalPrimitives';

interface DecisionsViewProps {
  data: DecisionsApiResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenInLearn: (ticker: string) => void;
}

type FilterOption = 'ALL' | Decision;
type SortOption = 'score_desc' | 'score_asc' | 'ticker';

export function DecisionsView({ data, loading, error, onRetry, onOpenInLearn }: DecisionsViewProps) {
  const [filter, setFilter] = useState<FilterOption>('ALL');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('score_desc');
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);

  const stocks = data?.stocks ?? [];

  useEffect(() => {
    if (stocks.length > 0 && !selectedTicker) {
      const ge = stocks.find((s) => s.ticker === 'GE');
      setSelectedTicker(ge ? ge.ticker : stocks[0].ticker);
    }
  }, [stocks, selectedTicker]);

  const selectedStock: StockDecisionRow | null = useMemo(
    () => stocks.find((s) => s.ticker === selectedTicker) ?? null,
    [stocks, selectedTicker]
  );

  const counts = useMemo(
    () =>
      stocks.reduce(
        (acc, s) => {
          acc[s.decision] += 1;
          return acc;
        },
        { BUY: 0, WAIT: 0, SELL: 0 }
      ),
    [stocks]
  );

  const filteredStocks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = stocks.filter((s) => {
      if (filter !== 'ALL' && s.decision !== filter) return false;
      if (
        q &&
        !s.ticker.toLowerCase().includes(q) &&
        !s.company.toLowerCase().includes(q) &&
        !s.sector.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'score_desc') {
      sorted.sort((a, b) => b.total - a.total || a.ticker.localeCompare(b.ticker));
    } else if (sortBy === 'score_asc') {
      sorted.sort((a, b) => a.total - b.total || a.ticker.localeCompare(b.ticker));
    } else {
      sorted.sort((a, b) => a.ticker.localeCompare(b.ticker));
    }
    return sorted;
  }, [stocks, filter, query, sortBy]);

  const selectedDetails = useMemo(() => {
    if (!selectedStock) return [];
    return buildVoteDetails(selectedStock.inputs);
  }, [selectedStock]);

  if (loading) {
    return (
      <div className="surface-card rounded-lg p-12 text-center space-y-2">
        <div className="text-sm font-medium text-[#F8FAFC]">Loading the latest signals...</div>
        <p className="text-xs text-[#64748B]">Fetching 5-factor votes from the Flask API (/api/decisions).</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="surface-card rounded-lg p-10 text-center space-y-3">
        <div className="text-sm font-semibold text-[#F87171]">Could not load signals</div>
        <p className="text-xs text-[#94A3B8]">{error ?? 'Unexpected empty response.'}</p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1F2630] hover:bg-[#2A3340] text-[#F8FAFC] rounded-md cursor-pointer"
        >
          <RefreshCw size={13} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            5-Factor Decisions
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8] max-w-2xl">
            Latest buy, wait, or sell signals across 10 large US stocks after the close on{' '}
            <span className="font-mono text-[#E2E8F0]">{data.as_of}</span>. Trades execute at the next open.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs text-[#34D399] bg-[#0D231B] border border-[#1B4332] px-3 py-1.5 rounded-md whitespace-nowrap self-start sm:self-auto">
          <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
          <span>Connected to Flask API · Close {data.as_of}</span>
        </div>
      </div>

      {/* 4-column KPI strip */}
      <section aria-label="Decision summary" className="surface-card rounded-lg grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
        <div className="p-5 border-b border-r lg:border-b-0 border-[#222832]">
          <div className="text-xs font-medium text-[#94A3B8]">BUY signals</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-2xl font-semibold text-[#34D399]">{counts.BUY}</span>
            <span className="text-xs text-[#64748B]">of {stocks.length} stocks</span>
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Total score +{data.rules.buy_score} or higher</div>
        </div>

        <div className="p-5 border-b lg:border-b-0 lg:border-r border-[#222832]">
          <div className="text-xs font-medium text-[#94A3B8]">WAIT signals</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-2xl font-semibold text-[#FBBF24]">{counts.WAIT}</span>
            <span className="text-xs text-[#64748B]">of {stocks.length} stocks</span>
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Total score 0, +1, or +2</div>
        </div>

        <div className="p-5 border-r border-[#222832]">
          <div className="text-xs font-medium text-[#94A3B8]">SELL signals</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-2xl font-semibold text-[#F87171]">{counts.SELL}</span>
            <span className="text-xs text-[#64748B]">of {stocks.length} stocks</span>
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Total score {data.rules.sell_score} or lower</div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-[#94A3B8]">Market Fear (VIX)</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-2xl font-semibold text-[#F8FAFC]">
              {data.vix.toFixed(1)}
            </span>
            <span className="text-xs text-[#34D399]">
              {data.vix < data.rules.vix_calm ? 'Calm (+1)' : data.vix > data.rules.vix_fear ? 'Fear (-1)' : 'Nervous (0)'}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#64748B] font-mono tabular-nums">
            SPY ${data.spy_close.toFixed(2)} ({formatSignedPct(data.spy_change_pct, 2)})
          </div>
        </div>
      </section>

      {/* Main split: Table + Explanation Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-8 surface-card rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[#222832] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center p-0.5 bg-[#0B0D10] border border-[#222832] rounded-md self-start" role="group" aria-label="Filter stocks by decision">
              {(
                [
                  { id: 'ALL', label: `All (${stocks.length})` },
                  { id: 'BUY', label: `BUY (${counts.BUY})` },
                  { id: 'WAIT', label: `WAIT (${counts.WAIT})` },
                  { id: 'SELL', label: `SELL (${counts.SELL})` },
                ] as { id: FilterOption; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.id ? 'bg-[#1F2630] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-48">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search ticker..."
                  aria-label="Search ticker or company"
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#0B0D10] border border-[#262C36] rounded-md text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
                />
              </div>

              <div className="relative inline-flex items-center">
                <ArrowUpDown size={13} className="absolute left-2.5 text-[#64748B] pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort stocks"
                  className="pl-7 pr-6 py-1.5 text-xs font-medium bg-[#0B0D10] border border-[#262C36] rounded-md text-[#E2E8F0] focus:outline-none focus:ring-1 focus:ring-[#3B82F6] cursor-pointer"
                >
                  <option value="score_desc" className="bg-[#12161C]">Highest score</option>
                  <option value="score_asc" className="bg-[#12161C]">Lowest score</option>
                  <option value="ticker" className="bg-[#12161C]">Ticker A–Z</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#222832] bg-[#0F1216] text-[12px] font-medium text-[#94A3B8]">
                  <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Stock</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Price</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Decision</th>
                  <th className="py-2.5 px-2 text-center whitespace-nowrap">Trend</th>
                  <th className="py-2.5 px-2 text-center whitespace-nowrap">Mom</th>
                  <th className="py-2.5 px-2 text-center whitespace-nowrap">RSI</th>
                  <th className="py-2.5 px-2 text-center whitespace-nowrap">VIX</th>
                  <th className="py-2.5 px-2 text-center whitespace-nowrap">Vol</th>
                  <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D232C] text-sm">
                {filteredStocks.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 px-4 text-center">
                      <div className="text-sm font-medium text-[#F8FAFC]">No stocks match your filter</div>
                      <button
                        type="button"
                        onClick={() => { setFilter('ALL'); setQuery(''); }}
                        className="mt-3 px-3 py-1.5 text-xs font-medium text-[#F8FAFC] bg-[#1F2630] hover:bg-[#2A3340] rounded-md cursor-pointer"
                      >
                        Reset filters
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredStocks.map((stock) => {
                    const isSelected = selectedStock?.ticker === stock.ticker;
                    return (
                      <tr
                        key={stock.ticker}
                        onClick={() => setSelectedTicker(stock.ticker)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedTicker(stock.ticker);
                          }
                        }}
                        className={`transition-colors cursor-pointer ${isSelected ? 'bg-[#19202B]' : 'hover:bg-[#161B23]'}`}
                      >
                        <td className="py-3 pl-4 pr-3 whitespace-nowrap">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono font-semibold text-[#F8FAFC]">{stock.ticker}</span>
                            <span className="text-xs text-[#94A3B8] truncate max-w-[125px]">{stock.company}</span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#64748B]">{stock.sector}</div>
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums whitespace-nowrap">
                          <div className="text-xs font-semibold text-[#F8FAFC]">${stock.samplePrice.toFixed(2)}</div>
                          <div className={`text-[11px] ${stock.sampleChangePct >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                            {formatSignedPct(stock.sampleChangePct, 2)}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <DecisionLabel decision={stock.decision} size="sm" />
                        </td>
                        <td className="py-3 px-2 text-center"><VoteCell vote={stock.votes.trend} compact /></td>
                        <td className="py-3 px-2 text-center"><VoteCell vote={stock.votes.momentum} compact /></td>
                        <td className="py-3 px-2 text-center"><VoteCell vote={stock.votes.rsi} compact /></td>
                        <td className="py-3 px-2 text-center"><VoteCell vote={stock.votes.vix} compact /></td>
                        <td className="py-3 px-2 text-center"><VoteCell vote={stock.votes.volatility} compact /></td>
                        <td className="py-3 pl-3 pr-4 text-right font-mono tabular-nums font-semibold text-[#F8FAFC] whitespace-nowrap">
                          {formatVote(stock.total)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-[#222832] bg-[#0F1216] text-xs text-[#64748B] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
            <span>
              Risk rules: {data.rules.stop_atr}×ATR stop · {data.rules.risk_per_trade_pct}% planned risk/trade · {data.rules.cost_pct}% cost per side · {data.rules.max_drawdown_pct}% max drawdown halt.
            </span>
            <span className="whitespace-nowrap">Real Yahoo Finance prices (adjusted)</span>
          </div>
        </section>

        {/* Right explanation panel */}
        <aside aria-label="Selected stock explanation" className="xl:col-span-4 surface-card rounded-lg p-5 sm:p-6">
          {selectedStock ? (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#222832]">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{selectedStock.ticker}</h2>
                    <DecisionLabel decision={selectedStock.decision} size="sm" />
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    {selectedStock.company} · {selectedStock.sector} ·{' '}
                    <span className="font-mono tabular-nums text-[#E2E8F0]">${selectedStock.samplePrice.toFixed(2)}</span>
                  </p>
                  <p className="mt-1 text-[11px] font-mono text-[#64748B]">
                    Est. {data.rules.stop_atr}×ATR stop: ${selectedStock.stopEst.toFixed(2)} (ATR ${selectedStock.atr.toFixed(2)})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTicker(null)}
                  className="p-1 text-[#64748B] hover:text-white rounded cursor-pointer xl:hidden"
                  aria-label="Close explanation panel"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-[#94A3B8]">Total vote score</span>
                  <span className="font-mono tabular-nums text-lg font-semibold text-[#F8FAFC]">
                    {formatVote(selectedStock.total)} / 5
                  </span>
                </div>
                <ScoreRuler total={selectedStock.total} />
              </div>

              <div className="pt-3 border-t border-[#222832] space-y-3.5">
                <div className="text-xs font-semibold text-[#E2E8F0]">Why the system made this call</div>
                <ul className="divide-y divide-[#1D232C]">
                  {selectedDetails.map((detail) => (
                    <li key={detail.key} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[#F8FAFC]">
                          {detail.label}
                          <span className="ml-2 text-xs font-mono font-normal text-[#94A3B8] tabular-nums">
                            {detail.valueLabel}
                          </span>
                        </span>
                        <VoteCell vote={detail.vote} compact />
                      </div>
                      <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">{detail.plainReason}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#222832]">
                <button
                  type="button"
                  onClick={() => onOpenInLearn(selectedStock.ticker)}
                  className="btn-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer"
                >
                  <span>Try changing {selectedStock.ticker} in Learn</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center space-y-2">
              <div className="text-sm font-medium text-[#F8FAFC]">Select a stock row</div>
              <p className="text-xs text-[#64748B]">Click any of the 10 stocks to inspect its five votes.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

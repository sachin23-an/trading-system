import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw, Search, ShieldCheck, TrendingDown } from 'lucide-react';
import type { BacktestApiResponse } from '../types/trading';
import { fetchBacktest } from '../lib/api';

interface BacktestViewProps {
  onOpenApiModal: () => void;
}

type MonthlyDisplay = 'grid' | 'bars';
type TradeFilter = 'ALL' | 'WIN' | 'LOSS';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function BacktestView({ onOpenApiModal }: BacktestViewProps) {
  const [data, setData] = useState<BacktestApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [monthlyDisplay, setMonthlyDisplay] = useState<MonthlyDisplay>('grid');
  const [monthlySeries, setMonthlySeries] = useState<'system' | 'spy'>('system');
  const [tradeFilter, setTradeFilter] = useState<TradeFilter>('ALL');
  const [tradeQuery, setTradeQuery] = useState('');

  const load = () => {
    setLoading(true);
    setError(null);
    fetchBacktest()
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Unable to load backtest');
        setLoading(false);
      });
  };

  useEffect(() => {
    load();
  }, []);

  const filteredTrades = useMemo(() => {
    if (!data) return [];
    const q = tradeQuery.trim().toLowerCase();
    return data.trades.filter((t) => {
      if (tradeFilter === 'WIN' && t.profit <= 0) return false;
      if (tradeFilter === 'LOSS' && t.profit > 0) return false;
      if (
        q &&
        !t.stock.toLowerCase().includes(q) &&
        !t.sell_reason.toLowerCase().includes(q) &&
        !t.buy_reason.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, tradeFilter, tradeQuery]);

  if (loading) {
    return (
      <div className="surface-card rounded-lg p-12 text-center space-y-2">
        <div className="text-sm font-medium text-[#F8FAFC]">Loading backtest analytics...</div>
        <p className="text-xs text-[#64748B]">Fetching real equity curve, monthly returns, and trade ledger from /api/backtest.</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="surface-card rounded-lg p-10 text-center space-y-3">
        <div className="text-sm font-semibold text-[#F87171]">Could not load backtest</div>
        <p className="text-xs text-[#94A3B8]">{error ?? 'Unexpected empty response.'}</p>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#1F2630] text-[#F8FAFC] rounded-md cursor-pointer"
        >
          <RefreshCw size={13} /> Retry
        </button>
      </div>
    );
  }

  const h = data.headline;
  const returnDiff = (h.spyAnnualReturnPct - h.systemAnnualReturnPct).toFixed(1);
  const ddDiff = (h.spyMaxDrawdownPct - h.systemMaxDrawdownPct).toFixed(1);

  const barData = data.monthly_returns
    .filter((m) => m.systemPct !== null)
    .slice(-18)
    .map((m) => ({
      label: `${m.monthLabel} '${String(m.year).slice(-2)}`,
      systemPct: m.systemPct,
      spyPct: m.spyPct,
    }));

  const getCellTone = (value: number | null) => {
    if (value === null) return 'bg-[#0F1216] text-[#475569]';
    if (value >= 4) return 'bg-[#123829] text-[#A7F3D0] font-semibold';
    if (value > 0) return 'bg-[#0D231B] text-[#6EE7B7]';
    if (value === 0) return 'bg-[#1C212A] text-[#94A3B8]';
    if (value <= -4) return 'bg-[#3F191E] text-[#FECACA] font-semibold';
    return 'bg-[#281316] text-[#FCA5A5]';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            2023–2026 Backtest
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8] max-w-2xl">
            Exact test results from <span className="font-mono text-[#CBD5E1]">main.py</span> compared with equal-weight hold and S&amp;P 500 (SPY), including 0.10% trading costs per side.
            <span className="block mt-1 text-xs text-[#64748B]">This test was run twice. See the one-pager.</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenApiModal}
          className="text-xs font-mono text-[#60A5FA] hover:underline whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          Live: GET /api/backtest
        </button>
      </div>

      {/* Honest summary panel */}
      <section className="surface-card rounded-lg p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-[#94A3B8]">Honest takeaway — the real trade-off</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] text-balance">
              It fell {ddDiff} percentage points less, and earned {returnDiff} percentage points less per year than SPY.
            </h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              The rules system kept an average {h.systemAvgInvestedPct.toFixed(0)}% invested, holding cash during weaker regimes. Worst drawdown stayed inside the 15% limit ({h.systemMaxDrawdownPct.toFixed(1)}% vs {h.spyMaxDrawdownPct.toFixed(1)}% SPY), with a {h.systemSharpe.toFixed(2)} Sharpe ratio across {h.systemTrades} trades ({h.systemWinRatePct.toFixed(0)}% win rate).
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 lg:border-l lg:border-[#222832] lg:pl-6 shrink-0">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#34D399]">
                <ShieldCheck size={14} />
                <span>Smaller worst fall</span>
              </div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#F8FAFC]">-{ddDiff} pts</div>
              <div className="text-xs text-[#64748B]">{h.systemMaxDrawdownPct.toFixed(1)}% vs {h.spyMaxDrawdownPct.toFixed(1)}% drop</div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#FBBF24]">
                <TrendingDown size={14} />
                <span>Lower annual gain</span>
              </div>
              <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#F8FAFC]">-{returnDiff} pts</div>
              <div className="text-xs text-[#64748B]">{h.systemAnnualReturnPct.toFixed(1)}% vs {h.spyAnnualReturnPct.toFixed(1)}% / yr</div>
            </div>
          </div>
        </div>
      </section>

      {/* Side-by-side metrics */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card rounded-lg p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">Average return per year</h3>
            <p className="mt-0.5 text-xs text-[#64748B]">{h.periodLabel}</p>
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-[#F8FAFC]">5-Factor Rules</span>
                <span className="font-mono tabular-nums font-semibold text-[#60A5FA]">{h.systemAnnualReturnPct.toFixed(1)}% / yr</span>
              </div>
              <div className="h-2.5 w-full bg-[#1C212A] rounded-full overflow-hidden">
                <div className="h-full bg-[#3B82F6] rounded-full" style={{ width: `${Math.min(100, (h.systemAnnualReturnPct / 30) * 100)}%` }} />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-[#94A3B8]">Same 10 Stocks (Hold)</span>
                <span className="font-mono tabular-nums font-semibold text-[#FBBF24]">{h.basketAnnualReturnPct.toFixed(1)}% / yr</span>
              </div>
              <div className="h-2.5 w-full bg-[#1C212A] rounded-full overflow-hidden">
                <div className="h-full bg-[#D97706] rounded-full" style={{ width: `${Math.min(100, (h.basketAnnualReturnPct / 30) * 100)}%` }} />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-[#94A3B8]">S&amp;P 500 (SPY)</span>
                <span className="font-mono tabular-nums font-semibold text-[#CBD5E1]">{h.spyAnnualReturnPct.toFixed(1)}% / yr</span>
              </div>
              <div className="h-2.5 w-full bg-[#1C212A] rounded-full overflow-hidden">
                <div className="h-full bg-[#64748B] rounded-full" style={{ width: `${Math.min(100, (h.spyAnnualReturnPct / 30) * 100)}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="surface-card rounded-lg p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">Largest fall &amp; monthly target</h3>
            <p className="mt-0.5 text-xs text-[#64748B]">Lower drawdown is calmer · 1% monthly goal</p>
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-[#F8FAFC]">5-Factor Rules (max dd)</span>
                <span className="font-mono tabular-nums font-semibold text-[#34D399]">{h.systemMaxDrawdownPct.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 w-full bg-[#1C212A] rounded-full overflow-hidden">
                <div className="h-full bg-[#10B981] rounded-full" style={{ width: `${Math.min(100, (h.systemMaxDrawdownPct / 24) * 100)}%` }} />
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-[#94A3B8]">SPY Hold (max dd)</span>
                <span className="font-mono tabular-nums font-semibold text-[#F87171]">{h.spyMaxDrawdownPct.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 w-full bg-[#1C212A] rounded-full overflow-hidden">
                <div className="h-full bg-[#EF4444] rounded-full" style={{ width: `${Math.min(100, (h.spyMaxDrawdownPct / 24) * 100)}%` }} />
              </div>
            </div>
          </div>
          <div className="pt-3 border-t border-[#222832] grid grid-cols-3 gap-3 text-xs">
            <div>
              <div className="text-[#64748B]">Avg month</div>
              <div className="font-mono font-semibold text-[#F8FAFC] mt-0.5">{h.systemAvgMonthPct.toFixed(2)}%</div>
            </div>
            <div>
              <div className="text-[#64748B]">Hit 1% goal</div>
              <div className="font-mono font-semibold text-[#F8FAFC] mt-0.5">{h.systemTargetMonthsPct.toFixed(0)}% of mos</div>
            </div>
            <div>
              <div className="text-[#64748B]">Worst trade</div>
              <div className="font-mono font-semibold text-[#F87171] mt-0.5">{h.systemWorstTradePct.toFixed(2)}%</div>
            </div>
          </div>
        </div>
      </section>

      {/* Real Equity Curve ($100,000) */}
      <section className="surface-card rounded-lg p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#222832]">
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">Account value over time</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Real daily backtest growth of ${h.startCapital.toLocaleString()} starting capital · {h.periodLabel}
            </p>
          </div>
          <span className="text-xs font-mono text-[#34D399]">Live Backend Data</span>
        </div>

        <div className="mt-5 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.equity_curve} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="sysFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E242E" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={{ stroke: '#222832' }} tickLine={false} minTickGap={30} />
              <YAxis tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={52} />
              <Tooltip
                formatter={(value, name) => [
                  `$${Number(value).toLocaleString()}`,
                  name === 'systemValue' ? '5-Factor Rules' : name === 'basketValue' ? 'Same 10 Stocks (Hold)' : 'S&P 500 (SPY)',
                ]}
                contentStyle={{ backgroundColor: '#12161C', borderRadius: '6px', border: '1px solid #2A313D', color: '#F8FAFC', fontSize: '12px' }}
              />
              <Legend
                formatter={(value) =>
                  value === 'systemValue' ? '5-Factor Rules' : value === 'basketValue' ? 'Same 10 Stocks (Hold)' : 'S&P 500 (SPY)'
                }
                wrapperStyle={{ fontSize: '12px', paddingTop: '8px', color: '#94A3B8' }}
              />
              <Area type="monotone" dataKey="basketValue" stroke="#D97706" strokeWidth={1.8} strokeDasharray="4 4" fill="none" />
              <Area type="monotone" dataKey="spyValue" stroke="#64748B" strokeWidth={1.8} fill="none" />
              <Area type="monotone" dataKey="systemValue" stroke="#3B82F6" strokeWidth={2.4} fill="url(#sysFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Monthly Returns Grid / Bars */}
      <section className="surface-card rounded-lg p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#222832]">
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">Monthly profit chart</h3>
            <p className="text-xs text-[#64748B] mt-0.5">Real month-by-month percentage returns across 2023–2026</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {monthlyDisplay === 'grid' && (
              <div className="inline-flex items-center p-0.5 bg-[#0B0D10] border border-[#222832] rounded-md">
                <button type="button" onClick={() => setMonthlySeries('system')} className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${monthlySeries === 'system' ? 'bg-[#1F2630] text-[#F8FAFC]' : 'text-[#94A3B8]'}`}>Rules</button>
                <button type="button" onClick={() => setMonthlySeries('spy')} className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${monthlySeries === 'spy' ? 'bg-[#1F2630] text-[#F8FAFC]' : 'text-[#94A3B8]'}`}>SPY</button>
              </div>
            )}
            <div className="inline-flex items-center p-0.5 bg-[#0B0D10] border border-[#222832] rounded-md">
              <button type="button" onClick={() => setMonthlyDisplay('grid')} className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${monthlyDisplay === 'grid' ? 'bg-[#1F2630] text-[#F8FAFC]' : 'text-[#94A3B8]'}`}>Calendar grid</button>
              <button type="button" onClick={() => setMonthlyDisplay('bars')} className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${monthlyDisplay === 'bars' ? 'bg-[#1F2630] text-[#F8FAFC]' : 'text-[#94A3B8]'}`}>Bar chart</button>
            </div>
          </div>
        </div>

        {monthlyDisplay === 'grid' ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] border-separate border-spacing-1 text-xs">
              <thead>
                <tr className="text-[#64748B] font-medium">
                  <th className="py-1.5 px-2 text-left w-14">Year</th>
                  {MONTHS_SHORT.map((m) => (
                    <th key={m} className="py-1.5 px-1 text-center">{m}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.years.map((year) => (
                  <tr key={year}>
                    <td className="py-2 px-2 font-mono font-semibold text-[#F8FAFC] tabular-nums">{year}</td>
                    {MONTHS_SHORT.map((_, idx) => {
                      const cell = data.monthly_returns.find((c) => c.year === year && c.monthIndex === idx);
                      const val = cell ? (monthlySeries === 'system' ? cell.systemPct : cell.spyPct) : null;
                      return (
                        <td key={`${year}-${idx}`} className={`py-2.5 px-1 text-center rounded font-mono tabular-nums ${getCellTone(val)}`}>
                          {val === null ? '—' : `${val > 0 ? '+' : ''}${val.toFixed(1)}%`}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E242E" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={{ stroke: '#222832' }} tickLine={false} />
                <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={42} />
                <ReferenceLine y={0} stroke="#475569" />
                <Tooltip
                  formatter={(val, name) => [`${Number(val) > 0 ? '+' : ''}${Number(val).toFixed(2)}%`, name === 'systemPct' ? '5-Factor Rules' : 'SPY']}
                  contentStyle={{ backgroundColor: '#12161C', borderRadius: '6px', border: '1px solid #2A313D', color: '#F8FAFC', fontSize: '12px' }}
                />
                <Legend formatter={(v) => (v === 'systemPct' ? '5-Factor Rules' : 'SPY')} wrapperStyle={{ fontSize: '12px', color: '#94A3B8' }} />
                <Bar dataKey="systemPct" fill="#3B82F6" radius={[2, 2, 0, 0]} />
                <Bar dataKey="spyPct" fill="#64748B" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Factor Ablation + Comparison Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 surface-card rounded-lg p-5 sm:p-6">
          <h3 className="text-base font-semibold text-[#F8FAFC]">Factor ablation (design years)</h3>
          <p className="text-xs text-[#64748B] mt-0.5 mb-4">Sharpe ratio with all 5 factors vs one removed</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.ablation} layout="vertical" margin={{ top: 0, right: 16, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E242E" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={{ stroke: '#222832' }} tickLine={false} />
                <YAxis type="category" dataKey="test" tick={{ fontSize: 11, fill: '#CBD5E1' }} width={112} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#12161C', border: '1px solid #2A313D', color: '#F8FAFC', fontSize: '12px' }} />
                <Bar dataKey="sharpe" fill="#3B82F6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-7 surface-card rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#222832]">
            <h3 className="text-base font-semibold text-[#F8FAFC]">Full benchmark table</h3>
            <p className="text-xs text-[#64748B]">Exact output from <span className="font-mono">results/test_results.csv</span></p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0F1216] border-b border-[#222832] text-[#94A3B8]">
                  {data.comparison.columns.map((col, idx) => (
                    <th key={col} className={`py-2.5 px-3 whitespace-nowrap ${idx === 1 ? 'text-[#60A5FA] bg-[#131B26]' : ''}`}>
                      {col === 'Unseen test years' ? 'Test years' : col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D232C]">
                {data.comparison.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className={`py-2 px-3 whitespace-nowrap ${cIdx > 0 ? 'font-mono tabular-nums' : 'text-[#CBD5E1]'} ${cIdx === 1 ? 'bg-[#131B26] font-semibold text-[#F8FAFC]' : ''}`}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Real 45-Trade Ledger */}
      <section className="surface-card rounded-lg overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-[#222832] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">Test trade ledger ({data.trades.length} trades)</h3>
            <p className="text-xs text-[#64748B]">Every trade from <span className="font-mono">results/trades_test.csv</span>, sorted newest exit first.</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center p-0.5 bg-[#0B0D10] border border-[#222832] rounded-md">
              {(['ALL', 'WIN', 'LOSS'] as TradeFilter[]).map((f) => (
                <button key={f} type="button" onClick={() => setTradeFilter(f)} className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${tradeFilter === f ? 'bg-[#1F2630] text-[#F8FAFC]' : 'text-[#94A3B8]'}`}>
                  {f === 'ALL' ? 'All' : f === 'WIN' ? 'Wins' : 'Losses'}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
              <input
                type="text"
                value={tradeQuery}
                onChange={(e) => setTradeQuery(e.target.value)}
                placeholder="Filter ticker/reason..."
                className="pl-7 pr-3 py-1.5 text-xs bg-[#0B0D10] border border-[#262C36] rounded-md text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:ring-1 focus:ring-[#3B82F6]"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-[#0F1216] border-b border-[#222832] text-[#94A3B8]">
              <tr>
                <th className="py-2.5 pl-6 pr-3">Ticker</th>
                <th className="py-2.5 px-3">Buy</th>
                <th className="py-2.5 px-3">Sell</th>
                <th className="py-2.5 px-3 text-right">Shares</th>
                <th className="py-2.5 px-3 text-right">Profit ($)</th>
                <th className="py-2.5 px-3 text-right">Return</th>
                <th className="py-2.5 px-3 text-right">Acct %</th>
                <th className="py-2.5 pl-3 pr-6">Exit Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D232C]">
              {filteredTrades.map((t, i) => (
                <tr key={`${t.stock}-${t.sell_date}-${i}`} className="hover:bg-[#161B23]">
                  <td className="py-2.5 pl-6 pr-3 font-mono font-semibold text-[#F8FAFC]">{t.stock}</td>
                  <td className="py-2.5 px-3 font-mono whitespace-nowrap">{t.buy_date}<br /><span className="text-[#64748B]">${t.buy_price.toFixed(2)}</span></td>
                  <td className="py-2.5 px-3 font-mono whitespace-nowrap">{t.sell_date}<br /><span className="text-[#64748B]">${t.sell_price.toFixed(2)}</span></td>
                  <td className="py-2.5 px-3 font-mono text-right">{t.shares}</td>
                  <td className={`py-2.5 px-3 font-mono text-right font-semibold ${t.profit > 0 ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                    {t.profit > 0 ? '+' : ''}{t.profit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className={`py-2.5 px-3 font-mono text-right ${t.profit_pct > 0 ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                    {t.profit_pct > 0 ? '+' : ''}{t.profit_pct.toFixed(2)}%
                  </td>
                  <td className={`py-2.5 px-3 font-mono text-right ${t.account_pct > 0 ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                    {t.account_pct > 0 ? '+' : ''}{t.account_pct.toFixed(2)}%
                  </td>
                  <td className="py-2.5 pl-3 pr-6 text-[#94A3B8] min-w-[200px]">{t.sell_reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

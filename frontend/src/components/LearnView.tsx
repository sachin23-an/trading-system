import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CheckCircle2,
  EyeOff,
  HelpCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type {
  Decision,
  FactorInputs,
  FactorKey,
  LearnScenarioApiResponse,
  PaydayState,
  SimulateApiResponse,
} from '../types/trading';
import { fetchLearnScenario, simulateFactors } from '../lib/api';
import { formatSignedPct, formatVote, paydayLabel } from '../lib/scoring';
import { DecisionLabel, ScoreRuler, VoteCell } from './SignalPrimitives';

interface LearnViewProps {
  tickers: { ticker: string; company: string }[];
  initialTicker?: string;
  initialDate?: string;
  resetToken: number;
}

const DEFAULT_TICKERS = ['AAPL', 'XOM', 'BRK-B', 'JNJ', 'WMT', 'GE', 'DIS', 'VZ', 'DUK', 'ECL'];

export function LearnView({ tickers, initialTicker = 'AAPL', initialDate, resetToken }: LearnViewProps) {
  const [selectedTicker, setSelectedTicker] = useState(initialTicker);
  const [selectedDate, setSelectedDate] = useState(initialDate ?? '');
  const [scenario, setScenario] = useState<LearnScenarioApiResponse | null>(null);
  const [loadingScenario, setLoadingScenario] = useState(true);
  const [scenarioError, setScenarioError] = useState<string | null>(null);

  const [inputs, setInputs] = useState<FactorInputs>({
    trendPctVs200d: 0,
    momentum3mPct: 0,
    rsiValue: 50,
    vixValue: 18,
    paydayWindow: 'neutral',
  });
  const [userGuess, setUserGuess] = useState<Decision | null>(null);
  const [simResult, setSimResult] = useState<SimulateApiResponse | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [show3mWindow, setShow3mWindow] = useState(true);

  const loadScenario = (stock: string, date?: string) => {
    setLoadingScenario(true);
    setScenarioError(null);
    setUserGuess(null);
    setSimResult(null);
    setSimError(null);
    fetchLearnScenario(stock, date)
      .then((res) => {
        setScenario(res);
        setSelectedTicker(res.ticker);
        setSelectedDate(res.date);
        setInputs({ ...res.inputs });
        setLoadingScenario(false);
      })
      .catch((err: unknown) => {
        setScenarioError(err instanceof Error ? err.message : 'Unable to load scenario');
        setLoadingScenario(false);
      });
  };

  useEffect(() => {
    loadScenario(initialTicker, initialDate);
  }, [initialTicker, initialDate]);

  useEffect(() => {
    if (resetToken > 0 && scenario) {
      setInputs({ ...scenario.inputs });
      setUserGuess(null);
      setSimResult(null);
    }
  }, [resetToken]);

  const runSimulation = (choice: Decision, customInputs?: FactorInputs) => {
    const target = customInputs ?? inputs;
    setUserGuess(choice);
    setSimulating(true);
    setSimError(null);
    simulateFactors(target)
      .then((res) => {
        setSimResult(res);
        setSimulating(false);
      })
      .catch((err: unknown) => {
        setSimError(err instanceof Error ? err.message : 'Simulation failed');
        setSimulating(false);
      });
  };

  // Re-run simulation live when sliders move after revealing
  useEffect(() => {
    if (!userGuess || !scenario) return;
    const t = setTimeout(() => {
      simulateFactors(inputs)
        .then((res) => setSimResult(res))
        .catch(() => {});
    }, 180);
    return () => clearTimeout(t);
  }, [inputs, userGuess, scenario]);

  const diffs = useMemo(() => {
    if (!scenario || !simResult) return [];
    const base = scenario.inputs;
    const list: { key: FactorKey; label: string; beforeVal: string; afterVal: string; beforeVote: number; afterVote: number }[] = [];
    if (Math.abs(inputs.trendPctVs200d - base.trendPctVs200d) >= 0.05) {
      list.push({ key: 'trend', label: 'Trend', beforeVal: `${formatSignedPct(base.trendPctVs200d)}`, afterVal: `${formatSignedPct(inputs.trendPctVs200d)}`, beforeVote: scenario.votes.trend, afterVote: simResult.votes.trend });
    }
    if (Math.abs(inputs.momentum3mPct - base.momentum3mPct) >= 0.05) {
      list.push({ key: 'momentum', label: 'Momentum', beforeVal: `${formatSignedPct(base.momentum3mPct)}`, afterVal: `${formatSignedPct(inputs.momentum3mPct)}`, beforeVote: scenario.votes.momentum, afterVote: simResult.votes.momentum });
    }
    if (Math.abs(inputs.rsiValue - base.rsiValue) >= 0.5) {
      list.push({ key: 'rsi', label: 'RSI', beforeVal: `${Math.round(base.rsiValue)}`, afterVal: `${Math.round(inputs.rsiValue)}`, beforeVote: scenario.votes.rsi, afterVote: simResult.votes.rsi });
    }
    if (Math.abs(inputs.vixValue - base.vixValue) >= 0.1) {
      list.push({ key: 'vix', label: 'VIX', beforeVal: `${base.vixValue.toFixed(1)}`, afterVal: `${inputs.vixValue.toFixed(1)}`, beforeVote: scenario.votes.vix, afterVote: simResult.votes.vix });
    }
    if (inputs.paydayWindow !== base.paydayWindow) {
      list.push({ key: 'payday', label: 'Payday', beforeVal: paydayLabel(base.paydayWindow), afterVal: paydayLabel(inputs.paydayWindow), beforeVote: scenario.votes.payday, afterVote: simResult.votes.payday });
    }
    return list;
  }, [scenario, simResult, inputs]);

  const tickerList = tickers.length > 0 ? tickers.map((t) => t.ticker) : DEFAULT_TICKERS;
  const selectedPoint = scenario?.priceSeries[scenario.priceSeries.length - 1];
  const minPrice = scenario ? Math.min(...scenario.priceSeries.map((p) => Math.min(p.price, p.ma200))) : 0;
  const maxPrice = scenario ? Math.max(...scenario.priceSeries.map((p) => Math.max(p.price, p.ma200))) : 100;
  const isRevealed = userGuess !== null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            Interactive Learn Lab
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8] max-w-2xl">
            Pick any stock and historical date, adjust the five factors, guess first, then run the real Python decision engine (<span className="font-mono text-[#CBD5E1]">POST /api/learn/simulate</span>).
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#64748B] whitespace-nowrap">
          <span className="font-medium text-[#F1F5F9]">1. Load &amp; adjust</span>
          <span>→</span>
          <span className={!isRevealed ? 'font-medium text-[#60A5FA]' : ''}>2. Guess first</span>
          <span>→</span>
          <span className={isRevealed ? 'font-medium text-[#34D399]' : ''}>3. Real verdict</span>
        </div>
      </div>

      {/* Real Stock & Date Selector */}
      <section className="surface-card rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            loadScenario(selectedTicker, selectedDate || undefined);
          }}
        >
          <div className="space-y-1">
            <label htmlFor="learn-stock" className="text-[11px] font-medium text-[#64748B] uppercase tracking-wide block">Stock</label>
            <select
              id="learn-stock"
              value={selectedTicker}
              onChange={(e) => {
                setSelectedTicker(e.target.value);
                loadScenario(e.target.value, selectedDate || undefined);
              }}
              className="px-3 py-2 text-xs font-medium bg-[#0B0D10] border border-[#262C36] rounded-md text-[#F8FAFC] cursor-pointer"
            >
              {tickerList.map((tk) => (
                <option key={tk} value={tk} className="bg-[#12161C]">{tk}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="learn-date" className="text-[11px] font-medium text-[#64748B] uppercase tracking-wide block">Date</label>
            <input
              id="learn-date"
              type="date"
              value={selectedDate}
              min={scenario?.first_day ?? '2016-01-04'}
              max={scenario?.last_day ?? '2026-12-24'}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 text-xs bg-[#0B0D10] border border-[#262C36] rounded-md text-[#F8FAFC]"
            />
          </div>
          <button type="submit" className="btn-primary px-4 py-2 text-xs font-medium rounded-md cursor-pointer">
            Load Day
          </button>
        </form>

        <div className="flex items-center gap-2 flex-wrap">
          {scenario?.presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => loadScenario(selectedTicker, p.date)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border cursor-pointer transition-colors ${
                scenario.date === p.date
                  ? 'bg-[#1A2029] border-[#3B82F6] text-[#F8FAFC]'
                  : 'bg-[#0F1216] border-[#262C36] text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              if (!scenario) return;
              setInputs({ ...scenario.inputs });
              setUserGuess(null);
              setSimResult(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] bg-[#0F1216] hover:bg-[#1A2029] border border-[#262C36] rounded-md cursor-pointer"
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>
      </section>

      {loadingScenario ? (
        <div className="surface-card rounded-lg p-12 text-center text-sm text-[#94A3B8]">
          Loading real price history for {selectedTicker}...
        </div>
      ) : scenarioError || !scenario ? (
        <div className="surface-card rounded-lg p-10 text-center text-sm text-[#F87171]">
          {scenarioError ?? 'Unable to load scenario'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            {/* Real Price Chart */}
            <section className="surface-card rounded-lg p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="text-xs text-[#64748B]">
                    {scenario.ticker} · {scenario.company} · {scenario.sector} · {scenario.dateLabel}
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-[#F8FAFC]">
                    Price vs 200-day moving average (adjusted)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShow3mWindow((v) => !v)}
                  className="px-2.5 py-1 text-xs font-medium rounded-md border bg-[#0F1216] text-[#94A3B8] border-[#262C36] hover:text-[#F8FAFC] cursor-pointer"
                >
                  {show3mWindow ? '3M marker on' : 'Show 3M marker'}
                </button>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={scenario.priceSeries} margin={{ top: 10, right: 18, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="learnFillReal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E242E" vertical={false} />
                    <XAxis dataKey="dayLabel" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={{ stroke: '#222832' }} tickLine={false} minTickGap={40} />
                    <YAxis domain={[Math.floor(minPrice * 0.96), Math.ceil(maxPrice * 1.04)]} tickFormatter={(v) => `$${v}`} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={50} />
                    <Tooltip
                      formatter={(val, name) => [`$${Number(val).toFixed(2)}`, name === 'price' ? `${scenario.ticker} Close` : '200-day avg']}
                      contentStyle={{ backgroundColor: '#12161C', borderRadius: '6px', border: '1px solid #2A313D', color: '#F8FAFC', fontSize: '12px' }}
                    />
                    {show3mWindow && scenario.priceSeries.find((p) => p.isMomentumStart) && (
                      <ReferenceLine
                        x={scenario.priceSeries.find((p) => p.isMomentumStart)?.dayLabel}
                        stroke="#475569"
                        strokeDasharray="4 4"
                        label={{ value: '3M ago', position: 'insideTopRight', fill: '#94A3B8', fontSize: 10 }}
                      />
                    )}
                    <Line type="monotone" dataKey="ma200" stroke="#D97706" strokeWidth={1.7} strokeDasharray="5 4" dot={false} name="ma200" />
                    <Area type="monotone" dataKey="price" stroke="#3B82F6" strokeWidth={2.2} fill="url(#learnFillReal)" name="price" />
                    {selectedPoint && (
                      <ReferenceDot x={selectedPoint.dayLabel} y={selectedPoint.price} r={5} fill="#3B82F6" stroke="#0B0D10" strokeWidth={2} />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#222832] text-[11px] text-[#64748B]">
                <span>Blue line: {scenario.ticker} adjusted close · Dashed amber: 200-day average</span>
                <span className="text-[#34D399]">Real historical CSV data</span>
              </div>
            </section>

            {/* Guess / Reveal Verdict Panel */}
            {!isRevealed ? (
              <section className="surface-card rounded-lg p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                      <EyeOff size={16} className="text-[#64748B]" />
                      <span>System decision hidden until you guess</span>
                    </div>
                    <p className="mt-1 text-xs text-[#94A3B8] max-w-lg">
                      Inspect the real chart and factor controls on the right, make your call (BUY, WAIT, or SELL), and we'll query the Python engine for the verdict and 10-day historical outcomes.
                    </p>
                  </div>
                </div>
                <ScoreRuler total={0} masked />
                <div className="pt-3 border-t border-[#222832] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs font-medium text-[#CBD5E1]">What will the Python engine decide?</span>
                  <div className="flex items-center gap-2">
                    {(['BUY', 'WAIT', 'SELL'] as Decision[]).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => runSimulation(choice)}
                        className={`px-4 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                          choice === 'BUY'
                            ? 'bg-[#0D231B] border-[#1B4332] text-[#34D399] hover:bg-[#123025]'
                            : choice === 'SELL'
                              ? 'bg-[#281316] border-[#4C2327] text-[#F87171] hover:bg-[#34181C]'
                              : 'bg-[#241C0E] border-[#463619] text-[#FBBF24] hover:bg-[#2F2513]'
                        }`}
                      >
                        Guess {choice}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            ) : (
              <section className="surface-card rounded-lg p-5 sm:p-6 space-y-6">
                {simulating && !simResult ? (
                  <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#94A3B8]">
                    <Loader2 size={16} className="animate-spin" /> Running Python simulator...
                  </div>
                ) : simError ? (
                  <div className="text-sm text-[#F87171]">{simError}</div>
                ) : simResult ? (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#222832]">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          {userGuess === simResult.decision ? (
                            <><CheckCircle2 size={16} className="text-[#34D399]" /><span className="text-[#34D399]">Nice call — your guess matched the engine.</span></>
                          ) : (
                            <><HelpCircle size={16} className="text-[#FBBF24]" /><span className="text-[#FBBF24]">Different from your guess — here's the exact vote breakdown.</span></>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <span className="text-xs text-[#64748B]">Your guess:</span>
                          <DecisionLabel decision={userGuess} size="sm" />
                          <ArrowRight size={14} className="text-[#475569]" />
                          <span className="text-xs text-[#64748B]">Engine verdict:</span>
                          <DecisionLabel decision={simResult.decision} size="md" />
                          <span className="font-mono tabular-nums text-sm font-semibold text-[#F8FAFC]">Total {formatVote(simResult.total)}</span>
                        </div>
                      </div>
                      <button type="button" onClick={() => { setUserGuess(null); setSimResult(null); }} className="text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD] cursor-pointer">
                        Hide &amp; guess again
                      </button>
                    </div>

                    <div className="space-y-2">
                      <ScoreRuler total={simResult.total} previousTotal={diffs.length > 0 ? scenario.total : undefined} />
                      <p className="text-xs text-[#94A3B8] pt-1">{simResult.why}</p>
                    </div>

                    {diffs.length > 0 && (
                      <div className="pt-4 border-t border-[#222832] space-y-2">
                        <h3 className="text-sm font-semibold text-[#F8FAFC]">What you changed vs {scenario.date}</h3>
                        {diffs.map((d) => (
                          <div key={d.key} className="flex items-center justify-between text-xs py-1.5 border-b border-[#1D232C] last:border-b-0">
                            <span><strong className="text-[#F8FAFC]">{d.label}:</strong> <span className="font-mono text-[#64748B]">{d.beforeVal}</span> → <span className="font-mono text-[#E2E8F0]">{d.afterVal}</span></span>
                            <span className="inline-flex items-center gap-1"><VoteCell vote={d.beforeVote as -1 | 0 | 1} compact /> → <VoteCell vote={d.afterVote as -1 | 0 | 1} compact /></span>
                          </div>
                        ))}
                        <p className="text-[11px] text-[#64748B]">Real decision on {scenario.date}: <strong className="text-[#CBD5E1]">{scenario.decision}</strong> (total {formatVote(scenario.total)}).</p>
                      </div>
                    )}

                    <div className="pt-4 border-t border-[#222832] space-y-3">
                      <h3 className="text-sm font-semibold text-[#F8FAFC]">Reason for each vote (from Python engine)</h3>
                      <ul className="divide-y divide-[#1D232C]">
                        {(['trend', 'momentum', 'rsi', 'vix', 'payday'] as FactorKey[]).map((key) => (
                          <li key={key} className="py-2.5 first:pt-0 last:pb-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-medium text-[#F8FAFC] capitalize">{key}</span>
                              <VoteCell vote={simResult.votes[key]} compact />
                            </div>
                            <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">{simResult.explanations[key]}</p>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-4 border-t border-[#222832] space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                        <h3 className="text-sm font-semibold text-[#F8FAFC]">
                          After similar days ({simResult.similar_days.horizon_days} trading days later)
                        </h3>
                        <span className="text-[11px] text-[#64748B]">
                          Real 2017–2022 design years · {simResult.similar_days.count} matching cases
                        </span>
                      </div>

                      {simResult.similar_days.count < 100 ? (
                        <p className="text-xs text-[#94A3B8]">
                          Only <strong className="text-[#F8FAFC]">{simResult.similar_days.count}</strong> similar days appeared in 2017–2022 — too small a sample to draw conclusions.
                        </p>
                      ) : (
                        <div className="grid grid-cols-3 gap-4 py-3 border-y border-[#222832]">
                          <div>
                            <div className="text-[11px] text-[#64748B]">Finished higher</div>
                            <div className="mt-0.5 font-mono tabular-nums text-lg font-semibold text-[#34D399]">
                              {simResult.similar_days.positive_share_pct}%
                            </div>
                            <div className="text-[10px] text-[#64748B]">Baseline: {simResult.similar_days.normal_up_pct}%</div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#64748B]">Avg 10-day move</div>
                            <div className={`mt-0.5 font-mono tabular-nums text-lg font-semibold ${(simResult.similar_days.avg_return_pct ?? 0) >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                              {formatSignedPct(simResult.similar_days.avg_return_pct ?? 0, 2)}
                            </div>
                            <div className="text-[10px] text-[#64748B]">Baseline: {formatSignedPct(simResult.similar_days.normal_return_pct, 2)}</div>
                          </div>
                          <div>
                            <div className="text-[11px] text-[#64748B]">Matches found</div>
                            <div className="mt-0.5 font-mono tabular-nums text-lg font-semibold text-[#F8FAFC]">
                              {simResult.similar_days.count}
                            </div>
                            <div className="text-[10px] text-[#64748B]">Exact 5-vote match</div>
                          </div>
                        </div>
                      )}
                      <p className="text-[11px] text-[#64748B]">Historical frequency, not a prediction. For education only — not financial advice.</p>
                    </div>
                  </>
                ) : null}
              </section>
            )}
          </div>

          {/* Right Sliders Panel (Aligned to real config.py thresholds!) */}
          <aside aria-label="Factor controls" className="lg:col-span-5 surface-card rounded-lg p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
            <div className="pb-4 border-b border-[#222832]">
              <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Adjust the 5 factors</h2>
              <p className="mt-1 text-xs text-[#64748B]">
                Initialized from real values on {scenario.date}. Exact rules from <span className="font-mono">config.py</span>.
              </p>
            </div>

            <div className="space-y-2 pb-4 border-b border-[#1D232C]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="slider-trend" className="text-sm font-medium text-[#F8FAFC]">Trend</label>
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums text-xs text-[#CBD5E1]">{formatSignedPct(inputs.trendPctVs200d)} vs 200d</span>
                  {isRevealed && simResult && <VoteCell vote={simResult.votes.trend} compact />}
                </div>
              </div>
              <p className="text-xs text-[#64748B]">&gt; 0% votes +1 · &lt; 0% votes -1</p>
              <input id="slider-trend" type="range" min={-50} max={50} step={0.1} value={inputs.trendPctVs200d} onChange={(e) => setInputs((p) => ({ ...p, trendPctVs200d: Number(e.target.value) }))} className="factor-slider" />
            </div>

            <div className="space-y-2 pb-4 border-b border-[#1D232C]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="slider-momentum" className="text-sm font-medium text-[#F8FAFC]">Momentum (3M)</label>
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums text-xs text-[#CBD5E1]">{formatSignedPct(inputs.momentum3mPct)}</span>
                  {isRevealed && simResult && <VoteCell vote={simResult.votes.momentum} compact />}
                </div>
              </div>
              <p className="text-xs text-[#64748B]">&gt; +3% votes +1 · &lt; -3% votes -1</p>
              <input id="slider-momentum" type="range" min={-50} max={50} step={0.1} value={inputs.momentum3mPct} onChange={(e) => setInputs((p) => ({ ...p, momentum3mPct: Number(e.target.value) }))} className="factor-slider" />
            </div>

            <div className="space-y-2 pb-4 border-b border-[#1D232C]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="slider-rsi" className="text-sm font-medium text-[#F8FAFC]">RSI (14-day)</label>
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums text-xs text-[#CBD5E1]">{inputs.rsiValue.toFixed(1)}</span>
                  {isRevealed && simResult && <VoteCell vote={simResult.votes.rsi} compact />}
                </div>
              </div>
              <p className="text-xs text-[#64748B]">&lt; 35 cheap (+1) · &gt; 70 overheated (-1)</p>
              <input id="slider-rsi" type="range" min={0} max={100} step={0.5} value={inputs.rsiValue} onChange={(e) => setInputs((p) => ({ ...p, rsiValue: Number(e.target.value) }))} className="factor-slider" />
            </div>

            <div className="space-y-2 pb-4 border-b border-[#1D232C]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="slider-vix" className="text-sm font-medium text-[#F8FAFC]">VIX (Fear Gauge)</label>
                <div className="flex items-center gap-2">
                  <span className="font-mono tabular-nums text-xs text-[#CBD5E1]">{inputs.vixValue.toFixed(1)}</span>
                  {isRevealed && simResult && <VoteCell vote={simResult.votes.vix} compact />}
                </div>
              </div>
              <p className="text-xs text-[#64748B]">&lt; 20 calm (+1) · &gt; 30 fear (-1)</p>
              <input id="slider-vix" type="range" min={9} max={85} step={0.2} value={inputs.vixValue} onChange={(e) => setInputs((p) => ({ ...p, vixValue: Number(e.target.value) }))} className="factor-slider" />
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#F8FAFC]">Payday window (custom factor)</span>
                {isRevealed && simResult && <VoteCell vote={simResult.votes.payday} compact />}
              </div>
              <p className="text-xs text-[#64748B]">Mid-month (13th–16th) or month-end (28th–3rd) votes +1.</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'inflow', label: 'Payday (+1)', hint: '13–16th / 28–3rd' },
                    { id: 'neutral', label: 'Regular (0)', hint: 'Other days' },
                  ] as { id: PaydayState; label: string; hint: string }[]
                ).map((opt) => {
                  const active = inputs.paydayWindow === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setInputs((p) => ({ ...p, paydayWindow: opt.id }))}
                      className={`py-2 px-3 rounded-md border text-center cursor-pointer transition-colors ${
                        active ? 'bg-[#1A2029] border-[#3B82F6] text-[#F8FAFC]' : 'bg-[#0F1216] border-[#262C36] text-[#94A3B8]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.label}</div>
                      <div className="text-[10px] text-[#64748B]">{opt.hint}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

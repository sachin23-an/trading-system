import type {
  BacktestApiResponse,
  DecisionsApiResponse,
  FactorInputs,
  LearnScenarioApiResponse,
  SimulateApiResponse,
} from '../types/trading';

export async function fetchDecisions(): Promise<DecisionsApiResponse> {
  const res = await fetch('/api/decisions');
  if (!res.ok) throw new Error(`Failed to load decisions (${res.status})`);
  return res.json();
}

export async function fetchBacktest(): Promise<BacktestApiResponse> {
  const res = await fetch('/api/backtest');
  if (!res.ok) throw new Error(`Failed to load backtest (${res.status})`);
  return res.json();
}

export async function fetchLearnScenario(
  stock: string,
  date?: string
): Promise<LearnScenarioApiResponse> {
  const params = new URLSearchParams({ stock });
  if (date) params.set('date', date);
  const res = await fetch(`/api/learn/scenario?${params.toString()}`);
  if (!res.ok) throw new Error(`Failed to load scenario (${res.status})`);
  return res.json();
}

export async function simulateFactors(
  inputs: FactorInputs
): Promise<SimulateApiResponse> {
  const res = await fetch('/api/learn/simulate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inputs),
  });
  if (!res.ok) throw new Error(`Simulation failed (${res.status})`);
  return res.json();
}

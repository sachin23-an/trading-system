import { useEffect, useState } from 'react';
import type { AppView, DecisionsApiResponse } from './types/trading';
import { fetchDecisions } from './lib/api';
import { TopBar } from './components/TopBar';
import { DecisionsView } from './components/DecisionsView';
import { BacktestView } from './components/BacktestView';
import { LearnView } from './components/LearnView';
import { GuideView } from './components/GuideView';
import { ApiContractModal } from './components/ApiContractModal';

function viewFromPath(): AppView {
  const path = window.location.pathname.toLowerCase();
  if (path.startsWith('/backtest')) return 'backtest';
  if (path.startsWith('/learn')) return 'learn';
  if (path.startsWith('/guide')) return 'guide';
  return 'decisions';
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(viewFromPath);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [learnTicker, setLearnTicker] = useState<string>('AAPL');
  const [learnDate, setLearnDate] = useState<string | undefined>(undefined);
  const [learnResetToken, setLearnResetToken] = useState(0);

  const [decisionsData, setDecisionsData] = useState<DecisionsApiResponse | null>(null);
  const [loadingDecisions, setLoadingDecisions] = useState(true);
  const [decisionsError, setDecisionsError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get('stock');
    const d = params.get('date');
    if (s) setLearnTicker(s);
    if (d) setLearnDate(d);

    const onPop = () => setActiveView(viewFromPath());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadDecisions = () => {
    setLoadingDecisions(true);
    setDecisionsError(null);
    fetchDecisions()
      .then((res) => {
        setDecisionsData(res);
        setLoadingDecisions(false);
      })
      .catch((err: unknown) => {
        setDecisionsError(err instanceof Error ? err.message : 'Unable to reach Flask API');
        setLoadingDecisions(false);
      });
  };

  useEffect(() => {
    loadDecisions();
  }, []);

  const handleSelectView = (view: AppView) => {
    setActiveView(view);
    const url = view === 'decisions' ? '/' : `/${view}`;
    if (window.location.pathname !== url) {
      window.history.pushState({}, '', url);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenInLearn = (ticker?: string, date?: string) => {
    if (ticker) setLearnTicker(ticker);
    setLearnDate(date ?? decisionsData?.as_of);
    handleSelectView('learn');
  };

  const handlePrimaryAction = () => {
    if (activeView === 'learn') {
      setLearnResetToken((t) => t + 1);
    } else {
      handleOpenInLearn('AAPL', decisionsData?.as_of);
    }
  };

  const availableTickers = decisionsData?.stocks.map((s) => ({
    ticker: s.ticker,
    company: s.company,
  })) ?? [];

  return (
    <div className="min-h-screen flex flex-col app-canvas text-[#F1F5F9]">
      <TopBar
        activeView={activeView}
        onSelectView={handleSelectView}
        onPrimaryAction={handlePrimaryAction}
      />

      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="max-w-[1320px] mx-auto">
          {activeView === 'decisions' && (
            <DecisionsView
              data={decisionsData}
              loading={loadingDecisions}
              error={decisionsError}
              onRetry={loadDecisions}
              onOpenInLearn={(ticker) => handleOpenInLearn(ticker, decisionsData?.as_of)}
            />
          )}

          {activeView === 'backtest' && (
            <BacktestView onOpenApiModal={() => setApiModalOpen(true)} />
          )}

          {activeView === 'learn' && (
            <LearnView
              tickers={availableTickers}
              initialTicker={learnTicker}
              initialDate={learnDate}
              resetToken={learnResetToken}
            />
          )}

          {activeView === 'guide' && (
            <GuideView
              onOpenLearn={() => handleOpenInLearn('AAPL', decisionsData?.as_of)}
              onOpenApiModal={() => setApiModalOpen(true)}
            />
          )}
        </div>
      </main>

      <footer className="border-t border-[#1F242C] py-5 px-4 sm:px-6 lg:px-8 text-xs text-[#64748B]">
        <div className="max-w-[1320px] mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>SignalLens · 5-Factor Trading Decision System · Historical data only, no real money, not financial advice.</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setApiModalOpen(true)}
              className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              API Docs
            </button>
            <a
              href="https://github.com/sachin23-an/trading-system"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#60A5FA] hover:underline"
            >
              GitHub Repo
            </a>
          </div>
        </div>
      </footer>

      <ApiContractModal open={apiModalOpen} onClose={() => setApiModalOpen(false)} />
    </div>
  );
}

import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import type { Decision, Vote } from '../types/trading';
import { formatVote } from '../lib/scoring';

interface DecisionLabelProps {
  decision: Decision;
  size?: 'sm' | 'md' | 'lg';
}

export function DecisionLabel({ decision, size = 'sm' }: DecisionLabelProps) {
  const Icon =
    decision === 'BUY' ? TrendingUp : decision === 'SELL' ? TrendingDown : Minus;

  const colorClasses =
    decision === 'BUY'
      ? 'text-[#34D399] bg-[#0D231B] border-[#1B4332]'
      : decision === 'SELL'
        ? 'text-[#F87171] bg-[#281316] border-[#4C2327]'
        : 'text-[#FBBF24] bg-[#241C0E] border-[#463619]';

  const sizeClasses =
    size === 'lg'
      ? 'px-3 py-1.5 text-sm gap-2 font-semibold'
      : size === 'md'
        ? 'px-2.5 py-1 text-xs gap-1.5 font-semibold'
        : 'px-2 py-0.5 text-xs gap-1 font-semibold';

  const iconSize = size === 'lg' ? 16 : 13;

  return (
    <span
      className={`inline-flex items-center rounded border tracking-wide whitespace-nowrap shrink-0 ${colorClasses} ${sizeClasses}`}
    >
      <Icon size={iconSize} strokeWidth={2.2} aria-hidden="true" />
      <span>{decision}</span>
    </span>
  );
}

interface VoteCellProps {
  vote: Vote;
  compact?: boolean;
}

export function VoteCell({ vote, compact = false }: VoteCellProps) {
  const tone =
    vote === 1
      ? 'text-[#34D399] bg-[#0D231B]'
      : vote === -1
        ? 'text-[#F87171] bg-[#281316]'
        : 'text-[#94A3B8] bg-[#1C212A]';

  return (
    <span
      className={`inline-flex items-center justify-center font-mono tabular-nums font-medium rounded whitespace-nowrap ${tone} ${
        compact ? 'min-w-[2.1rem] py-0.5 px-1.5 text-xs' : 'min-w-[2.5rem] py-1 px-2 text-xs'
      }`}
    >
      {formatVote(vote)}
    </span>
  );
}

interface ScoreRulerProps {
  total: number;
  previousTotal?: number;
  masked?: boolean;
}

/**
 * Horizontal visual scale from -5 to +5 showing the exact SELL (-5 to -1),
 * WAIT (0 to +2), and BUY (+3 to +5) decision zones with flat institutional colors.
 */
export function ScoreRuler({ total, previousTotal, masked = false }: ScoreRulerProps) {
  const ticks = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
  const toPercent = (score: number) => ((score + 5) / 10) * 100;

  return (
    <div className="w-full select-none">
      <div className="grid grid-cols-11 text-[11px] font-medium mb-2">
        <div className="col-span-5 text-[#F87171]">SELL (-5 to -1)</div>
        <div className="col-span-3 text-[#FBBF24] text-center">WAIT (0 to +2)</div>
        <div className="col-span-3 text-[#34D399] text-right">BUY (+3 to +5)</div>
      </div>

      <div className="relative h-2.5 w-full rounded-full overflow-hidden flex bg-[#1C212A] border border-[#28303D]">
        <div className="h-full bg-[#4C2327]" style={{ width: '45%' }} />
        <div className="h-full bg-[#463619] border-x border-[#0B0D10]" style={{ width: '30%' }} />
        <div className="h-full bg-[#1B4332]" style={{ width: '25%' }} />

        {!masked && previousTotal !== undefined && previousTotal !== total && (
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#0B0D10] border-2 border-[#94A3B8] transition-all duration-200"
            style={{ left: `${toPercent(previousTotal)}%` }}
            title={`Original total: ${formatVote(previousTotal)}`}
          />
        )}

        {!masked && (
          <div
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[#0B0D10] transition-all duration-200 ${
              total >= 3 ? 'bg-[#34D399]' : total <= -1 ? 'bg-[#F87171]' : 'bg-[#FBBF24]'
            }`}
            style={{ left: `${toPercent(total)}%` }}
            aria-label={`Total score ${formatVote(total)}`}
          />
        )}
      </div>

      <div className="relative flex justify-between mt-2 text-[11px] font-mono tabular-nums text-[#64748B]">
        {ticks.map((t) => {
          const isCurrent = !masked && t === total;
          const isPrev =
            !masked && previousTotal !== undefined && previousTotal !== total && t === previousTotal;
          return (
            <span
              key={t}
              className={`w-5 text-center transition-colors ${
                isCurrent
                  ? 'font-semibold text-[#F8FAFC]'
                  : isPrev
                    ? 'text-[#CBD5E1] underline decoration-dotted'
                    : ''
              }`}
            >
              {formatVote(t)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

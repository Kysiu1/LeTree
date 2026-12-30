import { memo } from 'react';

interface ProgressBarProps {
  percent: number;
  color: string;
}

export const ProgressBar = memo(function ProgressBar({ percent, color }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="progress-track">
      <div className="progress-fill" style={{ width: `${clamped}%`, background: color }} />
    </div>
  );
});

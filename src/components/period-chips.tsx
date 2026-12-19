import { ChipGroup } from '@/components/chip';
import type { Period } from '@/domain/progress-period';

const LABELS: Record<Period, string> = { '7': '7 days', '30': '30 days', '90': '90 days', all: 'All' };

interface PeriodChipsProps {
  periods: readonly Period[];
  value: Period;
  onChange: (period: Period) => void;
}

export function PeriodChips({ periods, value, onChange }: PeriodChipsProps) {
  return (
    <ChipGroup
      options={periods.map((period) => ({ value: period, label: LABELS[period] }))}
      value={value}
      onChange={onChange}
    />
  );
}

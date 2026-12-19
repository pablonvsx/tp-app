import { useState } from 'react';

import { ChipGroup } from '@/components/chip';
import { Screen } from '@/components/screen';
import { StretchingPanel } from '@/components/stretching-panel';
import { WorkoutsPanel } from '@/components/workouts-panel';

type Area = 'workouts' | 'stretching';

const AREAS: readonly { value: Area; label: string }[] = [
  { value: 'workouts', label: 'Workouts' },
  { value: 'stretching', label: 'Stretching' },
];

export default function WorkoutsScreen() {
  const [area, setArea] = useState<Area>('workouts');

  return (
    <Screen>
      <ChipGroup options={AREAS} value={area} onChange={setArea} />
      {area === 'workouts' ? <WorkoutsPanel /> : <StretchingPanel />}
    </Screen>
  );
}

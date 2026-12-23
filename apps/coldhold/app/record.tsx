import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { Reading } from '../src/domain/readings.ts';
import { decodeQueue } from '../src/domain/round.ts';
import { t } from '../src/i18n';
import { useHold } from '../src/state/AppState';
import { Button, EmptyState } from '../src/ui/components';
import { RecordUnit, RoundDone } from '../src/ui/record/RecordUnit';
import { Screen } from '../src/ui/Screen';
import { useHoldTheme } from '../src/ui/theme.ts';

type Param = string | string[];
type Params = { unitId?: Param; round?: Param; c?: Param; action?: Param };

/** Walks the queue it was opened with; the queue is fixed so units do not move while a round is under way. */
function Round({ ids, params }: { ids: readonly string[]; params: Params }) {
  const { p } = useHoldTheme();
  const { units } = useHold();
  const [queue] = useState(ids);
  const [index, setIndex] = useState(0);
  const [readings, setReadings] = useState<readonly Reading[]>([]);
  const unit = units.find((u) => u.id === queue[index]);

  if (queue.length > 1 && index >= queue.length) return <RoundDone readings={readings} />;
  if (!unit) {
    return (
      <Screen fill footer={<Button label={t('common.done')} onPress={() => router.back()} />}>
        <EmptyState look={{ ink: p.muted, soft: p.well, icon: 'fridge' }} title={t('record.unitGone')} />
      </Screen>
    );
  }
  const next = (saved: Reading | null) => {
    if (queue.length === 1) { router.back(); return; }
    if (saved) setReadings((all) => [...all, saved]);
    setIndex((i) => i + 1);
  };
  return <RecordUnit key={unit.id} unit={unit} round={{ index, total: queue.length }} params={params} onNext={next} />;
}

export default function Record() {
  const { p } = useHoldTheme();
  const params = useLocalSearchParams<Params>();
  const { units, loading } = useHold();
  if (loading) return <Screen><ActivityIndicator color={p.accent} accessibilityLabel={t('common.loading')} /></Screen>;
  const known = new Set(units.map((u) => u.id));
  return <Round ids={decodeQueue(params.round ?? params.unitId, known)} params={params} />;
}

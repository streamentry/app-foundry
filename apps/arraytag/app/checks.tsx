import { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Icon, type IconName } from '@foundry/icons';
import { useJob } from '../src/keep/roofs.ts';
import { checkJob, countJob, type Check } from '../src/model/checks.ts';
import { checkLine } from '../src/model/words.ts';
import { Button, Line } from '../src/ui/controls.tsx';
import { Gone } from '../src/ui/Gone.tsx';
import { SIDE, useColors } from '../src/ui/look.ts';
import { Nothing } from '../src/ui/Page.tsx';

const SIGN: Readonly<Record<Check['kind'], IconName>> = {
  twin: 'card',
  odd: 'warning',
  count: 'wiring',
  empty: 'todo',
};

export default function Checks() {
  const p = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useJob(id);
  const checks = useMemo(() => (job === undefined ? [] : checkJob(job)), [job]);
  if (job === undefined) return <Gone />;
  const go = (c: Check): void => {
    if (c.kind === 'count')
      router.push({ pathname: '/string-edit', params: { id, string: c.strandId } });
    else router.dismissTo({ pathname: '/roof', params: { id, at: c.key, n: String(Date.now()) } });
  };
  if (checks.length === 0)
    return countJob(job).modules === 0 ? (
      <Nothing icon="home" line="No roof to check yet" />
    ) : (
      <Nothing icon="done" line="Nothing to check">
        <Button
          look="main"
          icon="share"
          label="Hand over"
          onPress={() => router.push({ pathname: '/give', params: { id } })}
        />
      </Nothing>
    );
  return (
    <View style={{ flex: 1, paddingHorizontal: SIDE }}>
      <FlashList
        data={checks}
        keyExtractor={(c) => `${c.kind}:${c.kind === 'count' ? c.strandId : c.key}`}
        renderItem={({ item }) => {
          const [title, detail] = checkLine(job, item);
          return (
            <Line
              icon={SIGN[item.kind]}
              tone={item.kind === 'empty' ? 'ink' : 'warn'}
              title={title}
              detail={detail}
              end={<Icon name="chevronRight" size={18} color={p.soft} />}
              onPress={() => go(item)}
            />
          );
        }}
      />
    </View>
  );
}

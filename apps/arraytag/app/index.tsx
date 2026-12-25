import { useCallback, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Icon } from '@foundry/icons';
import { useReviewAtRest } from '@foundry/review-request';
import { MiniRoof } from '../src/board/MiniRoof.tsx';
import { addJob } from '../src/keep/change.ts';
import { review } from '../src/keep/review.ts';
import { store, useStore } from '../src/keep/roofs.ts';
import { checkJob, countJob } from '../src/model/checks.ts';
import { dayOf } from '../src/model/days.ts';
import { SAMPLE_ID, sampleJob } from '../src/model/sample.ts';
import type { Face, Job } from '../src/model/types.ts';
import { count, open } from '../src/model/words.ts';
import { giveUnread } from '../src/phone/files.ts';
import { Button, IconButton, Line } from '../src/ui/controls.tsx';
import { SIDE, useColors } from '../src/ui/look.ts';
import { Nothing } from '../src/ui/Page.tsx';
import { T } from '../src/ui/T.tsx';
import { useCount } from '../src/ui/useCount.ts';

const newJob = (): void => router.push('/job-edit');

function JobRow({ job }: { readonly job: Job }) {
  const p = useColors();
  const {
    modules,
    mapped,
    still,
    count: checks,
  } = useMemo(() => ({ ...countJob(job), still: open(job), count: checkJob(job).length }), [job]);
  const done = modules > 0 && checks === 0;
  const state = modules === 0 ? 'No roof drawn yet' : done ? 'All mapped, nothing to check' : still;
  const tone = done ? p.good : modules === 0 ? p.soft : p.warn;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${job.name}. ${mapped} of ${count(modules, 'module')} mapped. ${state}`}
      onPress={() => router.push({ pathname: '/roof', params: { id: job.id } })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        minHeight: 104,
        paddingVertical: 12,
        paddingHorizontal: SIDE,
        borderBottomWidth: 1,
        borderBottomColor: p.line,
        backgroundColor: pressed ? p.press : 'transparent',
      })}
    >
      <View
        style={{
          width: 96,
          minHeight: 72,
          flexDirection: 'row',
          gap: 6,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {job.faces.length === 0 ? (
          <Icon name="home" size={40} color={p.soft} weight="light" />
        ) : (
          job.faces
            .slice(0, 2)
            .map((f) => <MiniRoof key={f.id} face={f} box={job.faces.length > 1 ? 45 : 84} />)
        )}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <T as="strong" numberOfLines={2}>
          {job.name}
        </T>
        <T as="code">{`${mapped}/${modules}`}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name={done ? 'done' : modules === 0 ? 'info' : 'warning'} size={15} color={tone} />
          <T as="small" tone="soft" style={{ flex: 1 }}>
            {state}
          </T>
        </View>
      </View>
    </Pressable>
  );
}

const OUTLINE = sampleJob('2026-01-01', 0).faces[0];
const bare = (face: Face): Face => ({
  ...face,
  spots: face.spots.map((s) => ({ ...s, serial: '' })),
});

export default function Roofs() {
  const { bottom } = useSafeAreaInsets();
  const { jobs, unread } = useStore();
  const tally = useCount();
  useReviewAtRest(
    review,
    useCallback(() => store().phase === 'open' && store().unread === 0, []),
  );
  const sample = (): void => {
    const now = Date.now();
    if (
      !store().jobs.some((j) => j.id === SAMPLE_ID) &&
      !addJob(sampleJob(dayOf(new Date(now)), now))
    )
      return;
    tally('sample');
    router.push({ pathname: '/roof', params: { id: SAMPLE_ID } });
  };

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton
                icon="search"
                label="Find a serial"
                onPress={() => router.push('/find')}
              />
              <IconButton
                icon="settings"
                label="Settings"
                onPress={() => router.push('/settings')}
              />
            </View>
          ),
        }}
      />
      {unread > 0 ? (
        <View style={{ paddingHorizontal: SIDE }}>
          <Line
            icon="warning"
            tone="warn"
            title={`${count(unread, 'job')} could not be read`}
            detail="Kept as it is. Tap to save a copy."
            onPress={() => void giveUnread()}
          />
        </View>
      ) : null}
      {jobs.length === 0 ? (
        <Nothing
          picture={OUTLINE === undefined ? null : <MiniRoof face={bare(OUTLINE)} box={170} />}
          line="No roofs yet"
        >
          <Button look="main" icon="add" label="Add job" onPress={newJob} />
          <Button icon="reveal" label="See a sample" onPress={sample} />
        </Nothing>
      ) : (
        <>
          <FlashList
            data={jobs}
            keyExtractor={(j) => j.id}
            renderItem={({ item }) => <JobRow job={item} />}
          />
          <View style={{ padding: SIDE, paddingBottom: bottom + 12 }}>
            <Button look="main" icon="add" label="Add job" onPress={newJob} />
          </View>
        </>
      )}
    </View>
  );
}

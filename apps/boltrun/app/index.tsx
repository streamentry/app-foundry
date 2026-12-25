import { useMemo, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Icon } from '@foundry/icons';
import { useReviewAtRest } from '@foundry/review-request';
import { sayOrder } from '../src/core/grain.ts';
import { compare, typicalCount, type Job } from '../src/core/job.ts';
import { pieceNames } from '../src/core/sheet.ts';
import { review } from '../src/shop/review.ts';
import { useShop } from '../src/shop/store.ts';
import { LyingRoll } from '../src/ui/ClothPicture.tsx';
import { Choices, IconButton, TapeButton } from '../src/ui/Controls.tsx';
import { EmptyRoll } from '../src/ui/EmptyRoll.tsx';
import { useColors, useSides } from '../src/ui/looks.ts';
import { Print, Reading } from '../src/ui/Print.tsx';
import { Foot, Notice } from '../src/ui/Sheet.tsx';
import { turnTo } from '../src/ui/useOnce.ts';
import { STAGE_ICON } from '../src/ui/stage.ts';
import { DO, JOBS, STAGE } from '../src/words.ts';

const addJob = (): void => turnTo('/new');

export default function Jobs() {
  const colors = useColors();
  const sides = useSides();
  const { top } = useSafeAreaInsets();
  const { jobs, unread } = useShop();
  const [shown, setShown] = useState<'open' | 'cut'>('open');
  const list = useMemo(
    () => jobs.filter((j) => (j.stage === 'cut') === (shown === 'cut')),
    [jobs, shown],
  );
  useReviewAtRest(review);
  return (
    <View style={{ flex: 1, backgroundColor: colors.table }}>
      <View style={[sides, { paddingTop: top + 6, paddingBottom: 10, gap: 10 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Print as="heading" accessibilityRole="header" grow>
            {JOBS.title}
          </Print>
          <IconButton icon="settings" label={JOBS.settings} onPress={() => turnTo('/settings')} />
        </View>
        {jobs.length > 0 ? (
          <Choices
            name={JOBS.which}
            value={shown}
            onChange={setShown}
            options={[
              {
                value: 'open',
                label: JOBS.open,
                mark: <Icon name="ruler" size={15} color={colors.chalk} />,
              },
              {
                value: 'cut',
                label: JOBS.cut,
                mark: <Icon name="scissors" size={15} color={colors.chalk} />,
              },
            ]}
          />
        ) : null}
        {unread.length > 0 ? (
          <Notice icon="warning" tone="stop">
            {JOBS.unread(unread.length)}
          </Notice>
        ) : null}
      </View>
      <FlashList
        data={list}
        keyExtractor={(job) => job.id}
        renderItem={({ item }) => <JobStrip job={item} />}
        ListEmptyComponent={
          <View style={sides}>
            {shown === 'cut' && jobs.length > 0 ? (
              <EmptyRoll icon="scissors" words={JOBS.noneCut} />
            ) : (
              <EmptyRoll icon="ruler" words={JOBS.empty} />
            )}
          </View>
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />
      <Foot>
        <TapeButton label={DO.newJob} icon="add" onPress={addJob} />
      </Foot>
    </View>
  );
}

/** Length first, then whose it is, then the roll it comes from. */
function JobStrip({ job }: { job: Job }) {
  const colors = useColors();
  const sides = useSides();
  const { width } = useWindowDimensions();
  const { chosen } = compare(job);
  const pieces = useMemo(() => pieceNames(job), [job]);
  const length = chosen.ok && chosen.order > 0 ? chosen.order : null;
  const typical = typicalCount(job);
  const state = [STAGE[job.stage], typical > 0 && length !== null ? JOBS.typical(typical) : '']
    .filter(Boolean)
    .join(', ');
  const said = length === null ? JOBS.noLength : sayOrder(length, job.ruler);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${job.name}, ${said}, ${state}`}
      onPress={() => turnTo('/job', { id: job.id })}
      style={({ pressed }) => [
        sides,
        {
          gap: 8,
          paddingVertical: 14,
          borderTopWidth: 1,
          borderColor: colors.line,
          backgroundColor: pressed ? colors.line : colors.table,
        },
      ]}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
        {length === null ? (
          <Icon name="empty" size={30} color={colors.chalk} />
        ) : (
          <Reading grains={length} ruler={job.ruler} of="order" />
        )}
        <View style={{ flexGrow: 1, flexBasis: 150, gap: 2 }}>
          <Print as="name">{job.name}</Print>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name={STAGE_ICON[job.stage]} size={14} color={colors.chalk} />
            <Print as="fine" tone="chalk">
              {length === null ? JOBS.noLength : state}
            </Print>
          </View>
        </View>
      </View>
      {chosen.ok ? (
        <LyingRoll
          job={job}
          estimate={chosen}
          pieces={pieces}
          width={width - 2 * sides.paddingHorizontal}
          most={64}
        />
      ) : null}
    </Pressable>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { Icon } from '@foundry/icons';
import { suggest, type Suggestion } from '../src/domain/arrange.ts';
import { clock, clockAt } from '../src/domain/clock.ts';
import { buildTimeline } from '../src/domain/timeline.ts';
import { isAct, type House, type Recital } from '../src/domain/types.ts';
import { itemName, setupName } from '../src/domain/words.ts';
import { changeItems, cheer } from '../src/state/act.ts';
import { useStore } from '../src/state/store.ts';
import { DO, SUGGEST, suggestionWords } from '../src/strings.ts';
import { useOnce } from '../src/ui/ask.ts';
import { CueButton, PlainButton } from '../src/ui/controls.tsx';
import { Empty } from '../src/ui/Empty.tsx';
import { useGel, useH24, useInk } from '../src/ui/look.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';
import { TimeRow } from '../src/ui/TimeRow.tsx';
import { Strip } from '../src/ui/Strip.tsx';
import { Gone } from '../src/views/Gone.tsx';

export default function SuggestPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { recitals, house } = useStore();
  const recital = recitals.find((r) => r.id === id);
  if (!recital || recital.run) return <Gone />;
  return <Suggest recital={recital} house={house} />;
}

function Suggest({ recital, house }: { recital: Recital; house: House }) {
  const ink = useInk();
  // Undefined: still at it. The page is drawn first, so that a long programme does not look like a frozen app.
  const [found, setFound] = useState<Suggestion | null | undefined>(undefined);
  const [items] = useState(recital.items);
  useEffect(() => {
    const timer = setTimeout(() => setFound(suggest(items, house)), 60);
    return () => clearTimeout(timer);
  }, [items, house]);

  if (found === undefined)
    return (
      <Page>
        <View style={{ paddingVertical: 60, gap: 14, alignItems: 'center' }}>
          <ActivityIndicator color={ink.cue} />
          <Say shade="pencil" accessibilityLiveRegion="polite">
            {SUGGEST.thinking}
          </Say>
        </View>
      </Page>
    );
  if (found === null)
    return (
      <Page>
        <Empty icon="done" title={SUGGEST.none} body={SUGGEST.noneBody} />
      </Page>
    );
  return <Found recital={recital} house={house} found={found} />;
}

function Found({ recital, house, found }: { recital: Recital; house: House; found: Suggestion }) {
  const ink = useInk();
  const gel = useGel(house);
  const h24 = useH24();
  const track = useTrack();
  const once = useOnce();
  const { headline, reasons } = suggestionWords(found);
  const before = useMemo(() => buildTimeline(recital.items, house), [recital.items, house]);
  const after = useMemo(() => buildTimeline(found.items, house), [found.items, house]);
  const was = new Map(recital.items.map((i, at) => [i.id, at]));
  const apply = (): void =>
    once(() => {
      if (!changeItems(recital.id, () => found.items)) return false;
      track('feature_used', { feature: 'suggestion' });
      cheer();
      router.back();
      return true;
    });
  return (
    <Page
      foot={
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <View style={{ flexGrow: 1 }}>
            <CueButton label={DO.apply} icon="check" onPress={apply} />
          </View>
          <PlainButton label={DO.keep} icon="close" onPress={() => router.back()} />
        </View>
      }
    >
      <Say as="title" accessibilityRole="header">
        {headline}
      </Say>
      <View style={{ gap: 6 }}>
        <Say as="small" shade="pencil">
          {SUGGEST.before}
        </Say>
        <Strip timeline={before} house={house} />
        <Say as="small" shade="pencil">
          {SUGGEST.after}
        </Say>
        <Strip timeline={after} house={house} />
      </View>
      <Part title={SUGGEST.why}>
        {reasons.map((r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 10 }}>
            <Icon name="check" size={18} color={ink.cue} />
            <Say style={{ flex: 1 }}>{r}</Say>
          </View>
        ))}
      </Part>
      <Part title={SUGGEST.order}>
        {after.rows.map(({ item, at }, index) => {
          const from = was.get(item.id) ?? index;
          const time = clock(clockAt(recital.start, at, 'start'), h24);
          return (
            <TimeRow key={item.id} time={time}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View
                  style={{
                    flex: 1,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderStartWidth: isAct(item) ? 6 : 2,
                    borderColor: isAct(item) ? gel(item.setupId) : ink.pencil,
                  }}
                >
                  <Say as="key">{itemName(item)}</Say>
                  {isAct(item) ? (
                    <Say as="small" shade="pencil">
                      {setupName(house, item.setupId)}
                    </Say>
                  ) : null}
                </View>
                {from === index ? null : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Icon
                      name={from > index ? 'moveUp' : 'moveDown'}
                      size={14}
                      color={ink.pencil}
                    />
                    <Say as="band" shade="pencil">
                      {String(Math.abs(from - index))}
                    </Say>
                  </View>
                )}
              </View>
            </TimeRow>
          );
        })}
      </Part>
    </Page>
  );
}

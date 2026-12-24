import { useCallback, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useReviewAtRest } from '@foundry/review-request';
import { act } from '../src/keep/act.ts';
import { takeLandingBin } from '../src/keep/landing.ts';
import { review } from '../src/keep/review.ts';
import { useBoard } from '../src/keep/store.ts';
import { binCores, boardSums, openBin } from '../src/logic/board.ts';
import { stepOf, unpull, type Bin, type Core } from '../src/logic/shop.ts';
import { answerNudges } from '../src/phone/bell.ts';
import { CoreTag } from '../src/ui/CoreTag.tsx';
import { Foot } from '../src/ui/Page.tsx';
import { PushButton } from '../src/ui/Press.tsx';
import { usePaint, useSides, useToday } from '../src/ui/style.ts';
import { Txt } from '../src/ui/Txt.tsx';
import { Broken } from '../src/views/Broken.tsx';
import { Empty } from '../src/views/Empty.tsx';
import { NextStep } from '../src/views/NextStep.tsx';
import { BIN_ICONS, Slab } from '../src/views/Slab.tsx';

export default function BoardPage() {
  return useBoard().phase === 'broken' ? <Broken /> : <OpenBoard />;
}

function OpenBoard() {
  const { shop, prefs, recall } = useBoard();
  const paint = usePaint();
  const sides = useSides();
  const today = useToday();
  const [picked, setPicked] = useState<Bin | null>(null);
  const [movedId, setMovedId] = useState<string | null>(null);
  // The strip is true only while the core is where the strip says it is.
  const moved = shop.cores.find((c) => c.id === movedId && stepOf(c) === 'van') ?? null;
  const bin = picked ?? openBin(shop);
  const sums = boardSums(shop, today, prefs.warnDays);
  const names = new Map(shop.suppliers.map((s) => [s.id, s.name]));
  const asking = recall.answer === null && shop.cores.length > 0;
  useReviewAtRest(
    review,
    useCallback(() => !asking && moved === null, [asking, moved]),
  );

  useFocusEffect(
    useCallback(() => {
      const landing = takeLandingBin();
      if (landing !== null) setPicked(landing);
      return () => setMovedId(null);
    }, []),
  );

  const justMoved = (core: Core): void => {
    // Stay with the bin that was open, so that the next part can follow.
    setPicked(bin);
    setMovedId(core.id);
    AccessibilityInfo.announceForAccessibility(`${core.part} is in the van.`);
  };
  return (
    <View style={{ flex: 1, backgroundColor: paint.floor }}>
      <FlashList
        data={binCores(shop, bin)}
        keyExtractor={(core) => core.id}
        extraData={[prefs, today, names]}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListHeaderComponent={
          <View>
            <Slab
              sums={sums}
              coin={prefs.coin}
              bin={bin}
              onBin={(next) => {
                setPicked(next);
                setMovedId(null);
              }}
            />
            <View style={[sides, { paddingTop: 12, gap: 12 }]}>
              {moved === null ? null : <Moved core={moved} onDone={() => setMovedId(null)} />}
              {asking && moved === null ? <Question /> : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={[sides, { paddingTop: 4 }]}>
            <NothingHere bin={bin} first={shop.cores.length === 0} />
          </View>
        }
        renderItem={({ item }) => (
          <View style={[sides, { paddingBottom: 12 }]}>
            <CoreTag
              core={item}
              supplier={names.get(item.supplierId) ?? ''}
              today={today}
              prefs={prefs}
              onPress={() => router.navigate({ pathname: '/core', params: { id: item.id } })}
              action={<NextStep core={item} onMoved={justMoved} />}
            />
          </View>
        )}
      />
      <Foot>
        <PushButton
          label="Log core"
          icon="add"
          look="hazard"
          wide
          onPress={() => router.navigate('/log')}
        />
        {sums.bins.van.count > 0 ? (
          <PushButton
            label="Drop-off"
            icon="storefront"
            spoken="Drop-off run, by supplier"
            onPress={() => router.navigate('/drop-off')}
          />
        ) : null}
      </Foot>
    </View>
  );
}

const NOTHING: Readonly<Record<Bin, readonly [line: string, hint: string]>> = {
  job: ['Every old part is out', 'Cores wait here while they are still on the car.'],
  van: ['Nothing in the van', 'Move a core here once the old part is off.'],
  credit: ['No credit to wait for', 'Cores you hand over stay here until the money is back.'],
};
function NothingHere({ bin, first }: { bin: Bin; first: boolean }) {
  if (first) return <Empty icon="tag" line="No core on the board" hint="Log one at the counter." />;
  const [line, hint] = NOTHING[bin];
  return <Empty icon={BIN_ICONS[bin]} line={line} hint={hint} />;
}

const strip = { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 } as const;

function Moved({ core, onDone }: { core: Core; onDone: () => void }) {
  return (
    <View style={strip}>
      <Txt style={{ flex: 1, minWidth: 160 }}>{core.part} is in the van.</Txt>
      <PushButton
        label="Undo"
        icon="undo"
        spoken={`Undo, ${core.part} is still on the job`}
        onPress={() => {
          act((shop) => unpull(shop, core.id));
          onDone();
        }}
      />
    </View>
  );
}

/** Asked once, after the first core was logged. The phone's own question follows only a yes. */
function Question() {
  const [busy, setBusy] = useState(false);
  const answer = (said: 'yes' | 'no'): void => {
    setBusy(true);
    void answerNudges(said).finally(() => setBusy(false));
  };
  return (
    <View style={{ gap: 8 }}>
      <Txt kind="strong">Want a word before a window ends?</Txt>
      <View style={strip}>
        <PushButton
          label="Yes, nudge me"
          icon="bell"
          disabled={busy}
          onPress={() => answer('yes')}
        />
        <PushButton label="No" icon="close" disabled={busy} onPress={() => answer('no')} />
      </View>
    </View>
  );
}

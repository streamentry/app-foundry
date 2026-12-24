import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { handOver } from '../services/copies.ts';
import { damagedText, open, openEarlier, startFresh, useKept } from '../state/keep.ts';
import { DO, SHELF, STUCK } from '../strings.ts';
import { Band } from '../ui/Band.tsx';
import { confirm, tell } from '../ui/confirm.ts';
import { useInk } from '../ui/look.ts';
import { Aside } from '../ui/Page.tsx';
import { SoftButton } from '../ui/press.tsx';
import { SkeinsToCome } from '../ui/Skeins.tsx';
import { Words } from '../ui/Words.tsx';

export async function sendDamaged(): Promise<boolean> {
  const text = damagedText();
  const sent = text !== null && (await handOver('damaged', 'json', text));
  if (!sent) tell(STUCK.failed);
  return sent;
}

/** One way on: what it leads to, what it costs, and the button. */
function Way({
  icon,
  words: [what, but],
  act,
  onPress,
  done = false,
}: {
  icon: IconName;
  words: readonly [string, string];
  act?: string;
  onPress?: () => void;
  done?: boolean;
}) {
  const ink = useInk();
  return (
    <Band>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Icon name={done ? 'done' : icon} size={26} color={done ? ink.yes : ink.soft} />
        <View style={{ flex: 1, gap: 6, alignItems: 'flex-start' }}>
          <Words set="name">{what}</Words>
          <Words tone="soft">{but}</Words>
          {act && onPress ? (
            <SoftButton label={act} spoken={`${act}: ${what}`} icon={icon} onPress={onPress} />
          ) : null}
        </View>
      </View>
    </Band>
  );
}

/** The stash cannot be read. The page lays the ways on side by side, and nothing is written until one is taken. */
export function Stuck() {
  const ink = useInk();
  const { top, bottom } = useSafeAreaInsets();
  const { trouble, earlier } = useKept();
  const [sent, setSent] = useState(false);
  const why = trouble ?? 'storage';
  const goOn = (way: readonly [string, string], act: string, work: () => boolean) => (): void =>
    confirm([way[0], STUCK.aside], act, () => work() || tell(STUCK.failed), false);
  const back = earlier && STUCK.earlier(earlier.yarns, earlier.projects);
  return (
    <ScrollView
      style={{ backgroundColor: ink.felt }}
      contentContainerStyle={{ paddingTop: top + 24, paddingBottom: bottom + 24, gap: 14 }}
    >
      <Aside>
        <Words set="small" tone="soft">
          {SHELF.name}
        </Words>
        <SkeinsToCome />
        <Words set="answer" accessibilityRole="header" style={{ marginTop: 8 }}>
          {STUCK.matter[why]}
        </Words>
        <Words>{STUCK.untouched}</Words>
        <Words set="name" accessibilityRole="header" style={{ marginTop: 16 }}>
          {STUCK.ways}
        </Words>
      </Aside>
      {why === 'newer' ? <Way icon="info" words={STUCK.update} /> : null}
      {why === 'storage' ? (
        <Way icon="undo" words={STUCK.again} act={DO.openAgain} onPress={open} />
      ) : null}
      {why === 'damaged' ? (
        <Way
          icon="share"
          words={STUCK.send}
          act={DO.sendDamaged}
          done={sent}
          onPress={() => void sendDamaged().then((ok) => ok && setSent(true))}
        />
      ) : null}
      {back ? (
        <Way
          icon="history"
          words={back}
          act={DO.goEarlier}
          onPress={goOn(back, DO.goEarlier, openEarlier)}
        />
      ) : null}
      {why === 'damaged' ? (
        <Way
          icon="archive"
          words={STUCK.empty}
          act={DO.goEmpty}
          onPress={goOn(STUCK.empty, DO.goEmpty, startFresh)}
        />
      ) : null}
    </ScrollView>
  );
}

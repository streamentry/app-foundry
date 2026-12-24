import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { useKept } from '../src/keep/store.ts';
import { change, nodHand, tickHand } from '../src/phone/act.ts';
import { DayPick } from '../src/ui/fields.tsx';
import { FINGER, useLook } from '../src/ui/look.ts';
import { Chips, MainButton, PickChip, SideButton } from '../src/ui/press.tsx';
import { Group, Sheet } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { useToday } from '../src/ui/useToday.ts';
import { addDays, ago } from '../src/yard/day.ts';
import {
  finishSeason,
  leftOf,
  SEASON_WORDS,
  setSeasonDate,
  TASKS,
  tick,
} from '../src/yard/season.ts';
import { SEASON_KINDS, type SeasonKind } from '../src/yard/types.ts';

const ICONS: Readonly<Record<SeasonKind, IconName>> = {
  startup: 'sprinkler',
  midseason: 'sun',
  winterize: 'snowflake',
};
const SHORT: Readonly<Record<SeasonKind, string>> = {
  startup: 'Start-up',
  midseason: 'Mid-season',
  winterize: 'Winterize',
};
const isKind = (k: unknown): k is SeasonKind => SEASON_KINDS.some((kind) => kind === k);

export default function Season() {
  const look = useLook();
  const today = useToday();
  const { yard } = useKept();
  const asked = useLocalSearchParams<{ kind?: string }>().kind;
  const [kind, setKind] = useState<SeasonKind>(isKind(asked) ? asked : 'startup');
  useEffect(() => {
    if (isKind(asked)) setKind(asked);
  }, [asked]);
  const { date, ticked, finishedOn } = yard.season[kind];
  const left = leftOf(yard, kind);
  const finish = (): void => {
    if (!change((y) => finishSeason(y, kind, today))) return;
    nodHand();
  };
  const ask = (): void => {
    if (left === 0) return finish();
    Alert.alert('Finish the list?', `${left} not ticked. The list starts empty next time.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Finish', onPress: finish },
    ]);
  };
  return (
    <Sheet
      foot={<MainButton icon="done" label="Finish list" off={ticked.length === 0} onPress={ask} />}
    >
      <Chips name="List">
        {SEASON_KINDS.map((k) => (
          <PickChip
            key={k}
            label={SHORT[k]}
            icon={ICONS[k]}
            chosen={k === kind}
            onPress={() => setKind(k)}
          />
        ))}
      </Chips>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Icon name={ICONS[kind]} size={52} color={look.press} weight="light" />
        <View style={{ flex: 1 }}>
          <Type cut="title">{SEASON_WORDS[kind]}</Type>
          <Type cut="small" hue="soft">
            {finishedOn === null
              ? 'Never finished here'
              : `Last finished ${ago(finishedOn, today)}`}
          </Type>
        </View>
      </View>
      <Group name="Your date. The app does not know your weather." bare>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <DayPick
            key={kind}
            day={date}
            none="Pick a date"
            least={today}
            most={addDays(today, 730)}
            onPick={(day) => change((y) => setSeasonDate(y, kind, day))}
          />
          {date === null ? null : (
            <SideButton
              icon="close"
              label="No date"
              hue="ink"
              onPress={() => change((y) => setSeasonDate(y, kind, null))}
            />
          )}
        </View>
      </Group>
      <Group>
        {TASKS[kind].map(({ id, text }) => {
          const done = ticked.includes(id);
          return (
            <Pressable
              key={id}
              onPress={() => {
                if (change((y) => tick(y, kind, id))) tickHand();
              }}
              accessibilityRole="checkbox"
              accessibilityLabel={text}
              accessibilityState={{ checked: done }}
              style={({ pressed }) => ({
                minHeight: FINGER + 6,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                paddingHorizontal: 14,
                paddingVertical: 8,
                backgroundColor: pressed ? look.line : 'transparent',
              })}
            >
              <Icon name={done ? 'done' : 'todo'} size={26} color={done ? look.fine : look.rim} />
              <Type hue={done ? 'soft' : 'ink'} style={{ flex: 1 }}>
                {text}
              </Type>
            </Pressable>
          );
        })}
      </Group>
    </Sheet>
  );
}

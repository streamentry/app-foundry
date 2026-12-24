import { useCallback, useState } from 'react';
import { Alert, Linking, Switch, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { changePrefs } from '../keep/act.ts';
import { useBoard } from '../keep/store.ts';
import { HOUR_CHOICES, NUDGES, type NudgeKind } from '../logic/prefs.ts';
import { answerNudges, phoneAllows } from '../phone/bell.ts';
import { Part } from '../ui/Page.tsx';
import { PickRow } from '../ui/Press.tsx';
import { usePaint } from '../ui/style.ts';
import { Txt } from '../ui/Txt.tsx';

const KINDS: Readonly<Record<NudgeKind, readonly [icon: IconName, name: string, when: string]>> = {
  window: ['clock', 'Window ending', 'Within your warning time, and the day before it ends.'],
  van: ['truck', 'Riding along', 'Four days in the van. Quiet three weeks after your last visit.'],
  credit: ['receipt', 'Credit not seen', 'The waiting time after a hand-over is up.'],
};
const HOUR_NAMES: Readonly<Record<(typeof HOUR_CHOICES)[number], string>> = {
  8: '8:00',
  12: '12:00',
  16: '16:00',
  19: '19:00',
};

export function NudgeSettings() {
  const { prefs, prefsLost, recall } = useBoard();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useFocusEffect(
    useCallback(() => {
      let here = true;
      phoneAllows().then(
        (yes) => here && setAllowed(yes),
        () => here && setAllowed(false),
      );
      return () => {
        here = false;
      };
    }, []),
  );
  const live = allowed === true && !prefsLost && recall.answer === 'yes';

  const turnOn = async (kind: NudgeKind): Promise<void> => {
    const granted = await answerNudges('yes');
    setAllowed(granted);
    if (!granted) {
      Alert.alert('The phone blocks nudges', 'Allow notifications for Coreturn first.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Phone settings', onPress: () => void Linking.openSettings() },
      ]);
      return;
    }
    // Until now all of them were silent, so only the one that was switched on begins to speak.
    if (!live) changePrefs({ nudges: { window: false, van: false, credit: false, [kind]: true } });
    else changePrefs({ nudges: { ...prefs.nudges, [kind]: true } });
  };
  const flip = (kind: NudgeKind, on: boolean): void => {
    if (on) void turnOn(kind);
    else changePrefs({ nudges: { ...prefs.nudges, [kind]: false } });
  };
  return (
    <Part
      head="Nudges"
      hint="At most one a day, mostly days apart. The lock screen shows part, supplier and sum."
    >
      {NUDGES.map((kind) => (
        <Nudge
          key={kind}
          kind={kind}
          on={live && prefs.nudges[kind]}
          ready={allowed !== null}
          onFlip={flip}
        />
      ))}
      {live ? (
        <PickRow<number | null>
          label="Time of day for nudges"
          options={[
            { value: null, label: 'My usual time' },
            ...HOUR_CHOICES.map((hour) => ({ value: hour, label: HOUR_NAMES[hour] })),
          ]}
          chosen={prefs.hour}
          onPick={(hour) => changePrefs({ hour })}
        />
      ) : null}
    </Part>
  );
}

function Nudge({
  kind,
  on,
  ready,
  onFlip,
}: {
  kind: NudgeKind;
  on: boolean;
  /** False until the phone has said whether it allows notifications. */
  ready: boolean;
  onFlip: (kind: NudgeKind, on: boolean) => void;
}) {
  const paint = usePaint();
  const [icon, name, when] = KINDS[kind];
  return (
    <View style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Icon name={icon} size={22} color={paint.dim} />
      <View style={{ flex: 1 }}>
        <Txt kind="strong">{name}</Txt>
        <Txt kind="small" tone="dim">
          {when}
        </Txt>
      </View>
      <Switch
        accessibilityLabel={`${name}. ${when}`}
        value={on}
        disabled={!ready}
        onValueChange={(next) => onFlip(kind, next)}
        trackColor={{ false: paint.dim, true: paint.good }}
      />
    </View>
  );
}

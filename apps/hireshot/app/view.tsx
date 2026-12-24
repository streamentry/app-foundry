import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import {
  dropView,
  LENGTHS,
  setDamage,
  setReading,
  stageOf,
  type Hire,
  type Side,
  type View as HireView,
} from '../src/core/hire.ts';
import { nextOpen } from '../src/core/pairs.ts';
import { FUEL_LEVELS, takesReading } from '../src/core/views.ts';
import { ChipRow, LineButton, MainButton, PickChip } from '../src/pieces/Buttons.tsx';
import { Field } from '../src/pieces/Field.tsx';
import { Picture, SideMark } from '../src/pieces/Frames.tsx';
import { Gone } from '../src/pieces/Gone.tsx';
import { useLatch, useUnsaved } from '../src/pieces/leave.ts';
import { Column, Page } from '../src/pieces/Page.tsx';
import { find, work } from '../src/shelf/act.ts';
import { useShelf } from '../src/shelf/store.ts';

export default function ViewPage() {
  const params = useLocalSearchParams<{ id: string; view: string; side: string }>();
  const hire = useShelf().hires.find((h) => h.id === params.id);
  const view = hire?.views.find((v) => v.id === params.view);
  const side: Side = params.side === 'back' ? 'back' : 'out';
  const open = hire !== undefined && stageOf(hire) === (side === 'out' ? 'collecting' : 'away');
  // A view that was just removed stays on the page until the page has closed.
  const [begun] = useState(view);
  const shown = view ?? begun;
  return !open || shown === undefined ? <Gone /> : <Details hire={hire} view={shown} side={side} />;
}

/** What is written beside one picture: the reading, and at pick-up the damage that is there already. */
function Details({ hire, view, side }: { hire: Hire; view: HireView; side: Side }) {
  const before = side === 'out' ? view.outReading : view.backReading;
  const [reading, setReadingText] = useState(before);
  const [damage, setDamageText] = useState(view.damage);
  const release = useUnsaved(reading !== before || damage !== view.damage);
  const once = useLatch();
  const shot = view[side];
  const save = (): void => {
    const now = Date.now();
    const saved = once(() =>
      work(hire.id, (h) => {
        const read = setReading(h, side, view.id, reading, now);
        return read.ok && side === 'out' ? setDamage(read.hire, view.id, damage, now) : read;
      }),
    );
    if (!saved) return;
    release();
    // From a reading the lap goes on to the next open view.
    const fresh = find(hire.id);
    const next =
      fresh && takesReading(view.kind) && shot !== null ? nextOpen(fresh, side, view.id) : null;
    if (next === null) router.back();
    else
      router.dismissTo({
        pathname: '/walk',
        params: { id: hire.id, side, view: next, turn: `${Date.now()}` },
      });
  };
  const remove = (): void =>
    Alert.alert(
      'Remove this view?',
      shot === null ? 'You can add it again.' : 'Its picture is deleted too.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            if (!once(() => work(hire.id, (h) => dropView(h, view.id)))) return;
            release();
            router.back();
          },
        },
      ],
    );
  return (
    <Page foot={<MainButton label="Save" icon="save" onPress={save} />}>
      <Stack.Screen options={{ title: view.name }} />
      {shot === null ? null : (
        <View style={{ gap: 6 }}>
          <Picture shot={shot} height={280} />
          <Column>
            <SideMark side={side} />
          </Column>
        </View>
      )}
      {takesReading(view.kind) ? (
        <Column>
          {view.kind === 'fuel' ? (
            <ChipRow label="Fuel level">
              {FUEL_LEVELS.map((level) => (
                <PickChip
                  key={level}
                  label={level}
                  picked={reading === level}
                  onPress={() => setReadingText(reading === level ? '' : level)}
                />
              ))}
            </ChipRow>
          ) : null}
          <Field
            label={view.kind === 'fuel' ? 'Or write it down' : 'Reading'}
            icon={view.kind === 'fuel' ? 'fuel' : 'gauge'}
            placeholder={view.kind === 'fuel' ? '5/8' : '1204.5'}
            value={reading}
            maxLength={LENGTHS.reading}
            keyboardType={view.kind === 'meter' ? 'decimal-pad' : 'default'}
            onChange={setReadingText}
          />
        </Column>
      ) : null}
      {side === 'back' ? null : (
        <Column>
          <ChipRow>
            <PickChip
              label="Already damaged"
              icon="warning"
              role="checkbox"
              picked={damage !== null}
              onPress={() => setDamageText(damage === null ? '' : null)}
            />
          </ChipRow>
          {damage === null ? null : (
            <Field
              label="What is damaged"
              icon="note"
              placeholder="Dent above the left lamp"
              multiline
              value={damage}
              maxLength={LENGTHS.mark}
              onChange={setDamageText}
            />
          )}
          {hire.views.length > 1 ? (
            <LineButton label="Remove view" icon="delete" tone="alert" onPress={remove} />
          ) : null}
        </Column>
      )}
    </Page>
  );
}

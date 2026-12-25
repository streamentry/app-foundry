import { useState } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { freshId } from '../src/ids.ts';
import { useKept } from '../src/keep/store.ts';
import { change, nodHand } from '../src/phone/act.ts';
import { review } from '../src/phone/review.ts';
import { DayPick, Write } from '../src/ui/fields.tsx';
import { useLargeType, useLook } from '../src/ui/look.ts';
import { Chips, MainButton, PickChip, SwitchRow } from '../src/ui/press.tsx';
import { Group, NotHere, Sheet } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { useOnce } from '../src/ui/useOnce.ts';
import { useToday } from '../src/ui/useToday.ts';
import { useUnsaved } from '../src/ui/useUnsaved.ts';
import { LIMITS, logRepair, troubleOf } from '../src/yard/change.ts';
import { readCost } from '../src/yard/cost.ts';
import { aboutLine, TROUBLE_WORDS } from '../src/yard/say.ts';
import type { About, TroubleKind } from '../src/yard/types.ts';

const kindOf = (text: string | undefined): About['kind'] =>
  text === 'part' || text === 'station' ? text : 'head';

/** Words people use for it. Tapping one is enough. */
const USUAL: Readonly<Record<About['kind'], readonly string[]>> = {
  head: ['Nozzle cleaned', 'Nozzle replaced', 'Head replaced', 'Riser replaced', 'Set upright'],
  part: ['Solenoid replaced', 'Diaphragm replaced', 'Valve replaced', 'Lid replaced'],
  station: ['Pipe patched', 'Wire spliced', 'Valve replaced'],
};

export default function FixPage() {
  const { kind, id = '' } = useLocalSearchParams<{ kind?: string; id?: string }>();
  const { yard } = useKept();
  const about: About = { kind: kindOf(kind), id };
  const all = { head: yard.heads, part: yard.parts, station: yard.stations }[about.kind];
  return all.some((one) => one.id === id) ? <FixForm about={about} /> : <NotHere />;
}

function FixForm({ about }: { about: About }) {
  const look = useLook();
  const large = useLargeType();
  const today = useToday();
  const track = useTrack();
  const { yard } = useKept();
  // As it was when the page was opened: saving ends the problem before the page is gone.
  const [open] = useState<TroubleKind | null>(() => troubleOf(yard, about)?.what ?? null);
  const [closes, setCloses] = useState(open !== null);
  const [did, setDid] = useState('');
  const [part, setPart] = useState('');
  const [cost, setCost] = useState('');
  const [on, setOn] = useState(today);
  const [id] = useState(freshId);
  const letGo = useUnsaved(did !== '' || part !== '' || cost !== '');
  const read = readCost(cost);

  const once = useOnce();
  const save = (): boolean => {
    if (!read.ok) return false;
    const entry = { id, on, about, did, part, cost: read.cost };
    if (!change((y) => logRepair(y, entry, closes))) return false;
    nodHand();
    if (closes) review.completed();
    track('feature_used', { feature: 'repair_logged' });
    letGo();
    router.back();
    return true;
  };
  return (
    <Sheet
      foot={
        <MainButton
          icon="save"
          label="Save repair"
          off={did.trim() === '' || !read.ok}
          onPress={() => once(save)}
        />
      }
    >
      <Stack.Screen options={{ title: open === null ? 'Log repair' : 'Mark fixed' }} />
      <View style={{ alignItems: 'center', gap: 8, paddingTop: 8 }}>
        <Icon name="wrench" size={48} color={look.press} weight="light" />
        <Type cut="strong" style={{ textAlign: 'center' }}>
          {aboutLine(yard, about)}
        </Type>
      </View>
      {open === null ? null : (
        <Group>
          <SwitchRow
            icon="done"
            title="This fixes it"
            under={`It was ${TROUBLE_WORDS[open]}`}
            on={closes}
            onChange={setCloses}
          />
        </Group>
      )}
      <Group name="What was done" bare>
        <Chips name="Usual repairs">
          {USUAL[about.kind].map((words) => (
            <PickChip
              key={words}
              label={words}
              chosen={did === words}
              onPress={() => setDid(words)}
            />
          ))}
        </Chips>
        <Write name="Or in your words" value={did} onChangeText={setDid} maxLength={LIMITS.line} />
      </Group>
      <Group name="When" bare>
        <DayPick day={on} none="Today" most={today} onPick={setOn} />
      </Group>
      <View style={{ flexDirection: large ? 'column' : 'row', gap: 12 }}>
        <Write
          beside={!large}
          name="Part, optional"
          value={part}
          onChangeText={setPart}
          maxLength={LIMITS.name}
          placeholder="4 in pop-up"
        />
        <Write
          beside={!large}
          name="Cost, optional"
          value={cost}
          onChangeText={setCost}
          keyboardType="decimal-pad"
          maxLength={9}
          wrong={read.ok ? null : 'Like 24.50'}
        />
      </View>
    </Sheet>
  );
}

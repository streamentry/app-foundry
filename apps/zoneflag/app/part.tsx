import { useState } from 'react';
import { Image, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { freshId } from '../src/ids.ts';
import { useKept } from '../src/keep/store.ts';
import { change, nodHand } from '../src/phone/act.ts';
import { addressOf, CARD_EDGE, dropPictures, isThere } from '../src/phone/pictures.ts';
import { Reading, Write } from '../src/ui/fields.tsx';
import { PART_ICONS, PartPlate } from '../src/ui/Flag.tsx';
import { getPicture } from '../src/ui/getPicture.ts';
import { Chips, MainButton, PickChip, SideButton } from '../src/ui/press.tsx';
import { Group, NotHere, Sheet } from '../src/ui/Sheet.tsx';
import { TwoTapes } from '../src/ui/TwoTapes.tsx';
import { Type } from '../src/ui/Type.tsx';
import { useOnce } from '../src/ui/useOnce.ts';
import { useToday } from '../src/ui/useToday.ts';
import { useUnsaved } from '../src/ui/useUnsaved.ts';
import { LIMITS, savePart } from '../src/yard/change.ts';
import { crossing } from '../src/yard/crossing.ts';
import { capital, PART_WORDS, stationTitle } from '../src/yard/say.ts';
import { GRID } from '../src/yard/spot.ts';
import { NO_FIELDS, readTape, tapeFields, type Length, type Read } from '../src/yard/tape.ts';
import { PART_KINDS, type Part, type Picture } from '../src/yard/types.ts';

export default function PartPage() {
  const { id, view } = useLocalSearchParams<{ id?: string; view?: string }>();
  const { yard } = useKept();
  const part = yard.parts.find((p) => p.id === id);
  if (id !== undefined && part === undefined) return <NotHere />;
  return <PartForm key={id ?? 'new'} part={part ?? null} view={view ?? null} />;
}

/** The words for one length, and what they mean. */
function useLength(stored: Length | null) {
  const { system } = useKept().settings;
  const [fields, setFields] = useState(stored === null ? NO_FIELDS : tapeFields(stored, system));
  const read = readTape(fields, system, stored);
  return { system, fields, read, onChange: setFields };
}
const lengthOf = (read: Read): Length | null => (read.ok ? read.length : null);
const isBlank = (read: Read): boolean => !read.ok && read.why === 'empty';

const TIPS = ['Garage corner', 'Front step', 'Driveway edge', 'Gas meter'];

function PartForm({ part, view }: { part: Part | null; view: string | null }) {
  const today = useToday();
  const track = useTrack();
  const { yard } = useKept();
  const [kind, setKind] = useState(part?.part ?? 'valvebox');
  const [name, setName] = useState(part?.name ?? '');
  const [serves, setServes] = useState<readonly string[]>(part?.serves ?? []);
  const [fromA, setFromA] = useState(part?.first?.from ?? '');
  const [fromB, setFromB] = useState(part?.second?.from ?? '');
  const a = useLength(part?.first?.length ?? null);
  const b = useLength(part?.second?.length ?? null);
  const between = useLength(part?.between ?? null);
  const depth = useLength(part?.depth ?? null);
  const [note, setNote] = useState(part?.note ?? '');
  const [photo, setPhoto] = useState<Picture | null>(part?.photo ?? null);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const letGo = useUnsaved(touched);
  /** Every change of the form goes through here, so that leaving knows about it. */
  const edit =
    <T,>(set: (value: T) => void) =>
    (value: T): void => {
      setTouched(true);
      set(value);
    };

  const half = (from: string, read: Read): string | null => {
    if (from.trim() !== '' && isBlank(read)) return 'The length to this point is missing.';
    return from.trim() === '' && !isBlank(read) ? 'Name the point you measured from.' : null;
  };
  const halves = [half(fromA, a.read), half(fromB, b.read)];
  const lengths = [a.read, b.read, between.read, depth.read];
  const readable = lengths.every((r) => r.ok || isBlank(r)) && halves.every((h) => h === null);
  const tapeA = a.read.ok ? { from: fromA, length: a.read.length } : null;
  const tapeB = b.read.ok ? { from: fromB, length: b.read.length } : null;
  const base = lengthOf(between.read);
  const meets =
    tapeA === null || tapeB === null || crossing(tapeA.length, tapeB.length, base).meets;

  const [newId] = useState(freshId);
  const made: Part = {
    id: part?.id ?? newId,
    part: kind,
    name,
    serves,
    // In the middle of the picture, from where it is carried to its place.
    at: part?.at ?? (part === null && view !== null ? { view, u: GRID / 2, v: GRID / 2 } : null),
    first: tapeA,
    second: tapeB,
    between: base,
    depth: lengthOf(depth.read),
    note,
    photo,
    trouble: part?.trouble ?? null,
    addedOn: part?.addedOn ?? today,
  };
  const fetch = async (from: 'camera' | 'library'): Promise<void> => {
    setBusy(true);
    const got = await getPicture(from, CARD_EDGE);
    setBusy(false);
    if (got === null) return;
    if (photo !== null && photo.file !== part?.photo?.file) dropPictures([photo.file]);
    setTouched(true);
    setPhoto(got);
  };
  const once = useOnce();
  const save = (): boolean => {
    if (!change((y) => savePart(y, made))) return false;
    nodHand();
    track('feature_used', { feature: 'card_saved' });
    letGo();
    router.back();
    return true;
  };
  return (
    <Sheet
      foot={
        <MainButton
          icon="save"
          label="Save card"
          off={busy || !readable || !meets}
          onPress={() => once(save)}
        />
      }
    >
      <Stack.Screen options={{ title: part === null ? 'New buried part' : 'Edit card' }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <PartPlate part={kind} size={54} />
        <Write
          beside
          name="Name, if it needs one"
          value={name}
          onChangeText={edit(setName)}
          maxLength={LIMITS.name}
          placeholder="Box by the maple"
        />
      </View>
      <Chips name="What it is">
        {PART_KINDS.map((k) => (
          <PickChip
            key={k}
            label={capital(PART_WORDS[k])}
            icon={PART_ICONS[k]}
            chosen={k === kind}
            onPress={() => edit(setKind)(k)}
          />
        ))}
      </Chips>
      {yard.stations.length === 0 ? null : (
        <Group name="Stations it serves" bare>
          <Chips name="Stations it serves">
            {yard.stations.map((s) => (
              <PickChip
                key={s.id}
                many
                label={String(s.no)}
                say={stationTitle(yard, s.id)}
                chosen={serves.includes(s.id)}
                onPress={() =>
                  edit(setServes)(
                    serves.includes(s.id) ? serves.filter((x) => x !== s.id) : [...serves, s.id],
                  )
                }
              />
            ))}
          </Chips>
        </Group>
      )}
      {tapeA !== null && tapeB !== null ? (
        <Group>
          <TwoTapes part={made} first={tapeA} second={tapeB} system={a.system} />
        </Group>
      ) : (
        <Type cut="small" hue="soft">
          Measure from two points that will not move, such as {TIPS.slice(0, 2).join(' and ')}.
        </Type>
      )}
      <Group name="First tape" bare>
        <Write
          name="From"
          value={fromA}
          onChangeText={edit(setFromA)}
          maxLength={LIMITS.name}
          placeholder={TIPS[0]}
          wrong={halves[0]}
        />
        <Reading name="Length" {...a} onChange={edit(a.onChange)} />
      </Group>
      <Group name="Second tape" bare>
        <Write
          name="From"
          value={fromB}
          onChangeText={edit(setFromB)}
          maxLength={LIMITS.name}
          placeholder={TIPS[2]}
          wrong={halves[1]}
        />
        <Reading name="Length" {...b} onChange={edit(b.onChange)} />
      </Group>
      <Group name="If you like" bare>
        <Reading name="Between the two points" {...between} onChange={edit(between.onChange)} />
        <Reading name="Depth" {...depth} onChange={edit(depth.onChange)} />
        <Write
          name="Note"
          lines={3}
          value={note}
          onChangeText={edit(setNote)}
          maxLength={LIMITS.note}
          placeholder="Which side of the line, what grows on it"
        />
      </Group>
      <Group name="Photo" bare>
        {photo !== null && isThere(photo) ? (
          <Image
            accessibilityLabel="Photo on this card"
            source={{ uri: addressOf(photo) }}
            resizeMode="cover"
            style={{ width: 132, height: 132, borderRadius: 12 }}
          />
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <SideButton
            icon="camera"
            label="Take photo"
            off={busy}
            onPress={() => void fetch('camera')}
          />
          <SideButton
            icon="library"
            label="Choose photo"
            off={busy}
            onPress={() => void fetch('library')}
          />
          {photo === null ? null : (
            <SideButton
              icon="delete"
              label="Remove photo"
              hue="alarm"
              onPress={() => edit(setPhoto)(null)}
            />
          )}
        </View>
      </Group>
    </Sheet>
  );
}

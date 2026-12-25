import { Alert, Image, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { useKept } from '../src/keep/store.ts';
import { change } from '../src/phone/act.ts';
import { addressOf, isThere } from '../src/phone/pictures.ts';
import { Cloth, PartPlate } from '../src/ui/Flag.tsx';
import { useLook } from '../src/ui/look.ts';
import { Chips, IconButton, MainButton, PickChip, Row, SideButton } from '../src/ui/press.tsx';
import { newestFirst, RepairRow } from '../src/ui/RepairRow.tsx';
import { Group, NotHere, Sheet } from '../src/ui/Sheet.tsx';
import { showYard } from '../src/ui/showYard.ts';
import { TwoTapes } from '../src/ui/TwoTapes.tsx';
import { Type } from '../src/ui/Type.tsx';
import { useToday } from '../src/ui/useToday.ts';
import { servesWords, whereWords } from '../src/yard/chart.ts';
import { editHead, mark, moveFlag, removeHead, removePart, unmark } from '../src/yard/change.ts';
import { ago } from '../src/yard/day.ts';
import {
  capital,
  HEAD_WORDS,
  many,
  PART_WORDS,
  partTitle,
  stationTitle,
  TROUBLE_WORDS,
  viewName,
} from '../src/yard/say.ts';
import { GRID } from '../src/yard/spot.ts';
import {
  HEAD_KINDS,
  HEAD_TROUBLES,
  PART_TROUBLES,
  type Head,
  type Part,
  type Place,
  type Trouble,
  type TroubleKind,
} from '../src/yard/types.ts';

export default function FlagPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { yard } = useKept();
  const head = yard.heads.find((h) => h.id === id);
  const part = yard.parts.find((p) => p.id === id);
  if (head !== undefined) return <HeadPage head={head} />;
  return part === undefined ? <NotHere /> : <CardPage part={part} />;
}

/** One problem at a time. A second tap on the same word takes it off. */
function Problem({
  id,
  trouble,
  kinds,
}: {
  id: string;
  trouble: Trouble | null;
  kinds: readonly TroubleKind[];
}) {
  const today = useToday();
  return (
    <Group
      name={trouble === null ? 'Problem' : `Problem, marked ${ago(trouble.since, today)}`}
      bare
    >
      <Chips name="Problem">
        {kinds.map((what) => (
          <PickChip
            key={what}
            label={capital(TROUBLE_WORDS[what])}
            icon="warning"
            chosen={trouble?.what === what}
            onPress={() =>
              change((y) =>
                trouble?.what === what
                  ? unmark(y, id)
                  : mark(y, id, {
                      what,
                      since: trouble?.since ?? today,
                      note: trouble?.note ?? '',
                    }),
              )
            }
          />
        ))}
      </Chips>
    </Group>
  );
}

/** What was done here, newest first, and the way to write more. */
function History({ kind, id }: { kind: 'head' | 'part'; id: string }) {
  const { yard } = useKept();
  const own = newestFirst(yard.repairs.filter((r) => r.about.kind === kind && r.about.id === id));
  if (own.length === 0) return null;
  return (
    <Group name="Repairs">
      {own.map((r) => (
        <RepairRow key={r.id} repair={r} about={false} />
      ))}
    </Group>
  );
}

const STEP = GRID / 100;
const ARROWS: readonly { icon: IconName; label: string; du: number; dv: number }[] = [
  { icon: 'moveLeft', label: 'Move left', du: -STEP, dv: 0 },
  { icon: 'moveUp', label: 'Move up', du: 0, dv: -STEP },
  { icon: 'moveDown', label: 'Move down', du: 0, dv: STEP },
  { icon: 'moveRight', label: 'Move right', du: STEP, dv: 0 },
];
const inside = (n: number): number => Math.min(GRID, Math.max(0, n));

/** For everybody who cannot hold and drag. */
function Nudger({ id, at }: { id: string; at: Place }) {
  const { yard } = useKept();
  return (
    <Group name={`Place in ${viewName(yard, at.view)}: hold and drag on the picture, or step`} bare>
      <View style={{ flexDirection: 'row', gap: 6, direction: 'ltr' }}>
        {ARROWS.map(({ icon, label, du, dv }) => (
          <IconButton
            key={icon}
            icon={icon}
            label={label}
            onPress={() =>
              change((y) =>
                moveFlag(y, id, { view: at.view, u: inside(at.u + du), v: inside(at.v + dv) }),
              )
            }
          />
        ))}
      </View>
    </Group>
  );
}

const showOn = (view: string): void => showYard({ view });

function HeadPage({ head }: { head: Head }) {
  const look = useLook();
  const { yard } = useKept();
  const { id, trouble } = head;
  const no = yard.stations.find((s) => s.id === head.station)?.no ?? 0;
  const count = yard.repairs.filter((r) => r.about.id === id).length;
  const remove = (): void =>
    Alert.alert(
      'Delete this flag?',
      count === 0
        ? 'It has no repairs.'
        : `Its ${many(count, 'repair')} will stay with station ${no}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (change((y) => removeHead(y, id))) router.back();
          },
        },
      ],
    );
  const fix = (): void => router.push({ pathname: '/fix', params: { kind: 'head', id } });
  return (
    <Sheet
      foot={
        <MainButton
          icon="wrench"
          label={trouble === null ? 'Log repair' : 'Mark fixed'}
          onPress={fix}
        />
      }
    >
      <Stack.Screen
        options={{ title: head.head === null ? 'Head' : capital(HEAD_WORDS[head.head]) }}
      />
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Cloth no={no} size={92} />
        <Type cut="name" style={{ textAlign: 'center' }}>
          {stationTitle(yard, head.station)}
        </Type>
        {trouble === null ? null : (
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Icon name="warning" size={18} color={look.alarm} weight="semibold" />
            <Type cut="strong" hue="alarm">
              {capital(TROUBLE_WORDS[trouble.what])}
            </Type>
          </View>
        )}
      </View>
      <Problem id={id} trouble={trouble} kinds={HEAD_TROUBLES} />
      <Group name="Kind of head" bare>
        <Chips name="Kind of head">
          {HEAD_KINDS.map((kind) => (
            <PickChip
              key={kind}
              label={capital(HEAD_WORDS[kind])}
              chosen={head.head === kind}
              onPress={() =>
                change((y) => editHead(y, id, { head: head.head === kind ? null : kind }))
              }
            />
          ))}
        </Chips>
      </Group>
      <Group name="Station" bare>
        <Chips name="Station">
          {yard.stations.map((s) => (
            <PickChip
              key={s.id}
              label={String(s.no)}
              say={stationTitle(yard, s.id)}
              chosen={s.id === head.station}
              onPress={() => change((y) => editHead(y, id, { station: s.id }))}
            />
          ))}
        </Chips>
      </Group>
      <History kind="head" id={id} />
      <Nudger id={id} at={head.at} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <SideButton icon="location" label="Show on picture" onPress={() => showOn(head.at.view)} />
        <SideButton icon="delete" label="Delete flag" hue="alarm" onPress={remove} />
      </View>
    </Sheet>
  );
}

function CardPage({ part }: { part: Part }) {
  const look = useLook();
  const { yard, settings } = useKept();
  const { id, trouble, first, second, photo, at } = part;
  const count = yard.repairs.filter((r) => r.about.id === id).length;
  const remove = (): void =>
    Alert.alert(
      `Delete ${partTitle(part)}?`,
      `Its measurements${photo === null ? '' : ', its photo'} and ${many(count, 'repair')} go with it. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (change((y) => removePart(y, id))) router.back();
          },
        },
      ],
    );
  const edit = (): void => router.push({ pathname: '/part', params: { id } });
  return (
    <Sheet
      foot={
        trouble === null ? (
          <MainButton icon="edit" label="Edit card" onPress={edit} />
        ) : (
          <MainButton
            icon="wrench"
            label="Mark fixed"
            onPress={() => router.push({ pathname: '/fix', params: { kind: 'part', id } })}
          />
        )
      }
    >
      <Stack.Screen options={{ title: capital(PART_WORDS[part.part]) }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <PartPlate part={part.part} size={54} />
        <View style={{ flex: 1 }}>
          <Type cut="name">{partTitle(part)}</Type>
          <Type cut="small" hue="soft">
            {[servesWords(yard, part), at === null ? 'not on a picture' : viewName(yard, at.view)]
              .filter((w) => w !== '')
              .join(', ')}
          </Type>
        </View>
      </View>
      <Group>
        {first !== null && second !== null ? (
          <TwoTapes part={part} first={first} second={second} system={settings.system} />
        ) : (
          <View style={{ alignItems: 'center', padding: 24, gap: 8 }}>
            <Icon name="ruler" size={44} color={look.press} weight="light" />
            <Type cut="strong" style={{ textAlign: 'center' }}>
              {first === null && second === null ? 'Not measured yet' : 'One tape is missing'}
            </Type>
            <Type cut="small" hue="soft" style={{ textAlign: 'center' }}>
              Two distances from fixed points lead back to it.
            </Type>
          </View>
        )}
      </Group>
      <Type selectable>{whereWords(yard, { ...part, note: '' }, settings.system)}</Type>
      {part.note === '' ? null : <Type selectable>{part.note}</Type>}
      {photo === null ? null : isThere(photo) ? (
        <Image
          accessibilityLabel={`Photo of ${partTitle(part)}`}
          source={{ uri: addressOf(photo) }}
          resizeMode="cover"
          style={{ width: '100%', aspectRatio: Math.max(0.8, photo.w / photo.h), borderRadius: 14 }}
        />
      ) : (
        <Type cut="small" hue="soft">
          The photo is not on this phone any more.
        </Type>
      )}
      <Problem id={id} trouble={trouble} kinds={PART_TROUBLES} />
      <Group>
        <Row
          lead={<Icon name="wrench" size={22} color={look.press} />}
          title="Log repair"
          under={many(count, 'repair')}
          onPress={() => router.push({ pathname: '/fix', params: { kind: 'part', id } })}
        />
      </Group>
      <History kind="part" id={id} />
      {at === null ? null : <Nudger id={id} at={at} />}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {trouble === null ? null : <SideButton icon="edit" label="Edit card" onPress={edit} />}
        {at === null ? null : (
          <SideButton icon="location" label="Show on picture" onPress={() => showOn(at.view)} />
        )}
        <SideButton icon="delete" label="Delete part" hue="alarm" onPress={remove} />
      </View>
    </Sheet>
  );
}

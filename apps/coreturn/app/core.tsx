import { Alert, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { act } from '../src/keep/act.ts';
import { useBoard } from '../src/keep/store.ts';
import { sayDay, type Day } from '../src/logic/day.ts';
import { sayMoney } from '../src/logic/money.ts';
import { dropCore, backAsks, stepBack, stepOf, vanDay, type Core } from '../src/logic/shop.ts';
import { LOST_WORDS, STEP_WORDS } from '../src/logic/words.ts';
import { CoreTag } from '../src/ui/CoreTag.tsx';
import { Page, Part } from '../src/ui/Page.tsx';
import { IconButton, PushButton } from '../src/ui/Press.tsx';
import { usePaint, useTallText, useToday } from '../src/ui/style.ts';
import { Txt } from '../src/ui/Txt.tsx';
import { Gone } from '../src/views/Gone.tsx';
import { NextStep } from '../src/views/NextStep.tsx';

export default function CorePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { shop, prefs } = useBoard();
  const today = useToday();
  const core = shop.cores.find((c) => c.id === id);
  if (core === undefined) return <Gone />;
  const step = stepOf(core);
  const closed = core.end !== null;

  const goBack = (): void => {
    act((now) => stepBack(now, core.id, step));
  };
  const askBack = (): void =>
    backAsks(core)
      ? Alert.alert(
          'Take the last step back?',
          'Its day, and any sum, reason or reference entered with it, are deleted.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Step back', style: 'destructive', onPress: goBack },
          ],
        )
      : goBack();
  const remove = (): void =>
    Alert.alert(
      `Delete ${core.part}?`,
      'The tag and its days are gone for good. To keep a record, close it as lost instead.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (act((now) => dropCore(now, core.id))) router.back();
          },
        },
      ],
    );
  return (
    <Page foot={closed ? undefined : <NextStep core={core} main />}>
      <Stack.Screen
        options={{
          title: STEP_WORDS[step],
          headerRight: () => (
            <IconButton
              icon="edit"
              label="Edit what is on the tag"
              tone="onslab"
              onPress={() => router.navigate({ pathname: '/log', params: { id: core.id } })}
            />
          ),
        }}
      />
      <CoreTag
        core={core}
        supplier={shop.suppliers.find((s) => s.id === core.supplierId)?.name ?? ''}
        today={today}
        prefs={prefs}
        large
      />
      <Part head="Trail">
        <Trail core={core} today={today} money={(minor) => sayMoney(minor, prefs.coin)} />
      </Part>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {step === 'job' ? null : (
          <PushButton
            label="Step back"
            icon="undo"
            spoken="Take the last step back"
            onPress={askBack}
          />
        )}
        {closed ? null : (
          <PushButton
            label="Lost"
            icon="void"
            spoken="Close this core as lost"
            onPress={() => router.navigate({ pathname: '/lost', params: { id: core.id } })}
          />
        )}
        <PushButton label="Delete" icon="delete" look="late" onPress={remove} />
      </View>
    </Page>
  );
}

function Trail({
  core,
  today,
  money,
}: {
  core: Core;
  today: Day;
  money: (minor: number) => string;
}) {
  const { bought, returnBy, returned, reference, end } = core;
  const pulled = vanDay(core);
  return (
    <View>
      <Mark icon="cart" what="Bought" day={bought} today={today} />
      {returnBy === null ? null : (
        <Mark icon="calendar" what="Last day to return" day={returnBy} today={today} />
      )}
      {pulled === null ? null : <Mark icon="truck" what="In the van" day={pulled} today={today} />}
      {returned === null ? null : (
        <Mark
          icon="storefront"
          what="Handed over"
          day={returned}
          today={today}
          more={reference === '' ? undefined : `Reference ${reference}`}
        />
      )}
      {end?.kind === 'credited' ? (
        <Mark
          icon="done"
          what={`Credited ${money(end.amount)}`}
          day={end.day}
          today={today}
          more={end.amount < core.charge ? `${money(core.charge - end.amount)} short` : undefined}
        />
      ) : null}
      {end?.kind === 'lost' ? (
        <Mark
          icon="void"
          what={`Lost: ${LOST_WORDS[end.why]}`}
          day={end.day}
          today={today}
          more={end.note === '' ? undefined : end.note}
        />
      ) : null}
    </View>
  );
}

function Mark({
  icon,
  what,
  day,
  today,
  more,
}: {
  icon: IconName;
  what: string;
  day: Day;
  today: Day;
  more?: string;
}) {
  const paint = usePaint();
  const tall = useTallText();
  return (
    <View
      accessible
      style={{
        flexDirection: tall ? 'column' : 'row',
        alignItems: tall ? 'flex-start' : 'center',
        gap: 12,
        minHeight: 48,
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: paint.line,
      }}
    >
      <Icon name={icon} size={20} color={paint.dim} />
      <View style={{ flex: tall ? undefined : 1 }}>
        <Txt>{what}</Txt>
        {more === undefined ? null : (
          <Txt kind="small" tone="dim">
            {more}
          </Txt>
        )}
      </View>
      <Txt kind="strong">{sayDay(day, today)}</Txt>
    </View>
  );
}

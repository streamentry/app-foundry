import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { clock, clockAt } from '../domain/clock.ts';
import { blockHeight, isCapped } from '../domain/drag.ts';
import type { Severity } from '../domain/checks.ts';
import type { Row } from '../domain/timeline.ts';
import { isAct, type House } from '../domain/types.ts';
import { NEED_NAMES, itemName, listNames, pieceLine, setupName } from '../domain/words.ts';
import { DO, PROGRAMME, changeWords, shortLength, spokenLength } from '../strings.ts';
import { Flag } from '../ui/controls.tsx';
import { Hatch } from '../ui/Hatch.tsx';
import { useGel, useInk, useLarge, useMargin } from '../ui/look.ts';
import { BREAK_ICON, SEVERITY_SHADE } from '../ui/marks.ts';
import { Say } from '../ui/Say.tsx';

const RULE = 2;

/** The minutes before an act: hatched when something is moved, a bare line when somebody only walks on. */
function Band({ row, house, large }: { row: Row; house: House; large: boolean }) {
  const ink = useInk();
  const margin = useMargin();
  const { change } = row;
  if (change.seconds === 0) return null;
  const words = changeWords(change, house);
  const moves = change.from !== null && change.to !== null && change.from !== change.to;
  return (
    <View
      accessible
      accessibilityLabel={`Stage change, ${spokenLength(change.seconds)}, ${words}`}
      style={{ flexDirection: 'row', alignItems: 'stretch' }}
    >
      <View style={{ width: large ? 0 : margin }} />
      <View
        style={{
          flex: 1,
          minHeight: moves ? 30 : 22,
          borderStartWidth: RULE,
          borderColor: ink.pencil,
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        {moves ? <Hatch /> : null}
        <View
          style={{
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'baseline',
            gap: 8,
            paddingHorizontal: 10,
            paddingVertical: 2,
            backgroundColor: ink.page,
          }}
        >
          <Say as="band" shade="pencil">
            {shortLength(change.seconds)}
          </Say>
          {moves || change.why === 'own' ? (
            <Say as="small" shade="pencil" style={{ flexShrink: 1 }}>
              {words}
            </Say>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export type BlockProps = {
  readonly row: Row;
  readonly index: number;
  readonly count: number;
  readonly start: number;
  readonly h24: boolean;
  readonly house: House;
  readonly severity: Severity | null;
  readonly lit: boolean;
  readonly locked: boolean;
  readonly grip: ReactNode;
  readonly onOpen: (id: string) => void;
  readonly onMove: (id: string, by: 1 | -1) => void;
};

/** One place in the programme: its stage change, its time in the margin and its block, as tall as it is long. */
export function Block(props: BlockProps) {
  const { row, index, count, start, h24, house, severity, lit, locked, grip, onOpen, onMove } =
    props;
  const ink = useInk();
  const gel = useGel(house);
  const large = useLarge();
  const margin = useMargin();
  const { item, seconds, guessed } = row;
  const act = isAct(item);
  const time = clock(clockAt(start, row.at, 'start'), h24);
  const music = act ? pieceLine(item.piece, item.composer) : '';
  const spoken = [
    `${index + 1} of ${count}`,
    time,
    itemName(item),
    music,
    act && item.accompanist ? `with ${item.accompanist}` : '',
    guessed ? 'not timed, counted at a guess' : spokenLength(seconds),
    act ? setupName(house, item.setupId) : '',
    act ? listNames(item.needs.map((n) => NEED_NAMES[n])) : '',
    act && item.pinned ? PROGRAMME.pinned : '',
  ].filter((s) => s !== '');
  const moves = locked
    ? []
    : [
        ...(index > 0 ? [{ name: 'moveUp', label: DO.moveUp }] : []),
        ...(index < count - 1 ? [{ name: 'moveDown', label: DO.moveDown }] : []),
      ];
  const clockText = (
    <Say as="time" shade="pencil" style={{ writingDirection: 'ltr' }}>
      {time}
    </Say>
  );
  return (
    <View>
      <Band row={row} house={house} large={large} />
      {large ? <View style={{ paddingVertical: 4 }}>{clockText}</View> : null}
      <View style={{ flexDirection: 'row' }}>
        {large ? null : <View style={{ width: margin, paddingTop: 10 }}>{clockText}</View>}
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            minHeight: blockHeight(seconds),
            borderTopEndRadius: 12,
            borderBottomEndRadius: 12,
            borderWidth: act ? (lit ? 2 : 1) : 1,
            borderStyle: act ? 'solid' : 'dashed',
            borderColor: lit ? ink.cue : act ? ink.line : ink.pencil,
            // iOS draws no dashed border at all when one side has another color, so a break gets its rule below.
            ...(act ? { borderStartWidth: 8, borderStartColor: gel(item.setupId) } : null),
            backgroundColor: act ? ink.sheet : ink.page,
          }}
        >
          {act ? null : (
            <View
              style={{
                position: 'absolute',
                top: -1,
                bottom: -1,
                start: -1,
                width: RULE,
                backgroundColor: ink.pencil,
              }}
            />
          )}
          <Pressable
            // While the order is locked, a block is only something to read.
            accessibilityRole={locked ? 'text' : 'button'}
            disabled={locked}
            accessibilityLabel={spoken.join(', ')}
            accessibilityActions={moves}
            onAccessibilityAction={({ nativeEvent: { actionName } }) =>
              onMove(item.id, actionName === 'moveUp' ? -1 : 1)
            }
            onPress={() => onOpen(item.id)}
            style={({ pressed }) => ({
              flex: 1,
              gap: 2,
              paddingHorizontal: 12,
              paddingVertical: 9,
              backgroundColor: pressed ? ink.line : 'transparent',
            })}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {act ? null : <Icon name={BREAK_ICON[item.kind]} size={18} color={ink.pencil} />}
              <Say as="people" style={{ flexShrink: 1 }}>
                {itemName(item)}
              </Say>
              {act && item.pinned ? <Icon name="pin" size={14} color={ink.pencil} /> : null}
            </View>
            {music ? <Say as="piece">{music}</Say> : null}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: 10,
              }}
            >
              {guessed ? (
                <Flag
                  icon="clock"
                  shade="wait"
                  words={`${shortLength(seconds)} ${PROGRAMME.guess}`}
                />
              ) : (
                <Say as="band">{shortLength(seconds)}</Say>
              )}
              {act ? (
                <Say as="small" shade="pencil">
                  {setupName(house, item.setupId)}
                </Say>
              ) : null}
              {severity && !guessed ? (
                <Icon name="warning" size={16} color={ink[SEVERITY_SHADE[severity]]} />
              ) : null}
            </View>
            {isCapped(seconds) ? (
              <View style={{ marginTop: 'auto' }}>
                <Icon name="more" size={18} color={ink.pencil} />
              </View>
            ) : null}
          </Pressable>
          {grip}
        </View>
      </View>
    </View>
  );
}

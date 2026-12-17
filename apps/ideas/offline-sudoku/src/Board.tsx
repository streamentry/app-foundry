import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { box, col, noteDigits, row, type Game } from './domain';
import { digitFont, type Ink } from './theme';

interface BoardProps {
  game: Game;
  ink: Ink;
  size: number;
  selected: number | null;
  wrong: ReadonlySet<number>;
  onSelect: (cell: number) => void;
}

interface CellProps {
  index: number;
  value: number;
  given: boolean;
  notes: number;
  isWrong: boolean;
  tone: 'select' | 'same' | 'peer' | 'none';
  cellSize: number;
  ink: Ink;
  onSelect: (cell: number) => void;
}

const Cell = memo(function Cell({
  index,
  value,
  given,
  notes,
  isWrong,
  tone,
  cellSize,
  ink,
  onSelect,
}: CellProps) {
  const r = row(index);
  const c = col(index);
  const background =
    tone === 'select'
      ? ink.select
      : tone === 'same'
        ? ink.same
        : tone === 'peer'
          ? ink.peer
          : ink.sheet;
  const state = given
    ? 'given'
    : value
      ? isWrong
        ? 'incorrect'
        : 'entered'
      : notes
        ? 'notes ' + noteDigits(notes).join(' ')
        : 'empty';
  return (
    <Pressable
      onPress={() => onSelect(index)}
      accessibilityRole="button"
      accessibilityLabel={`Row ${r + 1}, column ${c + 1}, ${value ? value + ', ' : ''}${state}`}
      accessibilityState={{ selected: tone === 'select' }}
      style={{
        width: cellSize,
        height: cellSize,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
        borderRightWidth: c === 8 ? 0 : c % 3 === 2 ? 2 : 0.5,
        borderBottomWidth: r === 8 ? 0 : r % 3 === 2 ? 2 : 0.5,
        borderColor: c % 3 === 2 || r % 3 === 2 ? ink.heavyRule : ink.rule,
      }}
    >
      {value ? (
        <Text
          allowFontScaling={false}
          style={{
            fontFamily: digitFont,
            fontSize: cellSize * 0.58,
            fontWeight: given ? '700' : '400',
            color: isWrong ? ink.wrong : given ? ink.graphite : ink.pencil,
            textDecorationLine: isWrong ? 'underline' : 'none',
          }}
        >
          {value}
        </Text>
      ) : notes ? (
        <View
          style={{
            width: cellSize,
            height: cellSize,
            flexDirection: 'row',
            flexWrap: 'wrap',
            padding: 2,
          }}
        >
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
            <Text
              key={d}
              allowFontScaling={false}
              style={{
                width: (cellSize - 4) / 3,
                height: (cellSize - 4) / 3,
                textAlign: 'center',
                fontSize: cellSize * 0.22,
                color: ink.faint,
              }}
            >
              {notes & (1 << d) ? d : ''}
            </Text>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
});

/** The 9×9 grid. Highlights the selected cell, its row/column/box, and every cell holding the same digit. */
export function Board({ game, ink, size, selected, wrong, onSelect }: BoardProps) {
  const cellSize = Math.floor((size - 4) / 9);
  const selectedValue = selected === null ? 0 : game.values[selected]!;
  const toneOf = (i: number): CellProps['tone'] => {
    if (selected === null) return 'none';
    if (i === selected) return 'select';
    if (selectedValue && game.values[i] === selectedValue) return 'same';
    if (row(i) === row(selected) || col(i) === col(selected) || box(i) === box(selected))
      return 'peer';
    return 'none';
  };
  return (
    <View
      accessibilityLabel="Sudoku grid"
      style={{
        width: cellSize * 9 + 4,
        borderWidth: 2,
        borderColor: ink.heavyRule,
        flexDirection: 'row',
        flexWrap: 'wrap',
        backgroundColor: ink.sheet,
      }}
    >
      {game.values.map((value, i) => (
        <Cell
          key={i}
          index={i}
          value={value}
          given={game.givens[i] !== 0}
          notes={game.notes[i]!}
          isWrong={wrong.has(i)}
          tone={toneOf(i)}
          cellSize={cellSize}
          ink={ink}
          onSelect={onSelect}
        />
      ))}
    </View>
  );
}

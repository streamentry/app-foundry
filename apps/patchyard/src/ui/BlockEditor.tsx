import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { UNITS, UNIT_KINDS, type Cell, type Turn } from '../core/block.ts';
import { changeKind, setCell, type Plan } from '../core/plan.ts';
import { tapped } from '../feedback.ts';
import { ActionButton, Options, Txt } from './kit.tsx';
import { BlockFace, clothOf } from './Quilt.tsx';
import { FabricPicker } from './Swatch.tsx';
import { usePalette } from './theme.ts';

/** The block, drawn large. Tapping a cell opens its unit, fabrics and turn right below. */
export function BlockEditor({
  plan,
  side,
  change,
}: {
  plan: Plan;
  side: number;
  change: (edit: (p: Plan) => Plan) => void;
}) {
  const p = usePalette();
  const [picked, setPicked] = useState<number | null>(null);
  const { block, fabrics } = plan;
  const cell = picked === null ? undefined : block.cells[picked];
  const nameOf = (id: string): string => fabrics.find((f) => f.id === id)?.name ?? '';
  const spoken = (c: Cell, i: number): string =>
    `Row ${Math.floor(i / block.per) + 1}, cell ${(i % block.per) + 1}: ${UNITS[c.kind].name}, ${c.fabrics.map(nameOf).join(' and ')}`;
  const put = (next: Cell): void => {
    if (picked !== null) change((x) => setCell(x, picked, next));
  };
  const part = side / block.per;
  return (
    <View style={{ gap: 14 }}>
      <View style={{ width: side, height: side, alignSelf: 'center', direction: 'ltr' }}>
        <BlockFace block={block} side={side} cloth={clothOf(fabrics)} />
        {block.cells.map((c, i) => (
          <Pressable
            key={i}
            onPress={() => {
              tapped();
              setPicked(i === picked ? null : i);
            }}
            accessibilityRole="button"
            accessibilityLabel={spoken(c, i)}
            accessibilityState={{ selected: i === picked, expanded: i === picked }}
            style={{
              position: 'absolute',
              left: (i % block.per) * part,
              top: Math.floor(i / block.per) * part,
              width: part,
              height: part,
              borderWidth: i === picked ? 4 : 1,
              borderColor: i === picked ? p.marker : p.edge,
            }}
          />
        ))}
      </View>
      {cell ? (
        <View style={{ gap: 14 }}>
          <Options
            name="Unit"
            value={cell.kind}
            options={UNIT_KINDS.map((k) => ({ value: k, label: UNITS[k].name }))}
            onChange={(kind) => put(changeKind(plan, cell, kind))}
          />
          {cell.kind === 'rails' ? (
            <Options
              name="Number of rails"
              value={cell.fabrics.length}
              options={[2, 3, 4].map((n) => ({ value: n, label: `${n} rails` }))}
              onChange={(n) =>
                put({
                  ...cell,
                  fabrics: Array.from(
                    { length: n },
                    (_, i) => cell.fabrics[i] ?? cell.fabrics[i % cell.fabrics.length]!,
                  ),
                })
              }
            />
          ) : null}
          {cell.fabrics.map((id, i) => (
            <View key={i} style={{ gap: 6 }}>
              <Txt size={15} tone="soft">
                {UNITS[cell.kind].roles[i] ?? ''}
              </Txt>
              <FabricPicker
                name={UNITS[cell.kind].roles[i] ?? 'Fabric'}
                fabrics={fabrics}
                value={id}
                onChange={(f) =>
                  put({ ...cell, fabrics: cell.fabrics.map((old, n) => (n === i ? f : old)) })
                }
              />
            </View>
          ))}
          {UNITS[cell.kind].turns ? (
            <ActionButton
              icon="rotate"
              label="Turn"
              spoken="Turn this cell a quarter"
              onPress={() => put({ ...cell, turn: ((cell.turn + 1) % 4) as Turn })}
              style={{ backgroundColor: p.ground, alignSelf: 'flex-start' }}
            />
          ) : null}
        </View>
      ) : (
        <Txt size={15} tone="soft" style={{ textAlign: 'center' }}>
          Tap a cell to change it
        </Txt>
      )}
    </View>
  );
}

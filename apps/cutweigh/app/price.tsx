import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { byValue, byWeight } from '../src/domain/costs.ts';
import { merged } from '../src/domain/figures.ts';
import type { Outcome } from '../src/domain/latch.ts';
import { lineKey } from '../src/domain/names.ts';
import { readMoney, withUnit, writeAmount, writeMoney } from '../src/domain/typed.ts';
import type { Line, Test } from '../src/domain/types.ts';
import { setPrice } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { useStay } from '../src/ui/ask.ts';
import { BlockBar } from '../src/ui/BlockBar.tsx';
import { KIND_ICON } from '../src/ui/kinds.ts';
import { Leader } from '../src/ui/Leader.tsx';
import { Counter, Ground, Inset, LEAST_PAPER } from '../src/ui/Page.tsx';
import { Pad, Readout } from '../src/ui/Pad.tsx';
import { Say } from '../src/ui/Say.tsx';
import { useLatch } from '../src/ui/useLatch.ts';
import { Gone } from '../src/views/Gone.tsx';
import { DO, KIND, PRICE, SPOKEN, TICKET } from '../src/words.ts';

function breakEvenOf(test: Test, line: Line, method: 'weight' | 'value'): number | null {
  if (method === 'weight') {
    const w = byWeight(test);
    return w.ok && line.kind === 'cut' ? w.value.perUnit : null;
  }
  const v = byValue(test);
  return v.ok
    ? (v.value.parts.find((p) => lineKey(p.line) === lineKey(line))?.breakEven ?? null)
    : null;
}

function PriceBoard({ test, first }: { test: Test; first: string | undefined }) {
  const { settings } = useLedger();
  const { id, unit, money } = test;
  const lines = merged(test).lines.filter((l) => l.kind !== 'waste');
  const [at, setAt] = useState(() => {
    const asked = lines.find((l) => l.id === first) ?? lines.find((l) => l.price === null);
    return asked ? lineKey(asked) : lines[0] ? lineKey(lines[0]) : '';
  });
  const [text, setText] = useState('');
  const letGo = useStay(text !== '');
  const once = useLatch();
  const line = lines.find((l) => lineKey(l) === at);
  if (!line) return <Gone />;
  const price = readMoney(text, money);
  const even = breakEvenOf(test, line, settings.method);
  const go = (to: Line): void => {
    setAt(lineKey(to));
    setText('');
  };
  const done = (): Outcome => {
    if (typeof price !== 'number' || !setPrice(id, line.id, price)) return 'refused';
    const here = lines.indexOf(line);
    // Down the board once. A by-product starts at zero, so it is offered too; what was skipped above only without a price.
    const next =
      lines.slice(here + 1).find((l) => !l.price) ??
      lines.slice(0, here).find((l) => l.price === null);
    if (next) {
      go(next);
      return 'stays';
    }
    letGo();
    router.back();
    return 'left';
  };
  // First what is typed, then the price that is saved.
  const clear =
    text !== '' ? () => setText('') : line.price ? () => setPrice(id, line.id, null) : null;
  const now = line.price === null ? '' : writeAmount(line.price, money);
  return (
    <Ground>
      <View style={{ flex: 1, minHeight: LEAST_PAPER }}>
        <BlockBar test={test} height={28} />
        <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
          <Inset top={6} gap={0}>
            {lines.map((l) => {
              const figure = l.price === null ? TICKET.noPrice : writeMoney(l.price, money);
              const here = l === line;
              return (
                <Leader
                  key={lineKey(l)}
                  icon={here ? 'chevronRight' : KIND_ICON[l.kind]}
                  selected={here}
                  name={l.name.trim()}
                  figure={figure}
                  spoken={`${l.name}, ${KIND[l.kind]}: ${figure}`}
                  below={
                    <Say as="small" color="soft">
                      {withUnit(l.weight, unit)}
                    </Say>
                  }
                  onPress={() => go(l)}
                />
              );
            })}
          </Inset>
        </ScrollView>
      </View>
      <Counter>
        {even === null ? null : (
          <Say as="small" color="haze" maxFontSizeMultiplier={1.4} style={{ paddingHorizontal: 6 }}>
            {PRICE.breakEven(`${writeMoney(even, money)}${TICKET.each(unit)}`)}
          </Say>
        )}
        <Readout
          name={line.name.trim()}
          text={text === '' ? now : text}
          unit={`${money.symbol}${TICKET.each(unit)}`}
          spoken={`${line.name}: ${text || now || SPOKEN.empty} ${money.symbol} ${SPOKEN.per[unit]}`}
          clear={text === '' ? SPOKEN.clearPrice(line.name) : SPOKEN.clear}
          onClear={clear}
        />
        <Pad
          text={text}
          places={money.decimals}
          onChange={setText}
          ready={typeof price === 'number'}
          action={DO.next}
          spoken={`${DO.next}: ${line.name}`}
          onDone={() => once(done)}
        />
      </Counter>
    </Ground>
  );
}

export default function PricePage() {
  const { id, line } = useLocalSearchParams<{ id: string; line?: string }>();
  const test = useLedger().tests.find((t) => t.id === id);
  return test ? <PriceBoard test={test} first={line} /> : <Gone />;
}

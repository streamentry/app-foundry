import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { KIND_LABELS, lineAmount, lineFormula, localizeNumberText, newId, type Line, type LineKind, type PriceItem } from '../../domain/index.ts';
import { Button, EmptyState, Row, SectionLabel } from '../components';
import { money } from '../format';
import { useApp } from '../../state/AppState';
import { hapticSelection } from '../haptics';
import { MIN_TARGET, RADIUS, space, tabular, useCabTheme } from '../theme';

const KIND_ICON: Readonly<Record<LineKind, IconName>> = { labor: 'wrench', parts: 'box', fee: 'tag' };

function PriceChip({ item, currency, busy, onPress }: { item: PriceItem; currency: string; busy: boolean; onPress: () => void }) {
  const { p } = useCabTheme();
  const price = item.priceMinor === null ? 'set price' : money(item.priceMinor, currency);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Add ${item.name}, ${price}`}
      accessibilityState={{ disabled: busy }}
      disabled={busy}
      onPress={() => { hapticSelection(); onPress(); }}
      style={[styles.chip, { backgroundColor: p.panel, borderColor: p.rule, opacity: busy ? 0.5 : 1 }]}
    >
      <Icon name={KIND_ICON[item.kind]} size={16} color={p.accent} weight="semibold" />
      <View>
        <Text style={[styles.chipName, { color: p.ink }]}>{item.name}</Text>
        <Text style={[styles.chipPrice, tabular, { color: item.priceMinor === null ? p.owed : p.muted }]}>{price}</Text>
      </View>
    </Pressable>
  );
}

export interface LinesSectionProps {
  readonly quoteId: string;
  readonly lines: readonly Line[];
  readonly items: readonly PriceItem[];
  readonly currency: string;
  readonly editable: boolean;
  /** Adds a priced item as one line straight away. */
  readonly onQuickAdd: (line: Line) => void;
  /** True while a save is running; the price-book chips are disabled so a double tap cannot lose a line. */
  readonly busy?: boolean;
}

/** The line builder: tap a price-book chip to add a line, or add free text. Locked once the quote is sent. */
export function LinesSection({ quoteId, lines, items, currency, editable, onQuickAdd, busy = false }: LinesSectionProps) {
  const { p } = useCabTheme();
  const { sep } = useApp();
  const lineInk = p.ink;
  const formula = (line: Line): string => localizeNumberText(lineFormula(line), sep);
  const pickItem = (item: PriceItem) => {
    if (item.priceMinor === null) {
      router.push({ pathname: '/line-form', params: { quoteId, itemId: item.id } });
      return;
    }
    onQuickAdd({ id: newId('ln'), kind: item.kind, description: item.name, qtyHundredths: 100, unit: item.unit, unitPriceMinor: item.priceMinor });
  };
  return (
    <View>
      <SectionLabel icon="list">Lines</SectionLabel>
      {editable ? (
        <View style={styles.chipsBlock}>
          {items.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
              {items.map((item) => <PriceChip key={item.id} item={item} currency={currency} busy={busy} onPress={() => pickItem(item)} />)}
            </ScrollView>
          ) : (
            <Row icon="list" title="Price book is empty" subtitle="Add items for one-tap lines" onPress={() => router.push('/price-book')} />
          )}
          <Button kind="quiet" icon="add" label="Add line" accessibilityLabel="Add a free-text line" onPress={() => router.push({ pathname: '/line-form', params: { quoteId } })} />
        </View>
      ) : null}
      {lines.length === 0 ? <EmptyState icon="wrench" title="No lines yet" /> : null}
      {lines.map((line) => (
        <Row
          key={line.id}
          icon={KIND_ICON[line.kind]}
          title={line.description}
          subtitle={`${formula(line)} · ${KIND_LABELS[line.kind]}`}
          trailing={<Text style={[styles.amount, tabular, { color: lineInk }]}>{money(lineAmount(line), currency)}</Text>}
          accessibilityLabel={`${line.description}, ${formula(line)}, ${money(lineAmount(line), currency)}`}
          hint={editable ? 'Opens the line to edit' : undefined}
          onPress={editable ? () => router.push({ pathname: '/line-form', params: { quoteId, id: line.id } }) : undefined}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chipsBlock: { marginBottom: space.s },
  chips: { gap: space.s, paddingVertical: space.xs, paddingEnd: space.l },
  chip: { minHeight: MIN_TARGET + 8, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: space.m, paddingVertical: space.s, flexDirection: 'row', alignItems: 'center', gap: space.s },
  chipName: { fontSize: 15, fontWeight: '600' },
  chipPrice: { fontSize: 13 },
  amount: { fontSize: 17, fontWeight: '600' },
});

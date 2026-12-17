import { StyleSheet, Text, View } from 'react-native';
import { dateLabel, deadlineInfo, differenceChip, nextDateOf, type Bill } from '../domain/index.ts';
import { Row } from './components';
import { money } from './format';
import { DeadlineChip, DifferenceChip, StateChip } from './status';
import { space, STATE_ICON, tabular, useLedgerTheme } from './theme';

/** One bill: the provider, the amount it asks for, its state, and the nearest date the user set. */
export function BillRow({ bill, person, currency, today, onPress }: {
  bill: Bill; person: string; currency: string; today: string; onPress: () => void;
}) {
  const { p } = useLedgerTheme();
  const next = nextDateOf(bill);
  const info = next ? deadlineInfo(next.date, today) : null;
  const subtitle = [person, `Received ${dateLabel(bill.receivedDate)}`].filter(Boolean).join(' - ');
  const diff = bill.state === 'void' ? null : differenceChip(bill.askedMinor, bill.statement, currency);
  return (
    <Row
      icon={STATE_ICON[bill.state]}
      title={bill.provider}
      subtitle={subtitle}
      onPress={onPress}
      accessibilityLabel={`${bill.provider}, ${money(bill.askedMinor, currency)}, ${subtitle}${diff ? `, ${diff.spoken}` : ''}`}
      hint="Opens the bill"
      trailing={(
        <View style={styles.trailing}>
          <Text style={[tabular, styles.amount, { color: p.ink }]}>{money(bill.askedMinor, currency)}</Text>
          <StateChip state={bill.state} />
          {diff ? <DifferenceChip view={diff} /> : null}
          {next && info ? <DeadlineChip info={info} what={next.kind === 'appeal' ? 'Appeal by' : 'Due'} /> : null}
        </View>
      )}
    />
  );
}


const styles = StyleSheet.create({
  trailing: { alignItems: 'flex-end', gap: space.xs, paddingStart: space.s },
  amount: { fontSize: 17, fontWeight: '700' },
});

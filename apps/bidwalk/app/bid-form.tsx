import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import {
  deviceDecimalSeparator, localizeNumberText, parseBidFields, rateToText, type Bid, type BidFields,
} from '../src/domain/index.ts';
import { useBid, useRecords } from '../src/state/AppState';
import { Banner, Button, Field, PageHeader, Screen, Toggle } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { useRunner } from '../src/ui/useRunner';

const SEP = deviceDecimalSeparator();

function initialFields(bid: Bid | null, defaults: { markup: string; contingency: string }): BidFields {
  if (!bid) return { title: '', client: '', address: '', currency: 'USD', markup: defaults.markup, contingency: defaults.contingency, useTax: false, tax: '', notes: '' };
  return {
    title: bid.title, client: bid.client, address: bid.address, currency: bid.currency, markup: rateToText(bid.markupBps, SEP),
    contingency: rateToText(bid.contingencyBps, SEP), useTax: bid.taxBps > 0, tax: rateToText(bid.taxBps, SEP), notes: bid.notes,
  };
}

/** New bid, or edit the header and rates of a draft or presented bid. */
export default function BidForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const entry = useBid(id);
  const { settings, addBid, commit } = useRecords();
  const bid = entry?.bid ?? null;
  const [f, setF] = useState<BidFields>(() => initialFields(bid, { markup: rateToText(settings.defaultMarkupBps, SEP), contingency: rateToText(settings.defaultContingencyBps, SEP) }));
  const { message, busy, run } = useRunner();
  const set = (patch: Partial<BidFields>) => setF((prev) => ({ ...prev, ...patch }));
  const hasLines = bid?.rooms.some((r) => r.lines.length > 0) ?? false;

  const save = () => void run(async () => {
    const input = parseBidFields(f, bid?.id ?? `bid_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`, SEP);
    if (bid) {
      await commit({ ...bid, ...input, rooms: bid.rooms });
      hapticSuccess();
      router.back();
      return null;
    }
    const created = await addBid(input);
    hapticSuccess();
    router.replace({ pathname: '/bid/[id]', params: { id: created.id } });
    return null;
  });

  return (
    <Screen footer={<Button icon="save" label="Save bid" accessibilityLabel="Save this bid" onPress={save} disabled={busy} />}>
      <PageHeader icon="home" reference={bid ? 'EDIT BID' : 'NEW BID'} title={bid ? bid.title : 'Walk the house'} />
      {message ? <Banner tone={message.tone} text={message.text} /> : null}
      <Field icon="home" label="Bid title" value={f.title} onChangeText={(title) => set({ title })} placeholder="Maple St remodel" maxLength={100} />
      <Field icon="person" label="Client" value={f.client} onChangeText={(client) => set({ client })} maxLength={80} />
      <Field icon="location" label="Address" value={f.address} onChangeText={(address) => set({ address })} multiline maxLength={1000} />
      <Field icon="money" label="Currency" value={f.currency} onChangeText={(currency) => set({ currency })} autoCapitalize="characters" autoCorrect={false}
        maxLength={3} editable={!hasLines} help={hasLines ? 'Fixed once the bid has lines.' : 'Three letters, such as USD.'} />
      <View style={styles.pair}>
        <View style={styles.half}>
          <Field icon="tag" label="Markup (%)" value={f.markup} onChangeText={(markup) => set({ markup })} keyboardType="decimal-pad" maxLength={6}
            placeholder={localizeNumberText('0', SEP)} />
        </View>
        <View style={styles.half}>
          <Field icon="tag" label="Contingency (%)" value={f.contingency} onChangeText={(contingency) => set({ contingency })} keyboardType="decimal-pad" maxLength={6}
            placeholder={localizeNumberText('0', SEP)} />
        </View>
      </View>
      <Toggle label="Add tax" value={f.useTax} onChange={(useTax) => set({ useTax })} help="Off unless you turn it on. You enter the rate." />
      {f.useTax ? (
        <Field icon="tag" label="Tax rate (%)" value={f.tax} onChangeText={(tax) => set({ tax })} keyboardType="decimal-pad" maxLength={6}
          placeholder={localizeNumberText('8.25', SEP)} />
      ) : null}
      <Field icon="note" label="Notes" value={f.notes} onChangeText={(notes) => set({ notes })} multiline maxLength={500} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});

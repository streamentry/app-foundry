import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRecords } from '../src/state/AppState';
import { AircraftSwitcher } from '../src/ui/AircraftSwitcher';
import { Banner, Body, Button, HeaderLink, PageHeader, Screen, SectionLabel } from '../src/ui/components';
import { DueRow } from '../src/ui/DueRow';
import { TachPanel } from '../src/ui/TachPanel';
import { radius, space, useTailTheme } from '../src/ui/theme';

function FirstRun() {
  const { p } = useTailTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text style={[styles.emptyTitle, { color: p.ink }]}>Add your aircraft</Text>
      <Body muted>
        Enter the tail number and the current tach reading. TailLog offers five editable starter items; you set every
        interval yourself. Then it shows what is left on each item, in hours or days, whichever comes first. Your records
        stay on this device. No account.
      </Body>
      <Button label="Add your aircraft" onPress={() => router.push('/aircraft-form')} />
    </View>
  );
}

export default function Home() {
  const { p } = useTailTheme();
  const { loading, error, aircraft, selected, select, dues, today } = useRecords();

  const footer = selected ? (
    <Button label="Log maintenance" onPress={() => router.push('/log-form')} hint="Records work done and resets the items it covers" />
  ) : undefined;

  return (
    <Screen footer={footer}>
      <PageHeader
        reference={`TAILLOG · ${today}`}
        title="Next due"
        note="What is left on each item, in hours or days, whichever comes first. Your own intervals."
        right={<HeaderLink label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}
      {!loading && aircraft.length === 0 ? <FirstRun /> : null}

      {selected ? (
        <>
          <AircraftSwitcher aircraft={aircraft} selectedId={selected.id} onSelect={select} onAdd={() => router.push('/aircraft-form')} />
          <TachPanel aircraft={selected} onUpdate={() => router.push('/tach-form')} />
          <SectionLabel right={<HeaderLink label="Add item" onPress={() => router.push({ pathname: '/item-form', params: { aircraftId: selected.id } })} />}>
            Next due
          </SectionLabel>
          {dues.length === 0 ? (
            <Body muted>No items yet. Add an item, such as an oil change or an annual inspection, and set how often it is due.</Body>
          ) : (
            dues.map((d) => (
              <DueRow key={d.item.id} due={d} onPress={() => router.push({ pathname: '/item/[id]', params: { id: d.item.id } })} />
            ))
          )}
          <View style={styles.links}>
            <Button kind="quiet" label="Logbook" onPress={() => router.push('/logbook')} hint="Your maintenance record for this aircraft" />
            <Button kind="quiet" label="Aircraft details" onPress={() => router.push({ pathname: '/aircraft-form', params: { id: selected.id } })} />
          </View>
          <Body muted>This is your personal record. It is not the official aircraft logbook, and it cannot say whether anything is legal to fly.</Body>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 1, borderRadius: radius, padding: space.xl, marginBottom: space.l },
  emptyTitle: { fontSize: 24, lineHeight: 30, fontWeight: '800', marginBottom: space.s },
  links: { marginTop: space.l },
});

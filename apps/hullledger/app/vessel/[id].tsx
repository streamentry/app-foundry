import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { formatHours, nextUp, plural, VESSEL_LABELS } from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { EquipmentLedger } from '../../src/screens/EquipmentLedger';
import { LaunchPrep } from '../../src/screens/LaunchPrep';
import { ServiceLedger } from '../../src/screens/ServiceLedger';
import { ChartHeader, Neatline, Sounding, Tabs } from '../../src/ui/chart';
import { NextUpPanel } from '../../src/ui/NextUp';
import { Body, Button, IconButton, Screen } from '../../src/ui/components';
import { space } from '../../src/ui/theme';

const TABS = ['service', 'equipment', 'prep'] as const;
type Tab = (typeof TABS)[number];
const isTab = (v: string | undefined): v is Tab => (TABS as readonly string[]).includes(v ?? '');

export default function VesselLedger() {
  const { id, tab: tabParam } = useLocalSearchParams<{ id: string; tab?: string }>();
  const { fleet } = useRecords();
  const summary = fleet.find((v) => v.vessel.id === id);
  const tab: Tab = isTab(tabParam) ? tabParam : 'service';

  if (!summary) {
    return (
      <Screen>
        <Body>This vessel is no longer in your records.</Body>
        <Button kind="quiet" icon="chevronLeft" label="Back" accessibilityLabel="Back to vessels" onPress={() => router.back()} />
      </Screen>
    );
  }

  const { vessel, meter } = summary;
  const next = nextUp(summary);
  const kicker = [VESSEL_LABELS[vessel.type], vessel.registration].filter(Boolean).join(' · ').toUpperCase();

  return (
    <Screen>
      <Stack.Screen options={{
        title: vessel.name,
        headerRight: () => (
          <IconButton icon="edit" ruled={false} label={`Edit ${vessel.name}`} onPress={() => router.push({ pathname: '/vessel-form', params: { id: vessel.id } })} />
        ),
      }} />
      <ChartHeader icon="boat" kicker={kicker} title={vessel.name} note={vessel.notes || undefined} />

      <Neatline tint>
        <View style={styles.meterRow}>
          <View style={styles.flex}>
            <Sounding
              value={meter.display !== null ? formatHours(meter.display) : '—'}
              unit="h"
              caption={meter.date ? `Engine hours, read ${meter.date} · ${plural(meter.count, 'reading')}` : 'No hour-meter reading yet'}
            />
          </View>
          <Button
            compact
            icon="gauge"
            label="Log hours"
            hint="Record the current hour-meter reading"
            onPress={() => router.push({ pathname: '/reading-form', params: { vesselId: vessel.id } })}
          />
        </View>
      </Neatline>

      {next ? <NextUpPanel vesselId={vessel.id} next={next} /> : null}

      <Tabs<Tab>
        value={tab}
        onChange={(t) => router.setParams({ tab: t })}
        options={[
          { key: 'service', icon: 'wrench', label: 'Service', count: summary.services.length },
          { key: 'equipment', icon: 'calendar', label: 'Expiry', count: summary.equipment.length },
          { key: 'prep', icon: 'list', label: 'Prep', count: summary.checklist.total },
        ]}
      />

      {tab === 'service' ? <ServiceLedger v={summary} /> : null}
      {tab === 'equipment' ? <EquipmentLedger v={summary} /> : null}
      {tab === 'prep' ? <LaunchPrep vessel={vessel} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  meterRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.m },
});

import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../../state/AppState';
import { Banner, Button, EmptyState, SectionLabel } from '../components';
import { money } from '../format';
import { ActionRow } from '../rows/ActionRow';
import { microLabel, RADIUS, SERIF, space, tabular, useBinderTheme, type TabId } from '../theme';
import { useActionOps } from '../useActionOps';
import { PAGE_PAD } from './ListPage';
import { PageHeader } from './PageHeader';

function CountBlock({ icon, tint, label, value, sub, subIcon, subColor, onPress, hint }: {
  icon: IconName; tint: string; label: string; value: string; sub: string; subIcon?: IconName; subColor?: string; onPress: () => void; hint: string;
}) {
  const { p } = useBinderTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. ${sub}`}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.block, { backgroundColor: tint, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <Icon name={icon} size={22} color={p.ink} />
      <Text style={[microLabel, { color: p.muted }]}>{label}</Text>
      <Text style={[styles.value, tabular, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{value}</Text>
      <View style={styles.sub}>
        {subIcon ? <Icon name={subIcon} size={14} color={subColor ?? p.muted} weight="bold" /> : null}
        <Text style={[styles.subText, { color: subColor ?? p.muted }]} numberOfLines={1}>{sub}</Text>
      </View>
    </Pressable>
  );
}

function AddChooser() {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Button icon={open ? 'close' : 'add'} label={open ? 'Cancel' : 'Add'} accessibilityLabel={open ? 'Hide the add choices' : 'Add a note. Choose meeting, incident or claim'} onPress={() => setOpen((v) => !v)} />
      {open ? (
        <View style={styles.choices}>
          <View style={styles.choice}><Button kind="quiet" icon="people" label="Meeting" accessibilityLabel="Add a meeting" onPress={() => { setOpen(false); router.push('/meeting-form'); }} /></View>
          <View style={styles.choice}><Button kind="quiet" icon="warning" label="Incident" accessibilityLabel="Add an incident" onPress={() => { setOpen(false); router.push('/incident-form'); }} /></View>
          <View style={styles.choice}><Button kind="quiet" icon="receipt" label="Claim" accessibilityLabel="Add a claim" onPress={() => { setOpen(false); router.push('/claim-form'); }} /></View>
        </View>
      ) : null}
    </View>
  );
}

/** The cover sheet: three counts, the next action items, and Add. */
export function OverviewPage({ goTab }: { goTab: (id: TabId) => void }) {
  const { p } = useBinderTheme();
  const insets = useSafeAreaInsets();
  const { binder, records, today } = useApp();
  const ops = useActionOps();
  const f = binder.figures;
  const late = f.overdue > 0;
  return (
    <ScrollView contentContainerStyle={{ ...PAGE_PAD, paddingTop: space.m, paddingBottom: insets.bottom + space.xl }} keyboardShouldPersistTaps="handled">
      <PageHeader title="Overview" />
      <View style={styles.blocks}>
        <CountBlock
          icon="todo" tint={p.tabMeetings} label="Actions due" value={String(f.actionsDue)} hint="Opens every open action item"
          sub={late ? `${f.overdue} overdue` : 'Next 7 days'} subIcon={late ? 'overdue' : 'calendar'} subColor={late ? p.overdue : undefined}
          onPress={() => router.push('/actions')}
        />
        <CountBlock
          icon="coins" tint={p.tabClaims} label="Claims open" value={money(f.claimsOpenMinor, records.settings.currency)} hint="Opens the Claims tab"
          sub={f.claimsToFollowUp > 0 ? `${f.claimsToFollowUp} to follow up` : `${f.claimsOpenCount} waiting`}
          subIcon={f.claimsToFollowUp > 0 ? 'bell' : 'receipt'} subColor={f.claimsToFollowUp > 0 ? p.dueSoon : undefined}
          onPress={() => goTab('claims')}
        />
        <CountBlock
          icon="warning" tint={p.tabIncidents} label="Incidents this month" value={String(f.incidentsThisMonth)} hint="Opens the Incidents tab"
          sub={f.incidentsFollowUp > 0 ? `${f.incidentsFollowUp} need${f.incidentsFollowUp === 1 ? 's' : ''} follow-up` : 'Logged'}
          subIcon={f.incidentsFollowUp > 0 ? 'bell' : 'note'} subColor={f.incidentsFollowUp > 0 ? p.dueSoon : undefined}
          onPress={() => goTab('incidents')}
        />
      </View>
      <AddChooser />
      <SectionLabel icon="calendar">Due next</SectionLabel>
      {ops.error ? <Banner tone="error" text={ops.error} onDismiss={ops.clearError} /> : null}
      {f.dueNext.length === 0 ? <EmptyState icon="todo" title="No open actions" /> : f.dueNext.map((o) => (
        <ActionRow key={o.action.id} item={o.action} today={today} onComplete={ops.complete} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  blocks: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.s },
  block: { flexGrow: 1, flexBasis: 140, minHeight: 124, borderWidth: 1, borderRadius: RADIUS.panel, padding: space.m, gap: 2 },
  value: { fontSize: 34, fontFamily: SERIF, fontWeight: '700' },
  sub: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  subText: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  choices: { flexDirection: 'row', gap: space.s },
  choice: { flex: 1 },
});

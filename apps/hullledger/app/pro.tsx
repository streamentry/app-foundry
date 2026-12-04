import { useEffect } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { usePro } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { ChartHeader } from '../src/ui/chart';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useChartTheme } from '../src/ui/theme';

const PERKS = [
  ['More vessels', 'Keep a ledger for every boat, PWC and tender. The free plan covers one vessel.'],
  ['Date reminders', 'Local notifications a week before a service date and 30 days before an expiry date you entered. No account, no server.'],
  ['CSV export', 'Hand a buyer, surveyor or mechanic the service log, meter readings and expiry dates.'],
  ['Backup & restore', 'Save a file you control and restore it on a new phone.'],
] as const;

export default function ProScreen() {
  const { p } = useChartTheme();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const pro = usePro();

  useEffect(() => {
    if (!pro.isPro) return undefined;
    const t = setTimeout(() => router.back(), 900);
    return () => clearTimeout(t);
  }, [pro.isPro]);

  const monthly = pro.offers.find((o) => o.term === 'monthly');
  const annual = pro.offers.find((o) => o.term === 'annual');

  return (
    <Screen>
      <ChartHeader
        kicker="HULLLEDGER PRO"
        title={pro.isPro ? 'Pro is active.' : 'Every boat, every date.'}
        note={reason === 'vessels' ? 'The free plan keeps one vessel with unlimited items and logs. Pro adds more vessels.' : undefined}
      />
      {pro.error ? <Banner tone="error" text={pro.error} onDismiss={pro.clearError} /> : null}

      {PERKS.map(([title, text]) => (
        <View key={title} style={[styles.perk, { borderColor: p.rule }]}>
          <Text style={[styles.perkTitle, { color: p.ink }]}>{title}</Text>
          <Text style={[styles.perkText, { color: p.muted }]}>{text}</Text>
        </View>
      ))}

      {pro.isPro ? <Body>Thank you. Everything is unlocked on this device.</Body> : null}

      {!pro.isPro && pro.status === 'loading' ? <ActivityIndicator accessibilityLabel="Loading prices" color={p.accent} style={styles.loading} /> : null}
      {!pro.isPro && pro.status !== 'loading' && pro.offers.length === 0 ? (
        <Banner text={pro.status === 'store-unavailable'
          ? "The store can't be reached right now. Check your connection and try again — your records stay on this device either way."
          : 'Subscriptions are not available from the store right now. Please try again later — your records stay on this device either way.'} />
      ) : null}

      {!pro.isPro && annual ? (
        <Button label={`${annual.displayPrice} per year`} hint="Starts an annual subscription through your store account" disabled={pro.busy} onPress={() => void pro.purchase('annual')} />
      ) : null}
      {!pro.isPro && monthly ? (
        <Button kind="quiet" label={`${monthly.displayPrice} per month`} hint="Starts a monthly subscription through your store account" disabled={pro.busy} onPress={() => void pro.purchase('monthly')} />
      ) : null}
      {pro.busy ? <ActivityIndicator accessibilityLabel="Waiting for the store" color={p.accent} style={styles.loading} /> : null}

      <Text style={[styles.legal, { color: p.muted }]}>
        HullLedger Pro is an auto-renewing subscription, billed monthly or yearly at the price shown. It renews
        automatically unless cancelled at least 24 hours before the end of the current period. Payment is charged to
        your {Platform.OS === 'ios' ? 'Apple Account' : 'Google Play account'}. Manage or cancel any time in your store
        settings. Your records stay on this device and remain readable whether or not you subscribe.
      </Text>

      <View style={styles.links}>
        <LinkText label="Restore purchases" onPress={() => void pro.restore()} />
        <LinkText label="Manage subscription" onPress={() => void Linking.openURL(Platform.OS === 'ios' ? LINKS.manageIOS : LINKS.manageAndroid)} />
        <LinkText label="Terms of use" onPress={() => void Linking.openURL(LINKS.terms)} />
        <LinkText label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      </View>
    </Screen>
  );
}

function LinkText({ label, onPress }: { label: string; onPress: () => void }) {
  const { p } = useChartTheme();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.link}>
      <Text style={[styles.linkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  perk: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space.m },
  perkTitle: { fontFamily: fonts.title, fontSize: 19, fontWeight: '700' },
  perkText: { fontSize: 15, lineHeight: 21, marginTop: 2 },
  loading: { marginVertical: space.l },
  legal: { fontSize: 13, lineHeight: 19, marginTop: space.l },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l, marginTop: space.s },
  link: { minHeight: MIN_TARGET, justifyContent: 'center' },
  linkText: { fontSize: 15, fontWeight: '600', textDecorationLine: 'underline' },
});

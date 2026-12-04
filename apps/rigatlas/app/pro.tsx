import { useEffect } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { usePro } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { AtlasHeader, Banner, Body, Button, Screen } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useAtlasTheme } from '../src/ui/theme';

const PERKS = [
  ['Every rig', 'Give the motorhome, the trailer and the camper their own atlas pages — the free plan covers one rig.'],
  ['Due-date reminders', 'A local notification a week before and on the day a date interval comes due. No account, no server.'],
  ['CSV export', 'Hand a buyer, shop or warranty desk the full service log with meter readings and costs.'],
  ['Backup & restore', 'Save a file you control and restore it on a new phone.'],
] as const;

export default function ProScreen() {
  const { p } = useAtlasTheme();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const pro = usePro();

  useEffect(() => {
    if (pro.isPro) {
      const t = setTimeout(() => router.back(), 900);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [pro.isPro]);

  const monthly = pro.offers.find((o) => o.term === 'monthly');
  const annual = pro.offers.find((o) => o.term === 'annual');

  return (
    <Screen>
      <AtlasHeader
        kicker="RIGATLAS PRO"
        title={pro.isPro ? 'Pro is active.' : 'Every rig, on its own page.'}
        note={reason === 'rigs' ? 'The free plan keeps one rig with unlimited components and logs. Pro adds more rigs.' : undefined}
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
          ? "The store can't be reached right now. Check your connection and try again — your records are safe either way."
          : 'Subscriptions are not available from the store right now. Please try again later — your records are safe either way.'} />
      ) : null}

      {!pro.isPro && annual ? (
        <Button
          label={`${annual.displayPrice} per year`}
          hint="Starts an annual subscription through your store account"
          disabled={pro.busy}
          onPress={() => void pro.purchase('annual')}
        />
      ) : null}
      {!pro.isPro && monthly ? (
        <Button
          kind="quiet"
          label={`${monthly.displayPrice} per month`}
          hint="Starts a monthly subscription through your store account"
          disabled={pro.busy}
          onPress={() => void pro.purchase('monthly')}
        />
      ) : null}
      {pro.busy ? <ActivityIndicator accessibilityLabel="Waiting for the store" color={p.accent} style={styles.loading} /> : null}

      <Text style={[styles.legal, { color: p.muted }]}>
        Subscriptions renew automatically at the price shown until cancelled at least 24 hours before the end of the
        current period. Payment is charged to your {Platform.OS === 'ios' ? 'Apple Account' : 'Google Play account'}.
        Manage or cancel any time in your store settings. Your records stay on this device whether or not you subscribe.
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
  const { p } = useAtlasTheme();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.link}>
      <Text style={[styles.linkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  perk: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space.m },
  perkTitle: { fontFamily: fonts.display, fontSize: 19, fontWeight: '700' },
  perkText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 2 },
  loading: { marginVertical: space.l },
  legal: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: space.l },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l, marginTop: space.s },
  link: { minHeight: MIN_TARGET, justifyContent: 'center' },
  linkText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600', textDecorationLine: 'underline' },
});

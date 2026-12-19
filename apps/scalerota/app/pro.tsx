import { useEffect } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { useReviewHold } from '@foundry/review-request';
import { usePro } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { review } from '../src/review';
import { Banner, Body, Button, LampHeader, Screen } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useScaleTheme } from '../src/ui/theme';

const PERKS: readonly (readonly [IconName, string, string])[] = [
  ['animal', 'The whole collection', 'Every animal on the roster. Free covers one.'],
  ['bell', 'Feeding-day reminders', 'A local notification each feeding day, from your own interval. No account.'],
  ['exportTable', 'CSV export', 'Feeding, shed, weight and care history in any spreadsheet.'],
  ['backup', 'Backup & restore', 'Save a file you control; restore it on a new phone.'],
];

export default function ProScreen() {
  const { p } = useScaleTheme();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const pro = usePro();
  // No review request after a purchase or paywall visit.
  useReviewHold(review);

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
      <LampHeader
        icon="pro"
        kicker="ScaleRota Pro"
        title={pro.isPro ? 'Pro is active.' : 'Room for the whole rack.'}
        note={reason === 'animals' ? 'Free keeps one animal. Pro adds more.' : undefined}
      />
      {pro.error ? <Banner tone="error" text={pro.error} onDismiss={pro.clearError} /> : null}

      {PERKS.map(([icon, title, text]) => (
        <View key={title} style={[styles.perk, { borderColor: p.rule }]}>
          <View style={[styles.perkDot, { backgroundColor: p.band }]}>
            <Icon name={icon} size={18} color={p.onBand} />
          </View>
          <View style={styles.perkBody}>
            <Text style={[styles.perkTitle, { color: p.ink }]}>{title}</Text>
            <Text style={[styles.perkText, { color: p.muted }]}>{text}</Text>
          </View>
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
          icon="pro"
          label={`${annual.displayPrice} per year`}
          hint="Starts an annual subscription through your store account"
          disabled={pro.busy}
          onPress={() => void pro.purchase('annual')}
        />
      ) : null}
      {!pro.isPro && monthly ? (
        <Button
          kind="quiet"
          icon="calendar"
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
  const { p } = useScaleTheme();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={styles.link}>
      <Text style={[styles.linkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  perk: { flexDirection: 'row', gap: space.m, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: space.m },
  perkDot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  perkBody: { flex: 1 },
  perkTitle: { fontFamily: fonts.display, fontSize: 19, fontWeight: '700' },
  perkText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 2 },
  loading: { marginVertical: space.l },
  legal: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: space.l },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.l, marginTop: space.s },
  link: { minHeight: MIN_TARGET, justifyContent: 'center' },
  linkText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600', textDecorationLine: 'underline' },
});

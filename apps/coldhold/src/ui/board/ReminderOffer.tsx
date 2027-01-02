import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { REMINDERS_OFF, REMINDERS_ON } from '../../domain/reminderSettings.ts';
import { t } from '../../i18n';
import { askForNotifications } from '../../services/notifications.ts';
import { useHold } from '../../state/AppState';
import { Badge, Banner, Body, Button, Card } from '../components';
import { fonts, space, useHoldTheme } from '../theme.ts';
import { Text } from '../Text';
import { useCount } from '../useCount.ts';

/** Offered once, after the first reading is saved. Declining is remembered; Settings can switch reminders on later. */
export function ReminderOffer() {
  const { p } = useHoldTheme();
  const { setReminders } = useHold();
  const [denied, setDenied] = useState(false);
  const count = useCount();
  const accept = async () => {
    if (!(await askForNotifications().catch(() => false))) { setDenied(true); return; }
    await setReminders(REMINDERS_ON);
    count('reminders_on');
  };
  const decline = () => void setReminders(REMINDERS_OFF);
  if (denied) return <Banner tone="error" text={t('reminders.denied')} onDismiss={decline} />;
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Badge look={{ ink: p.accent, soft: p.coldSoft, icon: 'bell' }} size={44} />
        <View style={styles.words}>
          <Text style={[styles.title, { color: p.ink }]}>{t('offer.title')}</Text>
          <Body muted>{t('offer.body')}</Body>
        </View>
      </View>
      <View style={styles.actions}>
        <Button testID="offer-later" kind="quiet" label={t('offer.later')} onPress={decline} style={styles.action} />
        <Button testID="offer-on" label={t('offer.on')} onPress={() => void accept()} style={styles.action} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.l, marginTop: space.m, marginBottom: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  words: { flex: 1 },
  // Side by side when both labels fit on one line, one above the other when they do not.
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  action: { flexGrow: 1, flexBasis: 'auto' },
  title: { fontFamily: fonts.body, fontSize: 18, lineHeight: 24, fontWeight: '700' },
});

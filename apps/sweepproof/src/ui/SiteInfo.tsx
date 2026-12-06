import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { weekdaysIn, type Site } from '../domain/index.ts';
import { callPhone, emailTo, textTo } from '../services/contact';
import { IconButton } from './controls';
import { formatWindow, weekdayName } from './format';
import { Panel } from './layout';
import { fonts, space, useSweepTheme } from './theme';

function InfoRow({ icon, text }: { icon: IconName; text: string }) {
  const { p } = useSweepTheme();
  return (
    <View style={styles.row}>
      <Icon name={icon} size={20} color={p.accent} />
      <Text style={[styles.text, { color: p.ink }]}>{text}</Text>
    </View>
  );
}

/** Address, schedule and the property manager's contact with call, text and email controls. */
export function SiteInfo({ site, onError }: { site: Site; onError: (message: string) => void }) {
  const { p } = useSweepTheme();
  const days = weekdaysIn(site.weekdays).map((d) => weekdayName(d)).join(', ') || 'No days set';
  const window = formatWindow(site.windowStart, site.windowEnd);
  const guard = (task: Promise<void>) => task.catch((e: unknown) => onError(e instanceof Error ? e.message : 'That could not be opened.'));
  return (
    <Panel>
      <InfoRow icon="calendar" text={days} />
      {window ? <InfoRow icon="clock" text={window} /> : null}
      {site.address ? <InfoRow icon="location" text={site.address} /> : null}
      {site.contactName || site.contactPhone || site.contactEmail ? (
        <View style={styles.contact}>
          <View style={styles.contactText}>
            <InfoRow icon="person" text={site.contactName || 'Contact'} />
            {site.contactPhone ? <Text style={[styles.sub, { color: p.muted }]}>{site.contactPhone}</Text> : null}
            {site.contactEmail ? <Text style={[styles.sub, { color: p.muted }]}>{site.contactEmail}</Text> : null}
          </View>
          {site.contactPhone ? <IconButton icon="call" label={`Call ${site.contactName || 'contact'}`} onPress={() => void guard(callPhone(site.contactPhone))} /> : null}
          {site.contactPhone ? <IconButton icon="message" label={`Text ${site.contactName || 'contact'}`} onPress={() => void guard(textTo(site.contactPhone, ''))} /> : null}
          {site.contactEmail ? <IconButton icon="share" label={`Email ${site.contactName || 'contact'}`} onPress={() => void guard(emailTo(site.contactEmail, site.name, ''))} /> : null}
        </View>
      ) : null}
    </Panel>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.s },
  text: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  sub: { fontFamily: fonts.body, fontSize: 14, marginStart: 32, marginBottom: space.xs },
  contact: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexWrap: 'wrap' },
  contactText: { flex: 1, minWidth: 160 },
});

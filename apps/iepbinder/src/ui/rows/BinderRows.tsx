import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import {
  CLAIM_LABELS, INCIDENT_LABELS, MEETING_LABELS, followUpDue, openCount, outstandingMinor, overdueCount, type Claim, type Incident, type Meeting,
} from '../../domain/index.ts';
import { money, plural, showDate, showDay, showTime } from '../format';
import { StatusChip } from '../status';
import { claimTone, incidentTone, space, tabular, useBinderTheme, type Tone } from '../theme';
import { ListRow } from './ListRow';

export function MeetingRow({ meeting, today, onPress }: { meeting: Meeting; today: string; onPress: () => void }) {
  const { p } = useBinderTheme();
  const late = overdueCount(meeting, today);
  const open = openCount(meeting);
  const summary = meeting.actions.length === 0 ? 'No actions' : `${open} of ${plural(meeting.actions.length, 'action', 'actions')} open`;
  const title = `${MEETING_LABELS[meeting.type]} meeting`;
  return (
    <ListRow
      icon="people"
      tint={p.tabMeetings}
      title={title}
      subtitle={`${showDate(meeting.date)} · ${summary}`}
      label={`${title}, ${showDate(meeting.date)}, ${summary}${late > 0 ? `, ${late} overdue` : ''}`}
      onPress={onPress}
      trailing={late > 0 ? (
        <View accessible accessibilityLabel={`${late} overdue`} style={styles.late}>
          <Icon name="overdue" size={16} color={p.overdue} weight="bold" />
          <Text style={[styles.lateText, tabular, { color: p.overdue }]}>{late}</Text>
        </View>
      ) : <Icon name="chevronRight" size={18} color={p.muted} />}
    />
  );
}

export function IncidentRow({ incident, onPress }: { incident: Incident; onPress: () => void }) {
  const { p } = useBinderTheme();
  const status = INCIDENT_LABELS[incident.status];
  const when = `${showDay(incident.date)} · ${showTime(incident.time)}${incident.place ? ` · ${incident.place}` : ''}`;
  return (
    <ListRow
      icon="warning"
      tint={p.tabIncidents}
      title={incident.what}
      subtitle={when}
      label={`${incident.what}, ${when}, ${status}`}
      onPress={onPress}
      trailing={<StatusChip tone={incidentTone(p, incident.status, status)} />}
    />
  );
}

export function ClaimRow({ claim, currency, today, onPress }: { claim: Claim; currency: string; today: string; onPress: () => void }) {
  const { p } = useBinderTheme();
  const status = CLAIM_LABELS[claim.status];
  const owed = money(outstandingMinor(claim), currency);
  const due = followUpDue(claim, today);
  const followUp: Tone = { color: p.dueSoon, icon: 'bell', label: 'Follow up' };
  return (
    <ListRow
      icon="receipt"
      tint={p.tabClaims}
      title={claim.provider}
      subtitle={`${claim.service} · ${showDay(claim.serviceOn)}`}
      label={`${claim.provider}, ${claim.service}, ${showDate(claim.serviceOn)}, outstanding ${owed}, ${status}${due ? ', follow up due' : ''}`}
      onPress={onPress}
      trailing={(
        <View style={styles.claimEnd}>
          <Text style={[styles.amount, tabular, { color: p.ink }]}>{owed}</Text>
          <StatusChip tone={claimTone(p, claim.status, status)} />
          {due ? <StatusChip tone={followUp} /> : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  late: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 44, justifyContent: 'center' },
  lateText: { fontSize: 16, fontWeight: '700' },
  claimEnd: { alignItems: 'flex-end', gap: space.xs },
  amount: { fontSize: 16, fontWeight: '700' },
});

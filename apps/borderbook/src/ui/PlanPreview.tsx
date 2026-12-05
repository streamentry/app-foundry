import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { planBreaksRule, previewPlan, type BackupData, type RulePreview, type Trip } from '../domain/index.ts';
import { Row, SectionLabel } from './components';
import { dateText, plural } from './format';
import { RULE_ICON, ruleColor, space, useBorderTheme } from './theme';

function PreviewRow({ preview }: { preview: RulePreview }) {
  const { p } = useBorderTheme();
  const over = preview.firstOverOn !== null;
  const state = !preview.affected ? 'WITHIN' : over ? 'OVER' : preview.state;
  const color = preview.affected ? ruleColor(p, state) : p.muted;
  const verdict = !preview.affected ? 'Not affected' : over ? `Over from ${dateText(preview.firstOverOn as string)}` : preview.state === 'WITHIN' ? 'Stays within' : preview.state === 'AT_LIMIT' ? 'Reaches limit' : 'Near limit';
  const detail = preview.affected ? `Adds ${plural(preview.adds, 'day', 'days')}. Peak ${preview.peakUsed} of ${preview.limitDays}.` : 'No days of this trip count here.';
  return (
    <Row
      icon={preview.affected ? RULE_ICON[state] : 'ok'}
      title={preview.name}
      subtitle={detail}
      accessibilityLabel={`${preview.name}: ${verdict}. ${detail}`}
      trailing={<Text style={[styles.verdict, { color }]}>{verdict}</Text>}
    />
  );
}

/** Each rule's peak days across a planned trip and the first date it would go over. Counts only; a planned trip changes nothing until confirmed. */
export function PlanPreview({ candidate, records, today }: { candidate: Trip; records: BackupData; today: string }) {
  const { p } = useBorderTheme();
  const previews = useMemo(
    () => previewPlan(candidate, records.rules, records.trips, today, records.settings.nearDays),
    [candidate, records.rules, records.trips, records.settings.nearDays, today],
  );
  const breaks = planBreaksRule(previews);
  return (
    <View>
      <SectionLabel icon="gauge">If you take this trip</SectionLabel>
      {previews.length === 0 ? <Text style={[styles.none, { color: p.muted }]}>No rules set. Add a rule to preview this trip.</Text> : (
        <>
          <View accessibilityRole="alert" style={[styles.summary, { borderStartColor: breaks ? p.over : p.within, backgroundColor: p.well }]}>
            <Icon name={breaks ? 'overdue' : 'ok'} size={22} color={breaks ? p.over : p.within} weight="semibold" />
            <Text style={[styles.summaryText, { color: p.ink }]}>{breaks ? 'This trip would put a rule over its limit.' : 'No rule goes over its limit.'}</Text>
          </View>
          {previews.map((pv) => <PreviewRow key={pv.ruleId} preview={pv} />)}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { borderStartWidth: 4, borderRadius: 8, padding: space.m, marginBottom: space.s, flexDirection: 'row', alignItems: 'center', gap: space.s },
  summaryText: { flex: 1, fontSize: 16, fontWeight: '600' },
  verdict: { fontSize: 14, fontWeight: '700', maxWidth: 130, textAlign: 'auto' },
  none: { fontSize: 15, marginBottom: space.s },
});

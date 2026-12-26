import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { OpenIssue } from '../domain/openIssues.ts';
import { formatShortDate } from './format';
import { GlyphTile, areaIcon } from './visuals';
import { SectionLabel } from './layout';
import { fonts, PANEL_RADIUS, space, useSweepTheme } from './theme';

const MAX_ROWS = 5;

/** Recent issue results across sites, shown on Today. Renders nothing when there are none. */
export function IssueList({ issues, onOpen }: { issues: readonly OpenIssue[]; onOpen: (visitId: string) => void }) {
  const { p } = useSweepTheme();
  if (issues.length === 0) return null;
  const shown = issues.slice(0, MAX_ROWS);
  const hidden = issues.length - shown.length;
  return (
    <View>
      <SectionLabel icon="warning">Recent issues</SectionLabel>
      {shown.map((issue, i) => {
        const when = formatShortDate(issue.date);
        return (
          <Pressable
            key={`${issue.visitId}:${i}`}
            accessibilityRole="button"
            accessibilityLabel={`Issue at ${issue.siteName}: ${issue.taskName}, ${issue.areaName}. ${issue.note ? `${issue.note}. ` : ''}${when}`}
            onPress={() => onOpen(issue.visitId)}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <GlyphTile icon={areaIcon(issue.areaName)} size={40} tint={p.issue} />
            <View style={styles.body}>
              <Text numberOfLines={1} style={[styles.title, { color: p.ink }]}>{`${issue.taskName} · ${issue.siteName}`}</Text>
              <Text numberOfLines={1} style={[styles.detail, { color: p.muted }]}>{`${issue.note || issue.areaName} · ${when}`}</Text>
            </View>
            <Icon name="chevronRight" size={18} color={p.muted} />
          </Pressable>
        );
      })}
      {hidden > 0 ? <Text style={[styles.more, { color: p.muted }]}>{`${hidden} more in site history`}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    padding: space.m,
    marginBottom: space.s,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: PANEL_RADIUS,
  },
  body: { flex: 1, gap: space.xs },
  title: { fontFamily: fonts.heading, fontSize: 16, fontWeight: '600' },
  detail: { fontFamily: fonts.body, fontSize: 14 },
  more: { fontFamily: fonts.body, fontSize: 14, marginBottom: space.s },
});

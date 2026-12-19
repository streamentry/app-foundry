import { router } from 'expo-router';
import { useReviewAtRest } from '@foundry/review-request';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { review } from '../src/review';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, HeaderLink, PageHeader, Row, Screen, SectionLabel } from '../src/ui/components';
import { CalcTile } from '../src/ui/CalcTile';
import { fonts, space, useBenchTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Home() {
  const { p } = useBenchTheme();
  useReviewAtRest(review);
  const { loading, error, summaries } = useRecords();
  const recent = summaries.slice(0, 3);
  return (
    <Screen>
      <PageHeader
        reference="AMPBENCH"
        title="Show your work"
        note="Pick a calculator. Every answer comes with its formula, the values put into it and the rounding."
        right={<HeaderLink label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}

      <CalcTile title="Ohm's law and power" formula="V = I × R" detail="Enter any two of V, I, R and P. The other two are worked out." onPress={() => router.push('/ohm')} />
      <CalcTile title="Voltage drop" formula="VD = 2·K·I·L ÷ CM" detail="Single- or three-phase, by size or circular mils, against a limit you set." onPress={() => router.push('/vdrop')} />
      <CalcTile title="Circular mils / AWG" formula="CM = (1000·d)²" detail="Diameter, circular mils and area for AWG 4/0 to 40 or 250 to 1000 kcmil." onPress={() => router.push('/awg')} />

      <SectionLabel>Recent sheets</SectionLabel>
      {loading ? <ActivityIndicator accessibilityLabel="Loading job sheets" color={p.accent} /> : null}
      {!loading && recent.length === 0 ? (
        <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.well }]}>
          <Text style={[styles.emptyTitle, { color: p.ink }]}>Saved calculations appear here</Text>
          <Body muted>After a calculation, choose Save to a job sheet to keep it with its working. Your sheets stay on this device.</Body>
        </View>
      ) : null}
      {recent.map((s) => (
        <Row
          key={s.sheet.id}
          title={s.sheet.name}
          detail={`${plural(s.count, 'calculation', 'calculations')}${s.sheet.note ? ` · ${s.sheet.note}` : ''}`}
          trailing={s.lastAt.slice(0, 10)}
          accessibilityLabel={`${s.sheet.name}, ${plural(s.count, 'calculation', 'calculations')}, last used ${s.lastAt.slice(0, 10)}`}
          onPress={() => router.push({ pathname: '/sheet/[id]', params: { id: s.sheet.id } })}
        />
      ))}
      {summaries.length > 0 ? <Button kind="quiet" label={`All job sheets (${summaries.length})`} onPress={() => router.push('/sheets')} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 1, borderRadius: 8, padding: space.l },
  emptyTitle: { fontFamily: fonts.body, fontSize: 18, fontWeight: '800', marginBottom: space.s },
});

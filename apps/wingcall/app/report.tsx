import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { clock, roughly } from '../src/domain/clock.ts';
import { minuteOf } from '../src/domain/days.ts';
import { report, type ReportRow } from '../src/domain/report.ts';
import { isAct, type Item } from '../src/domain/types.ts';
import { itemName } from '../src/domain/words.ts';
import { sharePaper } from '../src/services/files.ts';
import { reportSeen, tapRun } from '../src/state/act.ts';
import { useStore } from '../src/state/store.ts';
import { DO, PAPERS, REPORT, endedWords, exactly, shortLength } from '../src/strings.ts';
import { tell, useAlone } from '../src/ui/ask.ts';
import { Flag, PlainButton } from '../src/ui/controls.tsx';
import { Empty } from '../src/ui/Empty.tsx';
import { useH24, useInk } from '../src/ui/look.ts';
import { go } from '../src/ui/go.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';
import { TimeRow } from '../src/ui/TimeRow.tsx';
import { Gone } from '../src/views/Gone.tsx';

export default function ReportPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { recitals, house } = useStore();
  const h24 = useH24();
  const track = useTrack();
  const [busy, alone] = useAlone();
  const recital = recitals.find((r) => r.id === id);
  const found = useMemo(() => (recital ? report(recital) : null), [recital]);
  useEffect(() => {
    if (id) reportSeen(id);
  }, [id]);
  if (!recital) return <Gone />;
  if (!found)
    return (
      <Page>
        <Empty icon="chart" title={REPORT.none} body={REPORT.noneBody} />
      </Page>
    );
  const items = new Map(recital.items.map((i) => [i.id, i]));
  const { endedLate, playing, resting, between, longest, rows } = found;
  const complete = recital.run?.marks.length === recital.items.length;
  const resume = (): void => {
    if (tapRun(id, 'undo')) router.replace({ pathname: '/run', params: { id } });
  };
  const late = endedLate !== null && endedLate >= 30;
  const longestRow = Math.max(1, ...rows.map((r) => Math.max(r.planned, r.actual ?? 0)));
  const share = (): void =>
    alone(async () => {
      if (!(await sharePaper(recital, house, 'report', h24))) return tell(PAPERS.failed);
      track('feature_used', { feature: 'report_csv' });
    });
  return (
    <Page
      foot={
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {complete ? null : (
            <PlainButton label={DO.resume} icon="play" shade="cue" onPress={resume} />
          )}
          <PlainButton
            label={DO.programme}
            icon="list"
            onPress={() => go({ pathname: '/programme', params: { id } })}
          />
          <PlainButton label={DO.shareReport} icon="exportTable" off={busy} onPress={share} />
        </View>
      }
    >
      <View style={{ gap: 6 }}>
        <Say as="small" shade="pencil">
          {recital.name}
        </Say>
        <Say as="title" shade={late ? 'late' : 'ink'} accessibilityRole="header">
          {endedWords(endedLate, complete)}
        </Say>
        <Say>{`${REPORT.acts}: ${roughly(playing.actual)}, ${REPORT.planned} ${roughly(playing.planned)}`}</Say>
        {resting.planned > 0 ? (
          <Say>{`${REPORT.breaks}: ${roughly(resting.actual)}, ${REPORT.planned} ${roughly(resting.planned)}`}</Say>
        ) : null}
        <Say>{`${REPORT.gaps}: ${roughly(between.actual)}`}</Say>
      </View>
      {longest.length === 0 ? null : (
        <Part title={REPORT.longest}>
          {longest.map((r) => {
            const item = items.get(r.itemId);
            const over = `${exactly((r.actual ?? 0) - r.planned)} over`;
            return item ? (
              <Flag key={r.itemId} icon="timer" shade="wait" words={`${itemName(item)}, ${over}`} />
            ) : null;
          })}
        </Part>
      )}
      <Part title={REPORT.all}>
        {rows.map((r) => {
          const item = items.get(r.itemId);
          return item ? (
            <Row key={r.itemId} row={r} item={item} most={longestRow} h24={h24} />
          ) : null;
        })}
      </Part>
    </Page>
  );
}

/** Two bars, planned above actual, on one scale for the whole page. */
function Row({ row, item, most, h24 }: { row: ReportRow; item: Item; most: number; h24: boolean }) {
  const ink = useInk();
  const { planned, actual, startedAt, skipped } = row;
  const at = startedAt === null ? '' : clock(minuteOf(new Date(startedAt)), h24);
  const over = actual !== null && actual > planned;
  const words = skipped
    ? REPORT.skipped
    : actual === null
      ? REPORT.untimed
      : `${shortLength(actual)} ${REPORT.actual}, ${shortLength(planned)} ${REPORT.planned}`;
  const bar = (seconds: number, color: string) => (
    <View style={{ height: 6, width: `${(seconds / most) * 100}%`, backgroundColor: color }} />
  );
  return (
    <TimeRow time={at}>
      <View style={{ gap: 4 }}>
        <Say as="key">{itemName(item)}</Say>
        {isAct(item) && item.piece ? <Say as="piece">{item.piece}</Say> : null}
        {bar(planned, ink.pencil)}
        {actual === null ? null : bar(actual, over ? ink.late : ink.cue)}
        <Say as="small" shade={over ? 'late' : 'pencil'}>
          {words}
        </Say>
      </View>
    </TimeRow>
  );
}

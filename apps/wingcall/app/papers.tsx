import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { Icon } from '@foundry/icons';
import type { Paper } from '../src/domain/milestone.ts';
import { sharePaper } from '../src/services/files.ts';
import { paperShared } from '../src/state/act.ts';
import { useStore } from '../src/state/store.ts';
import { PAPERS } from '../src/strings.ts';
import { tell, useAlone } from '../src/ui/ask.ts';
import { CueButton, Flag, PlainButton } from '../src/ui/controls.tsx';
import { useH24, useInk } from '../src/ui/look.ts';
import { Page } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';
import { Gone } from '../src/views/Gone.tsx';

/** A small sheet with lines where the text will be: centered for the seats, in columns for backstage. */
function Sheet({ columns, count }: { columns: boolean; count: number }) {
  const ink = useInk();
  const lines = Array.from({ length: Math.min(9, Math.max(3, count)) }, (_, i) => i);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: 84,
        height: 112,
        padding: 9,
        gap: 5,
        borderWidth: 1,
        borderColor: ink.pencil,
        backgroundColor: ink.sheet,
        alignItems: columns ? 'stretch' : 'center',
      }}
    >
      <View style={{ height: 5, width: '62%', backgroundColor: ink.cue }} />
      {lines.map((i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            gap: 4,
            width: columns ? '100%' : `${70 - (i % 3) * 12}%`,
          }}
        >
          {columns ? <View style={{ height: 3, width: 14, backgroundColor: ink.pencil }} /> : null}
          <View style={{ height: 3, flex: 1, backgroundColor: ink.line }} />
          {columns ? <View style={{ height: 3, width: 12, backgroundColor: ink.line }} /> : null}
        </View>
      ))}
    </View>
  );
}

export default function Papers() {
  const ink = useInk();
  const h24 = useH24();
  const track = useTrack();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { recitals, house } = useStore();
  const [busy, alone] = useAlone();
  const recital = recitals.find((r) => r.id === id);
  if (!recital) return <Gone />;
  const share = (paper: Paper | 'call-text') => (): void =>
    alone(async () => {
      if (!(await sharePaper(recital, house, paper, h24))) return tell(PAPERS.failed);
      track('feature_used', { feature: `paper_${paper}` });
      if (paper !== 'call-text') paperShared(recital, paper);
    });
  const count = recital.items.length;
  const big = (
    columns: boolean,
    [title, about]: readonly [string, string],
    paper: Paper,
    main: boolean,
  ) => (
    <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
      <Sheet columns={columns} count={count} />
      <View style={{ flex: 1, gap: 8, alignItems: 'flex-start' }}>
        <Say as="head" accessibilityRole="header">
          {title}
        </Say>
        <Say as="small" shade="pencil">
          {about}
        </Say>
        {main ? (
          <CueButton
            label={PAPERS.sharePdf}
            spoken={`${PAPERS.sharePdf}: ${title}`}
            icon="share"
            off={busy}
            onPress={share(paper)}
          />
        ) : (
          <PlainButton
            label={PAPERS.sharePdf}
            spoken={`${PAPERS.sharePdf}: ${title}`}
            icon="share"
            off={busy}
            onPress={share(paper)}
          />
        )}
      </View>
    </View>
  );
  const small = (
    icon: 'message' | 'clock' | 'exportTable',
    [title, about]: readonly [string, string],
    label: string,
    paper: Paper | 'call-text',
  ) => (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        alignItems: 'center',
        paddingVertical: 10,
        borderTopWidth: 1,
        borderColor: ink.line,
      }}
    >
      <Icon name={icon} size={24} color={ink.pencil} />
      <View style={{ flex: 1, minWidth: 140 }}>
        <Say as="key">{title}</Say>
        <Say as="small" shade="pencil">
          {about}
        </Say>
      </View>
      <PlainButton
        label={label}
        spoken={`${label}: ${title}`}
        icon="share"
        off={busy}
        onPress={share(paper)}
      />
    </View>
  );
  return (
    <Page>
      {big(false, PAPERS.programme, 'programme', true)}
      {big(true, PAPERS.callSheet, 'call-sheet', false)}
      <View>
        {small('message', PAPERS.text, PAPERS.shareText, 'text')}
        {small('clock', PAPERS.callText, PAPERS.shareText, 'call-text')}
        {small('exportTable', PAPERS.csv, PAPERS.shareTable, 'csv')}
      </View>
      <Flag icon="privacy" shade="pencil" words={PAPERS.names} />
    </Page>
  );
}

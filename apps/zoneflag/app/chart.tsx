import { useState } from 'react';
import { Alert, Share, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { useKept } from '../src/keep/store.ts';
import { sendChart, sendView } from '../src/phone/send.ts';
import { Cloth } from '../src/ui/Flag.tsx';
import { useLook } from '../src/ui/look.ts';
import { MainButton, Row, SideButton } from '../src/ui/press.tsx';
import { Blank, Group, Sheet } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { useToday } from '../src/ui/useToday.ts';
import { chartText, doorChart } from '../src/yard/chart.ts';
import { many } from '../src/yard/say.ts';

/** Ink on paper, by day and by night: this is what comes out of the printer. */
const PAPER = '#FFFFFF';
const INK = '#14110C';
const GREY = '#4A4A46';

export const notSent = (): void =>
  Alert.alert(
    'Not shared',
    'The phone could not make or share the file. Make some room and try again.',
  );

export default function DoorChart() {
  const look = useLook();
  const today = useToday();
  const track = useTrack();
  const { yard, settings } = useKept();
  const [busy, setBusy] = useState(false);
  const { rows, parts } = doorChart(yard, settings.system);

  const run = async (feature: 'chart_pdf' | 'view_pdf', work: () => Promise<boolean>) => {
    setBusy(true);
    const sent = await work();
    setBusy(false);
    if (sent) track('feature_used', { feature });
    else notSent();
  };
  const asText = (): void => {
    Share.share({ message: chartText(yard, settings.system, today) }).then(
      ({ action }) => {
        if (action === Share.sharedAction) track('feature_used', { feature: 'chart_text' });
      },
      () => notSent(),
    );
  };
  if (rows.length === 0 && parts.length === 0) {
    return (
      <Sheet>
        <Blank
          icon="document"
          title="Nothing to print yet"
          hint="Walk a station. The sheet for the controller door writes itself."
        >
          <MainButton icon="home" label="To the yard" onPress={() => router.back()} />
        </Blank>
      </Sheet>
    );
  }
  return (
    <Sheet
      foot={
        <MainButton
          icon="print"
          label="Share PDF"
          say="Share the door chart as a PDF, one page"
          off={busy}
          onPress={() => void run('chart_pdf', sendChart)}
        />
      }
    >
      <View
        style={{
          backgroundColor: PAPER,
          padding: 18,
          gap: 12,
          borderWidth: 1,
          borderColor: look.line,
        }}
      >
        <Type cut="title" style={{ color: INK }}>
          Sprinkler stations
        </Type>
        {rows.map((r) => (
          <View
            key={r.no}
            accessible
            accessibilityLabel={`Station ${r.no}. ${[r.name, r.waters, r.heads, r.runtime].filter((w) => w !== '').join('. ')}`}
            style={{
              flexDirection: 'row',
              gap: 12,
              borderTopWidth: 1,
              borderColor: '#B9B9B2',
              paddingTop: 10,
            }}
          >
            <Cloth no={r.no} size={34} />
            <View style={{ flex: 1 }}>
              <Type cut="strong" style={{ color: INK }}>
                {r.name || 'No name yet'}
              </Type>
              {r.waters === '' ? null : <Type style={{ color: INK }}>{r.waters}</Type>}
              <Type cut="small" style={{ color: GREY }}>
                {[r.heads, r.runtime].filter((w) => w !== '').join(', ')}
              </Type>
            </View>
          </View>
        ))}
        {parts.map((p, i) => (
          <View
            key={`${p.title}${i}`}
            style={{ borderTopWidth: 1, borderColor: '#B9B9B2', paddingTop: 8 }}
          >
            <Type cut="strong" style={{ color: INK }}>
              {p.title}
            </Type>
            <Type cut="small" style={{ color: GREY }}>
              {[p.serves, p.where].filter((w) => w !== '').join(': ')}
            </Type>
          </View>
        ))}
      </View>
      <SideButton icon="message" label="Share text" off={busy} onPress={asText} />
      <Group name="Pictures with their flags">
        {yard.views.map((v) => (
          <Row
            key={v.id}
            lead={
              <Icon name={v.picture === null ? 'sketch' : 'photo'} size={22} color={look.press} />
            }
            title={v.name}
            under={`${many(yard.heads.filter((h) => h.at.view === v.id).length, 'flag')}, one page`}
            say={`Share ${v.name} as a PDF`}
            onPress={busy ? undefined : () => void run('view_pdf', () => sendView(v))}
            end={
              <View style={{ paddingEnd: 14 }}>
                <Icon name="share" size={18} color={look.press} />
              </View>
            }
          />
        ))}
      </Group>
    </Sheet>
  );
}

import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTrack } from '@foundry/telemetry';
import { compare, typicalCount, type Job } from '../src/core/job.ts';
import { writeMoney } from '../src/core/money.ts';
import { pieceNames, sheetRows, TOPS } from '../src/core/sheet.ts';
import { setStage } from '../src/shop/acts.ts';
import { shareCsv, sharePdf, shareText } from '../src/shop/papers.ts';
import { tell } from '../src/ui/ask.ts';
import { LyingRoll } from '../src/ui/ClothPicture.tsx';
import { ChalkButton, TapeButton } from '../src/ui/Controls.tsx';
import { EmptyRoll } from '../src/ui/EmptyRoll.tsx';
import { useColors } from '../src/ui/looks.ts';
import { Heading, Print, Reading } from '../src/ui/Print.tsx';
import { Block, Notice, Sheet } from '../src/ui/Sheet.tsx';
import { withJob } from '../src/ui/withJob.tsx';
import { CLOTH, DO, ROLL, SHEET, TELL, WORKSHEET } from '../src/words.ts';

function CutSheet({ job }: { job: Job }) {
  const colors = useColors();
  const track = useTrack();
  const [busy, setBusy] = useState(false);
  const [room, setRoom] = useState(0);
  const { chosen } = compare(job);
  const pieces = useMemo(() => pieceNames(job), [job]);
  const rows = useMemo(() => (chosen.ok ? sheetRows(job, chosen) : []), [job, chosen]);
  if (!chosen.ok || chosen.order === 0)
    return (
      <Sheet>
        <Block last>
          <EmptyRoll icon="refuse" words={[WORKSHEET.stuck, WORKSHEET.stuckHelp]} />
        </Block>
      </Sheet>
    );
  const send =
    (feature: 'sheet_pdf' | 'sheet_text' | 'pieces_csv', by: (job: Job) => Promise<boolean>) =>
    () => {
      if (busy) return;
      setBusy(true);
      void by(job)
        .then((done) => {
          if (done) track('feature_used', { feature });
          else if (feature !== 'sheet_text') tell(TELL.notShared);
        })
        .finally(() => setBusy(false));
    };
  const typical = typicalCount(job);
  const { price } = job.fabric;
  return (
    <Sheet
      foot={
        <TapeButton
          label={DO.sharePdf}
          icon="share"
          off={busy}
          onPress={send('sheet_pdf', sharePdf)}
        />
      }
    >
      <Block>
        <Reading grains={chosen.order} ruler={job.ruler} of="order" size={40} />
        {price && chosen.cost !== null ? (
          <Print>
            {SHEET.cost(
              writeMoney(chosen.cost, price.currency),
              writeMoney(price.minor, price.currency),
              price.per === 'yard' ? CLOTH.yard : CLOTH.metre,
            )}
          </Print>
        ) : null}
        {typical > 0 ? (
          <Notice icon="warning" tone="stop">
            {WORKSHEET.typical(typical)}
          </Notice>
        ) : null}
        <View onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
          <LyingRoll job={job} estimate={chosen} pieces={pieces} width={room} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
          <ChalkButton
            label={DO.shareText}
            icon="message"
            off={busy}
            onPress={send('sheet_text', shareText)}
          />
          <ChalkButton
            label={DO.shareCsv}
            icon="exportTable"
            off={busy}
            onPress={send('pieces_csv', shareCsv)}
          />
          {job.stage === 'draft' ? (
            <ChalkButton
              label={DO.markQuoted}
              icon="check"
              onPress={() => {
                if (setStage(job.id, 'quoted')) track('feature_used', { feature: 'stage_quoted' });
              }}
            />
          ) : null}
        </View>
      </Block>
      {rows.length > 0 ? (
        <Block>
          <Heading>{SHEET.order}</Heading>
          <Print as="fine" tone="chalk">
            {TOPS[chosen.run]}
          </Print>
          <View>
            {rows.map((r) => (
              <View
                key={r.number}
                accessible
                accessibilityLabel={`${SHEET.number} ${r.number}, ${r.name}, ${r.size}, ${ROLL.at(r.start, r.left)}, ${r.note}`}
                style={{
                  flexDirection: 'row',
                  gap: 12,
                  paddingVertical: 9,
                  borderTopWidth: 1,
                  borderColor: colors.line,
                }}
              >
                <View style={{ minWidth: 34, alignItems: 'center' }}>
                  <Print as="section">{String(r.number)}</Print>
                </View>
                <View style={{ flex: 1 }}>
                  <Print as="name">{`${r.name}, ${r.size}`}</Print>
                  <Print as="fine" tone="chalk">
                    {ROLL.at(r.start, r.left)}
                  </Print>
                  {r.note ? <Print as="fine">{r.note}</Print> : null}
                </View>
              </View>
            ))}
          </View>
        </Block>
      ) : null}
      <Block last>
        <Notice icon="info">{SHEET.honest}</Notice>
      </Block>
    </Sheet>
  );
}
export default withJob(CutSheet);

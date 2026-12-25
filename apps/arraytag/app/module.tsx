import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { MiniRoof } from '../src/board/MiniRoof.tsx';
import { SerialEntry } from '../src/board/SerialEntry.tsx';
import { StringMark } from '../src/board/StringMark.tsx';
import { change, keepNote } from '../src/keep/change.ts';
import { useJob } from '../src/keep/roofs.ts';
import { moduleAt, whereIn } from '../src/model/board.ts';
import { checkJob } from '../src/model/checks.ts';
import { sayDay } from '../src/model/days.ts';
import { clearSerial, markOkay, placeSerial, takeSwapBack } from '../src/model/job.ts';
import { MOST } from '../src/model/types.ts';
import { checkLine, group, inRow, REASON } from '../src/model/words.ts';
import { sure } from '../src/ui/ask.ts';
import { Button, Field, IconButton, Line } from '../src/ui/controls.tsx';
import { landed } from '../src/ui/feel.ts';
import { Gone } from '../src/ui/Gone.tsx';
import { useColors } from '../src/ui/look.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { T } from '../src/ui/T.tsx';
import { useKeepOnLeave } from '../src/ui/useLeave.ts';

export default function ModulePage() {
  const p = useColors();
  const { id, at } = useLocalSearchParams<{ id: string; at: string }>();
  const job = useJob(id);
  const here = job === undefined ? null : moduleAt(job, at);
  const [correcting, setCorrecting] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  // Only what was typed on this page: the same module may be open further down, with an older note.
  useKeepOnLeave(() => {
    if (draft !== null) keepNote(id, at, draft);
  });
  if (job === undefined || here === null) return <Gone />;

  const { face, place, spot } = here;
  const on = whereIn(job, at);
  const found = checkJob(job).filter((c) => 'key' in c && c.key === at && c.kind !== 'empty');
  const empty = spot.serial === '';
  const note = draft ?? spot.note;

  return (
    <Page>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
        <MiniRoof face={face} box={110} at={at} />
        <View style={{ flex: 1, gap: 4 }}>
          <T as="head">{face.name}</T>
          <T>{inRow(place)}</T>
          {on === null ? null : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <StringMark look={on.strand.look} />
              <T as="strong">{`String ${on.strand.label}, position ${on.pos}`}</T>
            </View>
          )}
        </View>
      </View>
      {empty ? null : (
        <T as="serial" selectable accessibilityLabel={`Serial ${[...spot.serial].join(' ')}`}>
          {group(spot.serial)}
        </T>
      )}
      {found.map((c) => {
        const [title, detail] = checkLine(job, c);
        return <Line key={c.kind} icon="warning" tone="warn" title={title} detail={detail} />;
      })}
      {found.some((c) => c.kind === 'odd') ? (
        <Button
          icon="check"
          label="It is right"
          spoken="The serial is right as it is"
          onPress={() => change(job.id, (j, now) => markOkay(j, face.id, place, now))}
        />
      ) : null}
      {empty || correcting ? (
        <SerialEntry
          job={job}
          face={face}
          place={place}
          again={0}
          verb="Save"
          wrong={empty ? null : spot.serial}
          onShow={(key) => router.push({ pathname: '/module', params: { id: job.id, at: key } })}
          onSerial={(serial) => {
            if (!change(job.id, (j, now) => placeSerial(j, face.id, place, serial, now)))
              return false;
            landed();
            setCorrecting(false);
            return true;
          }}
        />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button
            look="main"
            icon="swap"
            label="Swap module"
            onPress={() => router.push({ pathname: '/swap', params: { id: job.id, at } })}
          />
          <Button icon="edit" label="Correct serial" onPress={() => setCorrecting(true)} />
          {spot.swaps.length > 0 ? null : (
            <Button
              look="risk"
              icon="erase"
              label="Clear"
              spoken="Clear the serial from this place"
              onPress={() =>
                sure(
                  'Clear this serial?',
                  `${group(spot.serial)} is taken off the map.`,
                  'Clear',
                  () => change(job.id, (j, now) => clearSerial(j, face.id, place, now)),
                )
              }
            />
          )}
        </View>
      )}
      <Field label="Note" value={note} onChangeText={setDraft} maxLength={MOST.note} multiline />
      {note.trim() === spot.note ? null : (
        <Button icon="check" label="Save note" onPress={() => keepNote(job.id, at, note)} />
      )}
      {spot.swaps.length === 0 ? null : (
        <Part title="Replaced">
          {[...spot.swaps].reverse().map((s, i) => (
            <Line
              key={`${s.old}-${i}`}
              lead={<Icon name="history" size={22} color={p.ink} />}
              title={group(s.old)}
              detail={[sayDay(s.day), REASON[s.reason], s.note].filter((t) => t !== '').join(' · ')}
              end={
                i > 0 ? null : (
                  <IconButton
                    icon="undo"
                    label="Take this swap back"
                    onPress={() =>
                      sure(
                        'Take the swap back?',
                        `${group(s.old)} is on the roof again.`,
                        'Take back',
                        () => change(job.id, (j, now) => takeSwapBack(j, face.id, place, now)),
                      )
                    }
                  />
                )
              }
            />
          ))}
        </Part>
      )}
    </Page>
  );
}

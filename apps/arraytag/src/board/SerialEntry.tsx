import { useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { keyOf } from '../model/board.ts';
import { judge, type Verdict } from '../model/label.ts';
import { stem } from '../model/pattern.ts';
import { MOST, type Face, type Job, type Place } from '../model/types.ts';
import { doubtLine, group, UNREADABLE } from '../model/words.ts';
import { Button, Field, IconButton } from '../ui/controls.tsx';
import { heldBack } from '../ui/feel.ts';
import { useColors } from '../ui/look.ts';
import { T } from '../ui/T.tsx';
import { useCount } from '../ui/useCount.ts';
import { Scanner } from './Scanner.tsx';

/**
 * Scans or types one serial for a place. What looks right goes straight through. A repeated or odd one waits for an answer.
 * What cannot be a serial is named and dropped.
 */
export function SerialEntry({
  job,
  face,
  place,
  again,
  verb,
  onSerial,
  onShow,
}: {
  readonly job: Job;
  readonly face: Face;
  readonly place: Place;
  readonly again: number;
  /** What the button does with a typed serial. */
  readonly verb: string;
  /** False when it could not be written, and then what was typed stays. */
  readonly onSerial: (serial: string) => boolean;
  /** Leads to the place that already has this serial. */
  readonly onShow: ((key: string) => void) | null;
}) {
  const p = useColors();
  const count = useCount();
  const [camera, setCamera] = useState(false);
  /** Null until somebody types: then the field offers the beginning that the neighbours share. */
  const [typed, setTyped] = useState<string | null>(null);
  const [verdict, setVerdict] = useState<{ readonly at: string; readonly is: Verdict } | null>(
    null,
  );
  const start = stem(face, place);
  const here = keyOf(face.id, place);
  // An answer that is still open belongs to the place it was asked about.
  const open = verdict?.at === here ? verdict.is : null;

  const take = (serial: string): void => {
    if (!onSerial(serial)) return;
    setVerdict(null);
    setTyped(null);
  };
  const meet = (raw: string, type?: string): void => {
    const is = judge(job, face.id, place, raw, type);
    if (is.kind === 'take') return take(is.serial);
    heldBack();
    setVerdict({ at: here, is });
    const line = is.kind === 'ask' ? doubtLine(job, is.why) : UNREADABLE[is.why];
    AccessibilityInfo.announceForAccessibility(line);
  };

  const asking = open?.kind === 'ask' ? open : null;
  const twin = asking?.why.kind === 'twin' ? asking.why.key : null;
  // The strip stays while a question is open. Taking it away would forget which label was seen, and ask again at once.
  const strip = camera ? (
    <Scanner
      paused={asking !== null}
      again={again}
      onCode={meet}
      onClose={() => setCamera(false)}
    />
  ) : null;

  if (asking !== null)
    return (
      <View style={{ gap: 10 }}>
        {strip}
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Icon name="warning" size={26} color={p.warn} />
          <View style={{ flex: 1 }}>
            <T as="code">{group(asking.serial)}</T>
            <T as="strong" tone="warn">
              {doubtLine(job, asking.why)}
            </T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button
            look="main"
            icon="close"
            label="Leave out"
            spoken="Leave this serial out"
            onPress={() => setVerdict(null)}
          />
          {twin === null || onShow === null ? null : (
            <Button icon="reveal" label="Show it" onPress={() => onShow(twin)} />
          )}
          <Button icon="check" label="Use anyway" onPress={() => take(asking.serial)} />
        </View>
      </View>
    );
  return (
    <View style={{ gap: 10 }}>
      {strip}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field
            code
            label="Serial"
            value={typed ?? start}
            maxLength={MOST.serial * 2}
            returnKeyType="done"
            submitBehavior="submit"
            onChangeText={(t) => {
              setTyped(t);
              setVerdict(null);
            }}
            onSubmitEditing={() => meet(typed ?? start)}
          />
        </View>
        {camera ? null : (
          <IconButton
            icon="barcode"
            label="Scan with camera"
            onPress={() => {
              count('camera_on');
              setCamera(true);
            }}
          />
        )}
        <Button look="main" icon="check" label={verb} onPress={() => meet(typed ?? start)} />
      </View>
      {open?.kind === 'refuse' ? (
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Icon name="info" size={18} color={p.warn} />
          <T as="small" tone="warn" style={{ flex: 1 }}>
            {UNREADABLE[open.why]}
          </T>
        </View>
      ) : null}
    </View>
  );
}

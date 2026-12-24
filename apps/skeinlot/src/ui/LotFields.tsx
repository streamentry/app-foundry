import { useState } from 'react';
import { LIMITS } from '../domain/check.ts';
import { readMeasure } from '../domain/measure.ts';
import { tenthsForGrams } from '../domain/stash.ts';
import type { Shade, Tenths } from '../domain/types.ts';
import { LOT, YARN } from '../strings.ts';
import { Field } from './Field.tsx';
import { Toggle } from './press.tsx';
import { SkeinPicker } from './SkeinPicker.tsx';

export type LotDraft = {
  readonly dyeLot: string;
  readonly lost: boolean;
  readonly onHand: Tenths | null;
};

/** A lot has a number from its label, or the owner says that the label is lost. Leaving it empty is not an answer. */
export const lotIsNamed = (d: LotDraft): boolean => d.lost || d.dyeLot.trim() !== '';
export const dyeLotOf = (d: LotDraft): string => (d.lost ? '' : d.dyeLot.trim());

export function LotFields({
  draft,
  onChange,
  shade,
  gramsPerSkein,
  needed,
}: {
  draft: LotDraft;
  onChange: (draft: LotDraft) => void;
  shade: Shade | null;
  /** With the weight of a full skein, a leftover ball can be put on the scale instead. */
  gramsPerSkein: number | null;
  /** The page cannot be saved without a lot, so a missing one is said on the field. */
  needed: boolean;
}) {
  const [grams, setGrams] = useState('');
  const weigh = (text: string): void => {
    setGrams(text);
    const read = readMeasure(text);
    if (typeof read === 'number')
      onChange({ ...draft, onHand: tenthsForGrams(read, gramsPerSkein) });
  };
  return (
    <>
      {draft.lost ? null : (
        <Field
          label={LOT.dyeLot}
          placeholder={LOT.dyeLotHint}
          value={draft.dyeLot}
          onChangeText={(dyeLot) => onChange({ ...draft, dyeLot })}
          hint={needed && !lotIsNamed(draft) ? LOT.unnamed : null}
          maxLength={LIMITS.label}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      )}
      <Toggle
        icon="tag"
        label={LOT.lost}
        note={draft.lost ? LOT.lostNote : undefined}
        on={draft.lost}
        onChange={(lost) => onChange({ ...draft, lost })}
      />
      <SkeinPicker
        label={LOT.onHand}
        shade={shade}
        value={draft.onHand}
        onChange={(onHand) => {
          setGrams('');
          onChange({ ...draft, onHand });
        }}
      />
      {gramsPerSkein === null ? null : (
        <Field
          label={LOT.weight}
          value={grams}
          onChangeText={weigh}
          hint={LOT.weightNote(gramsPerSkein)}
          problem={readMeasure(grams) === undefined ? YARN.badMeasure : null}
          keyboardType="decimal-pad"
          maxLength={7}
        />
      )}
    </>
  );
}

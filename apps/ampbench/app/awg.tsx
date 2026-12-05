import { useMemo, useState } from 'react';
import { solveAwg } from '../src/domain/index.ts';
import { Body, Field, QuickPicks, Screen } from '../src/ui/components';
import { ResultPanel, SavedNotice, SaveButton } from '../src/ui/ResultPanel';

const COMMON_SIZES = ['14', '12', '10', '8', '6', '4', '2', '1', '1/0', '2/0', '3/0', '4/0', '250', '500', '750', '1000'] as const;

export default function AwgScreen() {
  const [size, setSize] = useState('');
  const result = useMemo(() => solveAwg(size), [size]);
  const error = result.status === 'invalid' ? result.fieldErrors.size : null;
  return (
    <Screen footer={<SaveButton result={result} />}>
      <SavedNotice />
      <Body muted>AWG sizes run 4/0 to 40. Sizes from 250 to 1000 are kcmil. Diameter and circular mils come from the geometric formula, not a table.</Body>
      <Field
        label="Conductor size"
        value={size}
        onChangeText={setSize}
        error={error}
        autoCapitalize="none"
        placeholder="e.g. 12, 4/0 or 250"
        help="AWG number, 1/0 to 4/0, or kcmil."
        maxLength={14}
      />
      <QuickPicks label="Size" options={COMMON_SIZES} onPick={setSize} />
      <ResultPanel result={result} />
    </Screen>
  );
}

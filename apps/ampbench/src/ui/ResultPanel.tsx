import { router } from 'expo-router';
import type { CalcResult } from '../domain/index.ts';
import { useDraft } from '../state/AppState';
import { Banner, Body, Button } from './components';
import { CalculationView } from './results';

/** What sits under a calculator's inputs: a prompt, a problem, or the worked result. */
export function ResultPanel({ result }: { result: CalcResult }) {
  if (result.status === 'incomplete') return <Body muted>{result.message}</Body>;
  if (result.status === 'invalid') return <Banner tone="error" text={result.message} />;
  return <CalculationView calculation={result.calculation} />;
}

/** Footer button that hands the current result to the save sheet. Disabled until there is a result. */
export function SaveButton({ result }: { result: CalcResult }) {
  const { setDraft, setNotice } = useDraft();
  const ready = result.status === 'ok';
  return (
    <Button
      label="Save to a job sheet"
      disabled={!ready}
      hint={ready ? 'Keeps this calculation, with its working, on a job sheet' : 'Enter values to get a result first'}
      onPress={() => {
        if (result.status !== 'ok') return;
        setNotice(null);
        setDraft(result.calculation);
        router.push('/save');
      }}
    />
  );
}

/** The confirmation shown after a save, until dismissed. */
export function SavedNotice() {
  const { notice, setNotice } = useDraft();
  return notice ? <Banner text={notice} onDismiss={() => setNotice(null)} /> : null;
}

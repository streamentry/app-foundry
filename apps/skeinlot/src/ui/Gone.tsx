import { router } from 'expo-router';
import { DO, GONE } from '../strings.ts';
import { Blank } from './Blank.tsx';
import { Page } from './Page.tsx';
import { MainButton } from './press.tsx';

/** What was to be shown has been deleted, or a nudge pointed at something old. */
export function Gone() {
  return (
    <Page>
      <Blank words={GONE}>
        <MainButton
          label={DO.goBack}
          icon="undo"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </Blank>
    </Page>
  );
}

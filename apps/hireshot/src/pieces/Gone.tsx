import { router } from 'expo-router';
import { MainButton } from './Buttons.tsx';
import { Notice } from './Notice.tsx';
import { Page } from './Page.tsx';

/** The page belongs to a hire, a view or a step that is not there any more. */
export function Gone() {
  return (
    <Page>
      <Notice
        icon="photo"
        title="Nothing to show here"
        hint="This part of the hire is finished or was deleted."
      >
        <MainButton label="All hires" icon="list" onPress={() => router.dismissTo('/')} />
      </Notice>
    </Page>
  );
}

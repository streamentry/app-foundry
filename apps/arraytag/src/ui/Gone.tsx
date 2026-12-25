import { router } from 'expo-router';
import { Button } from './controls.tsx';
import { Nothing, Page } from './Page.tsx';

/** A page about something that was deleted meanwhile. */
export const Gone = () => (
  <Page>
    <Nothing icon="empty" line="This is no longer here">
      <Button look="main" icon="home" label="All roofs" onPress={() => router.dismissTo('/')} />
    </Nothing>
  </Page>
);

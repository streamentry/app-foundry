import { router } from 'expo-router';
import { Page } from '../ui/Page.tsx';
import { PushButton } from '../ui/Press.tsx';
import { Empty } from './Empty.tsx';

/** For a page whose core or supplier was deleted in the meantime. */
export function Gone() {
  return (
    <Page>
      <Empty icon="void" line="Not here any more" />
      <PushButton label="To the board" icon="tag" onPress={() => router.dismissTo('/')} />
    </Page>
  );
}

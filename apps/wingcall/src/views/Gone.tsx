import { HOME, TITLES } from '../strings.ts';
import { Empty } from '../ui/Empty.tsx';
import { Page } from '../ui/Page.tsx';

/** The page of something that was deleted meanwhile. */
export const Gone = () => (
  <Page>
    <Empty icon="empty" title={TITLES.recital} body={HOME.gone} />
  </Page>
);

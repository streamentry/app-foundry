import { Inset, Page } from '../ui/Page.tsx';
import { Remark } from '../ui/Leader.tsx';
import { TICKET } from '../words.ts';

/** A page for a test that was deleted, or came from an old link. */
export const Gone = () => (
  <Page>
    <Inset top={24}>
      <Remark icon="info">{TICKET.gone}</Remark>
    </Inset>
  </Page>
);

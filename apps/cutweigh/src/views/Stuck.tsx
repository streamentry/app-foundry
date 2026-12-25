import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { open, useLedger } from '../state/ledger.ts';
import { EmptyBar } from '../ui/BlockBar.tsx';
import { Inset, Page } from '../ui/Page.tsx';
import { SlabButton } from '../ui/press.tsx';
import { Say } from '../ui/Say.tsx';
import { DO, STUCK } from '../words.ts';

/** The book was not opened. Nothing has been written, and nothing is while this page stands. */
export function Stuck() {
  const { top } = useSafeAreaInsets();
  const trouble = useLedger().trouble ?? 'storage';
  const [title, body] = STUCK[trouble];
  return (
    <Page
      counter={
        trouble === 'storage' ? (
          <SlabButton label={DO.retry} icon="undo" onPress={open} />
        ) : undefined
      }
    >
      <View style={{ paddingTop: top + 32, gap: 24 }}>
        <EmptyBar />
        <Inset gap={10}>
          <Say as="title" accessibilityRole="header">
            {title}
          </Say>
          <Say>{body}</Say>
        </Inset>
      </View>
    </Page>
  );
}

import { useCallback, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useReviewAtRest } from '@foundry/review-request';
import { useKept } from '../src/state/keep.ts';
import { review } from '../src/state/review.ts';
import { SPOKEN } from '../src/strings.ts';
import { useInk } from '../src/ui/look.ts';
import { IconButton } from '../src/ui/press.tsx';
import { Masthead, VIEWS, type View3 } from '../src/views/Masthead.tsx';
import { Projects } from '../src/views/Projects.tsx';
import { Shelf } from '../src/views/Shelf.tsx';
import { ToBuy } from '../src/views/ToBuy.tsx';

export default function FrontPage() {
  const ink = useInk();
  const { stash } = useKept();
  const params = useLocalSearchParams<{ view?: string }>();
  const view = VIEWS.find((v) => v === params.view) ?? 'shelf';
  const [searching, setSearching] = useState(false);
  const [typed, setTyped] = useState('');
  const [place, setPlace] = useState<string | null>(null);
  const turn = useCallback((to: View3) => router.setParams({ view: to }), []);

  useReviewAtRest(review);
  // Android: back leads from the other two to the shelf, and from there out of the app.
  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        if (view === 'shelf') return false;
        turn('shelf');
        return true;
      });
      return () => back.remove();
    }, [view, turn]),
  );

  const toggleSearch = (): void => {
    setSearching(!searching);
    setTyped('');
  };
  return (
    <View style={{ flex: 1, backgroundColor: ink.felt }}>
      <Masthead
        now={view}
        onTurn={turn}
        keys={
          view === 'shelf' && stash.yarns.length > 0 ? (
            <IconButton
              icon={searching ? 'close' : 'search'}
              label={searching ? SPOKEN.closeSearch : SPOKEN.search}
              onPress={toggleSearch}
            />
          ) : null
        }
      />
      {view === 'shelf' ? (
        <Shelf
          searching={searching}
          typed={typed}
          onType={setTyped}
          place={place}
          onPlace={setPlace}
        />
      ) : null}
      {view === 'projects' ? <Projects /> : null}
      {view === 'buy' ? <ToBuy onPlan={() => turn('projects')} /> : null}
    </View>
  );
}

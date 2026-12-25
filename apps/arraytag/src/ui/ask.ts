import { Alert } from 'react-native';
import { forPictures, store } from '../keep/roofs.ts';
import { count } from '../model/words.ts';
import { answerNudges } from '../phone/nudges.ts';

/** Asks before something that cannot be undone. */
export const sure = (title: string, body: string, yes: string, go: () => void): void =>
  Alert.alert(title, body, [
    { text: 'Cancel', style: 'cancel' },
    { text: yes, style: 'destructive', onPress: go },
  ]);

/** Goes on at once, unless a smaller face would take places off their strings. */
export function sureOfSize(wired: number, go: () => void): void {
  if (wired === 0) return go();
  sure('Make the face smaller?', `${count(wired, 'place')} on a string would go.`, 'Cut off', go);
}

let asking = false;
/** After the first finished task, until there is an answer. The system's own question follows only a yes. */
export function offerNudges(): void {
  const { memory, prefs } = store();
  if (forPictures || asking || memory.answer !== null) return;
  if (!prefs.gaps && !prefs.unsent && !prefs.copy) return;
  asking = true;
  const answer = (yes: boolean) => () => {
    asking = false;
    void answerNudges(yes);
  };
  Alert.alert(
    'Remind you when a roof is left half mapped?',
    'Every few days at most. Each kind has a switch in Settings.',
    [
      { text: 'No thanks', style: 'cancel', onPress: answer(false) },
      { text: 'Remind me', onPress: answer(true) },
    ],
    { cancelable: false },
  );
}

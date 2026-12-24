import { Alert } from 'react-native';
import { refreshNudge, requestNudgePermission } from './services/nudges.ts';
import { getSnapshot, setSettings } from './store.ts';

/**
 * Asked once, after the first lot is fully sent: by then the grower has seen what the log is for. Saying no leaves
 * every note off; each can be turned on later in Settings.
 */
export function askAboutNotes(): void {
  const { settings } = getSnapshot();
  if (settings.nudgeAsked) return;
  setSettings({ ...settings, nudgeAsked: true });
  const allow = async (): Promise<void> => {
    if (!(await requestNudgePermission())) return;
    const s = getSnapshot().settings;
    setSettings({ ...s, nudges: { ...s.nudges, unsent: true, bed: true, week: true } });
    refreshNudge();
  };
  Alert.alert(
    'A note when a lot is left waiting?',
    'At most one a day, about your own log. Change it in Settings.',
    [
      { text: 'Not now', style: 'cancel' },
      { text: 'Allow notes', onPress: () => void allow() },
    ],
  );
}

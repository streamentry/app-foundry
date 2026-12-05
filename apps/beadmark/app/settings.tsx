import { Banner, Screen } from '../src/ui/components';
import { AboutSection, ContinuitySection, RecordsSection, ReminderSection } from '../src/ui/settings-sections';
import { useTask } from '../src/ui/useTask';

export default function Settings() {
  const { message, clear, busy, run } = useTask();
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={clear} /> : null}
      <ContinuitySection busy={busy} run={run} />
      <ReminderSection busy={busy} run={run} />
      <RecordsSection busy={busy} run={run} />
      <AboutSection />
    </Screen>
  );
}

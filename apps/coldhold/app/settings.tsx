import { Banner, Screen } from '../src/ui/components';
import { AboutSection, DisplaySection, RecordsSection, RemindersSection } from '../src/ui/SettingsSections';
import { useRunner } from '../src/ui/useRunner.ts';

export default function Settings() {
  const { busy, message, setMessage, run } = useRunner();
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <DisplaySection run={run} />
      <RemindersSection run={run} busy={busy} />
      <RecordsSection run={run} busy={busy} />
      <AboutSection />
    </Screen>
  );
}

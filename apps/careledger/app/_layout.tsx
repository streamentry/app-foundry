import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useLedgerTheme } from '../src/ui/theme';

const sheet = (title: string) => ({ title, presentation: 'modal' as const });

export default function RootLayout() {
  const { p, dark } = useLedgerTheme();
  return (
    <TelemetryProvider>
      <AppStateProvider>
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: p.canvas },
            headerTintColor: p.accent,
            headerTitleStyle: { color: p.ink, fontWeight: '700' },
            contentStyle: { backgroundColor: p.canvas },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Bills' }} />
          <Stack.Screen name="bill/[id]" options={{ title: '' }} />
          <Stack.Screen name="expenses" options={{ title: 'Care expenses' }} />
          <Stack.Screen name="tasks" options={{ title: 'Tasks' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="bill-form" options={sheet('Bill')} />
          <Stack.Screen name="statement-form" options={sheet('Statement')} />
          <Stack.Screen name="payment-form" options={sheet('Payment')} />
          <Stack.Screen name="outcome-form" options={sheet('Appeal outcome')} />
          <Stack.Screen name="appeal-form" options={sheet('Appeal-by date')} />
          <Stack.Screen name="note-form" options={sheet('Note')} />
          <Stack.Screen name="void-form" options={sheet('Void')} />
          <Stack.Screen name="step-form" options={sheet('Checklist step')} />
          <Stack.Screen name="expense-form" options={sheet('Expense')} />
          <Stack.Screen name="task-form" options={sheet('Task')} />
          <Stack.Screen name="recipient-form" options={sheet('Name')} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}

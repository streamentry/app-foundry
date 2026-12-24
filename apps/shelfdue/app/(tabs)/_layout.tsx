import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { usePaint } from '../../src/ui/theme.ts';

/** Three views of one log: what to do this morning, what is on the shelf, what dates have cost. */
export default function TabsLayout() {
  const p = usePaint();
  const tab = (title: string, icon: IconName) => ({
    title,
    tabBarIcon: ({ focused }: { focused: boolean }) => (
      <Icon
        name={icon}
        size={24}
        color={focused ? p.ink : p.faded}
        weight={focused ? 'bold' : 'regular'}
      />
    ),
  });
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.ink,
        tabBarInactiveTintColor: p.faded,
        tabBarStyle: { backgroundColor: p.label, borderTopColor: p.rail, borderTopWidth: 2 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
        sceneStyle: { backgroundColor: p.steel },
      }}
    >
      <Tabs.Screen name="index" options={tab('Walk', 'today')} />
      <Tabs.Screen name="shelf" options={tab('Shelf', 'calendar')} />
      <Tabs.Screen name="losses" options={tab('Losses', 'trend')} />
    </Tabs>
  );
}

import { Tabs } from 'expo-router';
import { useTheme } from '../../src/theme';

export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: t.surface },
        headerTitleStyle: { color: t.ink, fontSize: 18 },
        headerTintColor: t.ink,
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.ink3,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.line },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Ask', headerTitle: 'Quran AI Assistant' }} />
      <Tabs.Screen name="search" options={{ title: 'Search', headerTitle: 'Search' }} />
      <Tabs.Screen name="lookup" options={{ title: 'Look up', headerTitle: 'Look up a verse' }} />
      <Tabs.Screen name="surahs" options={{ title: 'Surahs', headerTitle: 'Surahs' }} />
    </Tabs>
  );
}

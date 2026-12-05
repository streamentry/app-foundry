import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { useApp } from '../../state/AppState';
import { IconButton } from '../components';
import { Chip } from '../fields';
import { SERIF, space, useBinderTheme } from '../theme';

/** Serif page title with Settings on the end, and the child switcher under it. */
export function PageHeader({ title }: { title: string }) {
  const { p } = useBinderTheme();
  const { records, activeChild, setActiveChild } = useApp();
  return (
    <View style={styles.wrap}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{title}</Text>
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {records.children.length > 1 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Child" style={styles.chips}>
          {records.children.map((c) => <Chip key={c.id} icon="person" label={c.name} on={c.id === activeChild?.id} onPress={() => void setActiveChild(c.id)} />)}
        </View>
      ) : (
        <View accessible accessibilityLabel={`Binder for ${activeChild?.name ?? 'your child'}`} style={styles.single}>
          <Icon name="person" size={18} color={p.muted} />
          <Text style={[styles.name, { color: p.muted }]} numberOfLines={1}>{activeChild?.name ?? ''}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.m },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  title: { flex: 1, fontSize: 28, fontFamily: SERIF, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.xs },
  single: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  name: { fontSize: 15, fontWeight: '600' },
});

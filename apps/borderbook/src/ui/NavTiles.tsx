import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { MIN_TARGET, RADIUS, space, useBorderTheme } from './theme';

export interface Tile { readonly icon: IconName; readonly label: string; readonly hint: string; readonly onPress: () => void }

/** Ledger tabs under the band: Trips, Plan and Balances. Each is a symbol over a one-word label. */
export function NavTiles({ tiles }: { tiles: readonly Tile[] }) {
  const { p } = useBorderTheme();
  return (
    <View style={styles.row}>
      {tiles.map((t) => (
        <Pressable
          key={t.label}
          accessibilityRole="button"
          accessibilityLabel={t.label}
          accessibilityHint={t.hint}
          onPress={t.onPress}
          style={({ pressed }) => [styles.tile, { backgroundColor: pressed ? p.rule : p.well, borderColor: p.rule }]}
        >
          <Icon name={t.icon} size={24} color={p.accent} weight="semibold" />
          <Text style={[styles.text, { color: p.ink }]}>{t.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.l },
  tile: { flexGrow: 1, flexBasis: 90, minHeight: MIN_TARGET + 20, borderRadius: RADIUS.panel, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: space.s },
  text: { fontSize: 15, fontWeight: '700' },
});

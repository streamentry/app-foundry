import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { hapticSuccess } from './haptics';
import { dismissUndo, undoRemove, useStore } from './store';
import type { Tone } from './theme';
import { UNDO_MS } from './undo';

/** A snackbar offering to undo the last delete. Hides itself after UNDO_MS. */
export function UndoBar({ t }: { t: Tone }) {
  const { undo } = useStore();

  useEffect(() => {
    if (!undo) return;
    const id = setTimeout(dismissUndo, Math.max(0, UNDO_MS - (Date.now() - undo.at)));
    return () => clearTimeout(id);
  }, [undo]);

  if (!undo) return null;
  const message = undo.count === 1 ? 'Expense deleted' : `${undo.count} expenses deleted`;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{ backgroundColor: t.ink, borderRadius: 16, minHeight: 52, paddingLeft: 16, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 10 }}
    >
      <Icon name="delete" size={18} color={t.bg} />
      <Text style={{ flex: 1, color: t.bg, fontSize: 16, fontWeight: '600' }}>{message}</Text>
      <Pressable
        onPress={() => { hapticSuccess(); undoRemove(); }}
        accessibilityRole="button" accessibilityLabel="Undo delete"
        style={({ pressed }) => ({
          minHeight: 44, minWidth: 44, paddingHorizontal: 12, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 6,
          backgroundColor: pressed ? t.accent : 'transparent', opacity: pressed ? 0.9 : 1,
        })}
      >
        <Icon name="undo" size={18} color={t.bg} />
        <Text style={{ color: t.bg, fontSize: 16, fontWeight: '700' }}>Undo</Text>
      </Pressable>
    </View>
  );
}

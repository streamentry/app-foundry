import { useRef, useState } from 'react';
import { Animated, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { ACTION_LABELS, ROLE_LABELS, actionDisplay, type ActionItem } from '../../domain/index.ts';
import { dueWords } from '../../domain/due.ts';
import { IconButton } from '../components';
import { showDay } from '../format';
import { hapticSuccess } from '../haptics';
import { useReduceMotion } from '../motion';
import { StatusChip } from '../status';
import { actionTone, MIN_TARGET, ROW_MIN, space, useBinderTheme } from '../theme';

const STRIKE_MS = 120;

/**
 * One action item: a check target, the text, owner and due date, and a status chip. Checking it strikes the text through over
 * 120 ms (instantly with Reduce Motion), buzzes once, then saves. A second tap while saving does nothing.
 */
export function ActionRow({ item, today, context, onComplete, onDrop }: {
  item: ActionItem; today: string; context?: string; onComplete: (id: string) => Promise<void>; onDrop?: (id: string) => void;
}) {
  const { p } = useBinderTheme();
  const reduce = useReduceMotion();
  const strike = useRef(new Animated.Value(0)).current;
  const guard = useRef(false);
  const [striking, setStriking] = useState(false);
  const display = actionDisplay(item, today);
  const tone = actionTone(p, display, ACTION_LABELS[display]);
  const open = item.status === 'open';
  const dueText = open ? `${dueWords(item.dueOn, today)} (${showDay(item.dueOn)})` : `due ${showDay(item.dueOn)}`;
  const sub = `${ROLE_LABELS[item.ownerRole]} · ${dueText}${context ? ` · ${context}` : ''}`;

  const check = async () => {
    if (!open || guard.current) return;
    guard.current = true;
    try {
      if (!reduce) {
        setStriking(true);
        await new Promise<void>((resolve) => Animated.timing(strike, { toValue: 1, duration: STRIKE_MS, useNativeDriver: true }).start(() => resolve()));
      }
      await onComplete(item.id);
      hapticSuccess();
    } finally {
      setStriking(false);
      strike.setValue(0);
      guard.current = false;
    }
  };

  return (
    <View style={[styles.row, { borderBottomColor: p.rule }]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={open ? `Mark done: ${item.text}. ${dueWords(item.dueOn, today)}` : `${ACTION_LABELS[display]}: ${item.text}`}
        accessibilityState={{ checked: item.status === 'done', disabled: !open }}
        disabled={!open}
        onPress={() => void check()}
        style={styles.check}
      >
        <Icon name={item.status === 'done' ? 'done' : item.status === 'dropped' ? 'void' : 'todo'} size={26} color={item.status === 'done' ? p.done : open ? p.accent : p.closed} />
      </Pressable>
      <View style={styles.text}>
        <View>
          <Text style={[styles.title, { color: open ? p.ink : p.muted, textDecorationLine: open ? 'none' : 'line-through' }]} numberOfLines={2}>{item.text}</Text>
          {striking ? (
            <Animated.View
              pointerEvents="none"
              style={[styles.strike, { backgroundColor: p.ink, transformOrigin: I18nManager.isRTL ? 'right' : 'left', transform: [{ scaleX: strike }] }]}
            />
          ) : null}
        </View>
        <Text style={[styles.sub, { color: p.muted }]} numberOfLines={1}>{sub}</Text>
        <StatusChip tone={tone} />
      </View>
      {open && onDrop ? <IconButton icon="close" label={`Drop action: ${item.text}`} hint="Asks for a reason" onPress={() => onDrop(item.id)} well={false} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: ROW_MIN, flexDirection: 'row', alignItems: 'center', gap: space.s, paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  check: { width: MIN_TARGET, height: MIN_TARGET, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: space.xs },
  title: { fontSize: 17, fontWeight: '600' },
  sub: { fontSize: 14, lineHeight: 19 },
  strike: { position: 'absolute', start: 0, end: 0, top: '50%', height: 2 },
});

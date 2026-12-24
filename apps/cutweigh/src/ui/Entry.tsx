import { TextInput, View, type TextInputProps } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { Say } from './Say.tsx';
import { SIZE, useColors } from './look.ts';

/** A field cut into the paper: symbol, words, and under it what is wrong or what it comes to. */
export function Entry({
  icon,
  label,
  wrong,
  note,
  after,
  figures = false,
  ...input
}: Omit<TextInputProps, 'style' | 'accessibilityLabel'> & {
  icon: IconName;
  label: string;
  wrong?: string | null;
  note?: string | null;
  /** The unit or currency that belongs to the figure. */
  after?: string;
  figures?: boolean;
}) {
  const colors = useColors();
  const below = wrong ?? note;
  return (
    <View style={{ gap: 4 }}>
      <Say as="small" color="soft">
        {label}
      </Say>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          minHeight: SIZE.wet,
          borderRadius: SIZE.corner,
          backgroundColor: input.editable === false ? undefined : colors.sheet,
          borderBottomWidth: 2,
          borderBottomColor: wrong ? colors.ink : colors.soft,
        }}
      >
        <Icon name={icon} size={20} color={colors.soft} />
        <TextInput
          {...input}
          accessibilityLabel={after ? `${label}, ${after}` : label}
          accessibilityHint={below ?? undefined}
          keyboardType={figures ? 'decimal-pad' : 'default'}
          placeholderTextColor={colors.soft}
          selectionColor={colors.ink}
          style={{
            flex: 1,
            paddingVertical: 10,
            fontSize: figures ? 22 : 18,
            fontWeight: figures ? '700' : '400',
            fontVariant: ['tabular-nums'],
            color: colors.ink,
          }}
        />
        {after ? (
          <Say as="action" color="soft">
            {after}
          </Say>
        ) : null}
      </View>
      {below ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 6 }}>
          {wrong ? (
            <Icon name="warning" size={16} color={colors.ink} style={{ marginTop: 2 }} />
          ) : null}
          <Say as="small" color={wrong ? 'ink' : 'soft'} style={{ flex: 1 }}>
            {below}
          </Say>
        </View>
      ) : null}
    </View>
  );
}

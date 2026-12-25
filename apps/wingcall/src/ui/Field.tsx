import { TextInput, View, type TextInputProps } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { useInk } from './look.ts';
import { Say } from './Say.tsx';

export function Field({
  label,
  icon,
  trouble,
  hint,
  ...input
}: Omit<TextInputProps, 'style' | 'accessibilityLabel'> & {
  label: string;
  icon: IconName;
  trouble?: string | null;
  hint?: string;
}) {
  const ink = useInk();
  const under = trouble ?? hint;
  return (
    <View style={{ gap: 4 }}>
      <Say as="small" shade="pencil" accessible={false}>
        {label}
      </Say>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          borderRadius: 10,
          borderWidth: trouble ? 2 : 1,
          borderColor: trouble ? ink.late : ink.pencil,
          backgroundColor: ink.sheet,
        }}
      >
        <Icon name={icon} size={18} color={ink.pencil} />
        <TextInput
          {...input}
          accessibilityLabel={label}
          accessibilityHint={under}
          placeholderTextColor={ink.pencil}
          style={{ flex: 1, minHeight: 48, paddingVertical: 10, fontSize: 17, color: ink.ink }}
        />
      </View>
      {under ? (
        <Say as="small" shade={trouble ? 'late' : 'pencil'} accessibilityLiveRegion="polite">
          {under}
        </Say>
      ) : null}
    </View>
  );
}

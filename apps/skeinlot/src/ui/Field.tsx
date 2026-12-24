import { TextInput, View, type TextInputProps } from 'react-native';
import { PRINT, useInk } from './look.ts';
import { Words } from './Words.tsx';

/** One line to write on, with its label above. Below stands what is wrong, or what is still missing. */
export function Field({
  label,
  problem,
  hint,
  multiline = false,
  ...input
}: Omit<TextInputProps, 'style' | 'accessibilityLabel'> & {
  label: string;
  problem?: string | null;
  hint?: string | null;
}) {
  const ink = useInk();
  return (
    <View style={{ gap: 2 }}>
      <Words set="small" tone="soft">
        {label}
      </Words>
      <TextInput
        {...input}
        multiline={multiline}
        accessibilityLabel={label}
        accessibilityHint={problem ?? hint ?? undefined}
        placeholderTextColor={ink.soft}
        style={{
          minHeight: multiline ? 76 : 48,
          paddingVertical: 10,
          fontFamily: PRINT,
          fontSize: 18,
          color: ink.ink,
          textAlignVertical: multiline ? 'top' : 'center',
          borderBottomWidth: 1.5,
          borderBottomColor: problem ? ink.short : ink.soft,
        }}
      />
      {problem || hint ? (
        <Words set="small" tone={problem ? 'short' : 'soft'} accessibilityLiveRegion="polite">
          {problem || hint}
        </Words>
      ) : null}
    </View>
  );
}

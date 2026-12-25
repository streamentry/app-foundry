import { type ReactNode } from 'react';
import { Pressable, Switch, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { FINGER, ON_WELL, useLook } from './look.ts';
import { Type } from './Type.tsx';

type Press = {
  readonly icon: IconName;
  readonly onPress: () => void;
  readonly off?: boolean;
  /** Said by a screen reader in place of the short label. */
  readonly say?: string;
};

/** The one filled button of a page. */
export function MainButton({ icon, label, say, off, onPress }: Press & { label: string }) {
  const look = useLook();
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={say ?? label}
      accessibilityState={{ disabled: off === true }}
      style={({ pressed }) => ({
        minHeight: 54,
        borderRadius: 14,
        paddingVertical: 12,
        paddingHorizontal: 22,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: look.press,
        opacity: off ? 0.38 : pressed ? 0.8 : 1,
      })}
    >
      <Icon name={icon} size={21} color={look.onpress} weight="semibold" />
      <Type cut="strong" hue="onpress" style={{ fontSize: 17, flexShrink: 1 }}>
        {label}
      </Type>
    </Pressable>
  );
}

/** Everything else that carries a word: no fill, so that it never competes with the main button. */
export function SideButton({
  icon,
  label,
  say,
  off,
  onPress,
  hue = 'press',
}: Press & { label: string; hue?: 'press' | 'alarm' | 'ink' }) {
  const look = useLook();
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={say ?? label}
      accessibilityState={{ disabled: off === true }}
      style={({ pressed }) => ({
        minHeight: FINGER,
        borderRadius: 12,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        backgroundColor: pressed ? look.line : 'transparent',
        opacity: off ? 0.38 : 1,
      })}
    >
      <Icon name={icon} size={20} color={look[hue]} weight="semibold" />
      <Type cut="strong" hue={hue} style={{ flexShrink: 1 }}>
        {label}
      </Type>
    </Pressable>
  );
}

/** A symbol everybody knows, with a name for those who cannot see it. `onPicture` is for the dark ground of the yard. */
export function IconButton({
  icon,
  label,
  off,
  onPress,
  onPicture = false,
  hue = 'ink',
}: Press & { label: string; onPicture?: boolean; hue?: 'ink' | 'press' | 'alarm' }) {
  const look = useLook();
  const color = onPicture ? ON_WELL : look[hue];
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off === true }}
      style={({ pressed }) => ({
        width: FINGER,
        height: FINGER,
        borderRadius: FINGER / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? (onPicture ? '#FFFFFF33' : look.line) : 'transparent',
        opacity: off ? 0.35 : 1,
      })}
    >
      <Icon name={icon} size={22} color={color} weight="semibold" />
    </Pressable>
  );
}

/** One of a few answers. Chosen ones are filled and carry a check, so that color is not the only sign. */
export function PickChip({
  label,
  say,
  chosen,
  onPress,
  many = false,
  icon,
}: {
  label: string;
  say?: string;
  chosen: boolean;
  onPress: () => void;
  many?: boolean;
  icon?: IconName;
}) {
  const look = useLook();
  const ink = chosen ? look.onpress : look.ink;
  const mark = chosen ? 'check' : icon;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={many ? 'checkbox' : 'radio'}
      accessibilityLabel={say ?? label}
      accessibilityState={many ? { checked: chosen } : { selected: chosen }}
      style={({ pressed }) => ({
        minHeight: FINGER,
        minWidth: FINGER,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: chosen ? look.press : look.rim,
        backgroundColor: chosen ? look.press : pressed ? look.line : look.panel,
        paddingHorizontal: 13,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
      })}
    >
      {mark === undefined ? null : <Icon name={mark} size={16} color={ink} weight="semibold" />}
      <Type style={{ color: ink, fontWeight: '600', flexShrink: 1 }}>{label}</Type>
    </Pressable>
  );
}

export const Chips = ({ children, name }: { children: ReactNode; name: string }) => (
  <View
    accessibilityLabel={name}
    accessibilityRole="radiogroup"
    style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
  >
    {children}
  </View>
);

/** A line that leads somewhere or does something: symbol, up to two lines of words, and what stands at its end. */
export function Row({
  lead,
  title,
  under,
  hurt = false,
  say,
  onPress,
  end,
  style,
}: {
  lead: ReactNode;
  title: string;
  under?: string;
  /** The second line is about an open problem. */
  hurt?: boolean;
  say?: string;
  onPress?: () => void;
  end?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const look = useLook();
  const words = [title, under].filter((w) => w !== undefined && w !== '').join(', ');
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
      <Pressable
        onPress={onPress}
        disabled={onPress === undefined}
        accessible
        accessibilityRole={onPress === undefined ? 'text' : 'button'}
        accessibilityLabel={say ?? words}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: 60,
          paddingVertical: 9,
          paddingStart: 14,
          paddingEnd: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 13,
          backgroundColor: pressed ? look.line : 'transparent',
        })}
      >
        <View style={{ width: 34, alignItems: 'center' }}>{lead}</View>
        <View style={{ flex: 1, gap: 1 }}>
          <Type cut="strong">{title}</Type>
          {under === undefined || under === '' ? null : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              {hurt ? <Icon name="warning" size={13} color={look.alarm} weight="semibold" /> : null}
              <Type cut="small" hue={hurt ? 'alarm' : 'soft'} style={{ flexShrink: 1 }}>
                {under}
              </Type>
            </View>
          )}
        </View>
        {onPress !== undefined && end === undefined ? (
          <Icon name="chevronRight" size={15} color={look.rim} />
        ) : null}
      </Pressable>
      {end}
    </View>
  );
}

export function SwitchRow({
  icon,
  title,
  under,
  on,
  onChange,
}: {
  icon: IconName;
  title: string;
  under: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  const look = useLook();
  return (
    <Pressable
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityLabel={`${title}. ${under}`}
      accessibilityState={{ checked: on }}
      style={{
        minHeight: 60,
        paddingVertical: 9,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
      }}
    >
      <View style={{ width: 34, alignItems: 'center' }}>
        <Icon name={icon} size={21} color={look.press} />
      </View>
      <View style={{ flex: 1 }}>
        <Type cut="strong">{title}</Type>
        <Type cut="small" hue="soft">
          {under}
        </Type>
      </View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Switch
          value={on}
          trackColor={{ true: look.press, false: look.rim }}
          thumbColor={look.panel}
        />
      </View>
    </Pressable>
  );
}

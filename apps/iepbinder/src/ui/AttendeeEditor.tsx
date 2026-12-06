import { StyleSheet, Text, View } from 'react-native';
import { ROLES, ROLE_LABELS, type Attendee, type Role } from '../domain/index.ts';
import { Chip, Field } from './fields';
import { space, useBinderTheme } from './theme';

/** Who was there, by role: Role to name (null means not there; an empty name means there, unnamed). */
export type AttendeeState = Readonly<Record<Role, string | null>>;

export const NO_ATTENDEES: AttendeeState = { teacher: null, caseManager: null, therapist: null, administrator: null, other: null };

export function attendeeState(list: readonly Attendee[]): AttendeeState {
  return list.reduce<AttendeeState>((acc, a) => ({ ...acc, [a.role]: a.name }), NO_ATTENDEES);
}

export function attendeeList(state: AttendeeState): readonly Attendee[] {
  return ROLES.flatMap((role) => {
    const name = state[role];
    return name === null ? [] : [{ role, name }];
  });
}

/** Tap a role to add it, then optionally type a name. Names are optional by design. */
export function AttendeeEditor({ value, onChange }: { value: AttendeeState; onChange: (next: AttendeeState) => void }) {
  const { p } = useBinderTheme();
  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: p.ink }]}>Who was there</Text>
      <View style={styles.chips}>
        {ROLES.map((role) => (
          <Chip key={role} label={ROLE_LABELS[role]} icon={value[role] === null ? undefined : 'done'} on={value[role] !== null} onPress={() => onChange({ ...value, [role]: value[role] === null ? '' : null })} />
        ))}
      </View>
      {ROLES.filter((r) => value[r] !== null).map((role) => (
        <Field
          key={role}
          label={`${ROLE_LABELS[role]} name`}
          icon="person"
          value={value[role] ?? ''}
          onChangeText={(text) => onChange({ ...value, [role]: text })}
          maxLength={80}
          autoCapitalize="words"
          placeholder="Optional. A first name is enough"
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space.s },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.m },
});

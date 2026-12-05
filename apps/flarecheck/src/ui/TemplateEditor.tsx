import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  addItem, addSection, moveAt, moveItem, removeItem, removeSection, renameSection, setItemText,
} from '../domain/checklist.ts';
import type { ChecklistSection } from '../domain/types.ts';
import { Button } from './components';
import { hapticSelection } from './haptics';
import { MIN_TARGET, RADIUS, space, useFlareTheme } from './theme';

function TextAction({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  const text = label.startsWith('Remove') ? 'Remove' : label.includes(' up') ? 'Up' : 'Down';
  const { p } = useFlareTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.action, { opacity: disabled ? 0.4 : 1 }]}
    >
      <Text style={[styles.actionText, { color: p.accent }]}>{text}</Text>
    </Pressable>
  );
}

interface Props {
  readonly sections: readonly ChecklistSection[];
  readonly onChange: (sections: ChecklistSection[]) => void;
}

function SectionBlock({ section, index, count, sections, onChange }: Props & { section: ChecklistSection; index: number; count: number }) {
  const { p } = useFlareTheme();
  return (
    <View style={[styles.block, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <TextInput
        accessibilityLabel={`Section ${index + 1} title`}
        placeholder="Section title"
        placeholderTextColor={p.muted}
        value={section.title}
        onChangeText={(t) => onChange(renameSection(sections, index, t))}
        maxLength={80}
        style={[styles.sectionInput, { color: p.ink, borderColor: p.ink }]}
      />
      <View style={styles.actions}>
        <TextAction label={`Move section ${section.title || index + 1} up`} disabled={index === 0} onPress={() => { hapticSelection(); onChange(moveAt(sections, index, -1)); }} />
        <TextAction label={`Move section ${section.title || index + 1} down`} disabled={index === count - 1} onPress={() => { hapticSelection(); onChange(moveAt(sections, index, 1)); }} />
        <TextAction label={`Remove section ${section.title || index + 1}`} disabled={count === 1} onPress={() => onChange(removeSection(sections, index))} />
      </View>
      {section.items.map((item, i) => (
        <View key={item.id} style={[styles.item, { borderTopColor: p.rule }]}>
          <TextInput
            accessibilityLabel={`Item ${i + 1} in ${section.title || `section ${index + 1}`}`}
            placeholder="Item text"
            placeholderTextColor={p.muted}
            value={item.text}
            onChangeText={(t) => onChange(setItemText(sections, index, i, t))}
            multiline
            maxLength={200}
            style={[styles.itemInput, { color: p.ink, backgroundColor: p.well, borderColor: p.rule }]}
          />
          <View style={styles.actions}>
            <TextAction label={`Move item ${i + 1} up`} disabled={i === 0} onPress={() => { hapticSelection(); onChange(moveItem(sections, index, i, -1)); }} />
            <TextAction label={`Move item ${i + 1} down`} disabled={i === section.items.length - 1} onPress={() => { hapticSelection(); onChange(moveItem(sections, index, i, 1)); }} />
            <TextAction label={`Remove item ${i + 1}`} disabled={section.items.length === 1} onPress={() => onChange(removeItem(sections, index, i))} />
          </View>
        </View>
      ))}
      <Button kind="quiet" label="Add an item" onPress={() => onChange(addItem(sections, index))} />
    </View>
  );
}

/** Edits sections and items with explicit move and remove buttons, which work with a screen reader and with gloves. */
export function TemplateEditor({ sections, onChange }: Props) {
  return (
    <View>
      {sections.map((section, index) => (
        <SectionBlock key={section.id} section={section} index={index} count={sections.length} sections={sections} onChange={onChange} />
      ))}
      <Button kind="quiet" label="Add a section" onPress={() => onChange(addSection(sections, ''))} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS, padding: space.m, marginBottom: space.l },
  sectionInput: { minHeight: MIN_TARGET + 4, fontSize: 19, fontWeight: '800', borderBottomWidth: 2, paddingHorizontal: space.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  action: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  actionText: { fontSize: 15, fontWeight: '700' },
  item: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.s, marginTop: space.s },
  itemInput: { minHeight: MIN_TARGET + 4, borderWidth: 1, borderRadius: RADIUS, padding: space.m, fontSize: 16, textAlignVertical: 'top' },
});

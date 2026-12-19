import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { saveCalculation } from '../src/data/repository';
import {
  filterSheets,
  makeSaved,
  makeSheet,
  newId,
  suggestTitle,
  type Sheet,
  type SheetSummary,
} from '../src/domain/index.ts';
import { review } from '../src/review';
import { useDraft, useRecords } from '../src/state/AppState';
import {
  Banner,
  Body,
  Button,
  Field,
  ListScreen,
  SearchBox,
  SectionLabel,
} from '../src/ui/components';
import { hapticSelection, hapticSuccess } from '../src/ui/haptics';
import { fonts, MIN_TARGET, space, useBenchTheme } from '../src/ui/theme';

const NEW = 'new';

function Option({
  label,
  detail,
  on,
  onPress,
}: {
  label: string;
  detail?: string;
  on: boolean;
  onPress: () => void;
}) {
  const { p } = useBenchTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={{ checked: on }}
      onPress={() => {
        if (!on) hapticSelection();
        onPress();
      }}
      style={[
        styles.option,
        { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.well : p.panel },
      ]}
    >
      <View style={[styles.dot, { borderColor: on ? p.accent : p.muted }]}>
        {on ? <View style={[styles.dotFill, { backgroundColor: p.accent }]} /> : null}
      </View>
      <View style={styles.optionText}>
        <Text style={[styles.optionTitle, { color: p.ink }]}>{label}</Text>
        {detail ? <Text style={[styles.optionDetail, { color: p.muted }]}>{detail}</Text> : null}
      </View>
    </Pressable>
  );
}

export default function SaveScreen() {
  const { draft, setDraft, setNotice } = useDraft();
  const { summaries, calculations, refresh } = useRecords();
  const [title, setTitle] = useState(() => (draft ? suggestTitle(draft) : ''));
  const [target, setTarget] = useState<string>(() => summaries[0]?.sheet.id ?? NEW);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sheetQuery, setSheetQuery] = useState('');
  const visibleSheets = useMemo(
    () => filterSheets(summaries, calculations, sheetQuery, 'recent'),
    [summaries, calculations, sheetQuery],
  );

  if (!draft) {
    return (
      <ListScreen
        header={
          <Body>
            There is no calculation to save. Go back, work one out, then choose Save to a job sheet.
          </Body>
        }
        data={[]}
        keyExtractor={(s: SheetSummary) => s.sheet.id}
        renderItem={() => null}
        footer={<Button label="Back" onPress={() => router.back()} />}
      />
    );
  }

  const save = async () => {
    setError(null);
    try {
      setSaving(true);
      const now = new Date().toISOString();
      const newSheet: Sheet | null =
        target === NEW ? makeSheet({ id: newId('sheet'), name, note, createdAt: now }) : null;
      const sheetId = newSheet?.id ?? target;
      const saved = makeSaved({
        id: newId('calc'),
        sheetId,
        title,
        savedAt: now,
        calculation: draft,
      });
      await saveCalculation(saved, newSheet);
      hapticSuccess();
      review.completed();
      await refresh();
      setNotice(
        `Saved to ${newSheet?.name ?? summaries.find((s) => s.sheet.id === target)?.sheet.name ?? 'the job sheet'}.`,
      );
      setDraft(null);
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This calculation could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field
        label="Title"
        value={title}
        onChangeText={setTitle}
        maxLength={80}
        placeholder="What this calculation is for"
      />
      <SectionLabel>Save to</SectionLabel>
      <Option label="New job sheet" on={target === NEW} onPress={() => setTarget(NEW)} />
      {summaries.length > 0 ? (
        <SearchBox
          label="Search job sheets to save to"
          hint="Matches sheet name, note or saved calculation title or type"
          value={sheetQuery}
          onChangeText={setSheetQuery}
          placeholder="Find an existing job sheet"
        />
      ) : null}
      {target === NEW ? (
        <View style={styles.newFields}>
          <Field
            label="Job name"
            value={name}
            onChangeText={setName}
            maxLength={60}
            placeholder="e.g. Smith kitchen feeder"
            autoFocus={summaries.length === 0}
          />
          <Field
            label="Note (optional)"
            value={note}
            onChangeText={setNote}
            maxLength={500}
            multiline
            placeholder="Panel, address, who asked…"
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <ListScreen
      header={header}
      data={visibleSheets}
      extraData={target}
      keyExtractor={(s) => s.sheet.id}
      renderItem={(s) => (
        <Option
          label={s.sheet.name}
          detail={`${s.count} saved · last used ${s.lastAt.slice(0, 10)}`}
          on={target === s.sheet.id}
          onPress={() => setTarget(s.sheet.id)}
        />
      )}
      empty={
        summaries.length > 0 && sheetQuery.trim().length > 0 ? (
          <View style={styles.noMatch}>
            <Body muted>No matching job sheets.</Body>
            <Button kind="quiet" label="Clear search" onPress={() => setSheetQuery('')} />
          </View>
        ) : undefined
      }
      footer={<Button label="Save calculation" onPress={save} disabled={saving} />}
    />
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: MIN_TARGET + 12,
    borderWidth: 1.5,
    borderRadius: 8,
    padding: space.m,
    marginBottom: space.s,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotFill: { width: 10, height: 10, borderRadius: 5 },
  optionText: { flex: 1 },
  optionTitle: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  optionDetail: { fontFamily: fonts.body, fontSize: 14, marginTop: 2 },
  newFields: { marginTop: space.s },
  noMatch: { marginTop: space.s },
});

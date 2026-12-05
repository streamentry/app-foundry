import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { addDefectType, removeDefectType } from '../src/data/repository';
import { assertDefectFree, makeDefectType, newId } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, PanelHeader, Screen } from '../src/ui/components';
import { confirmDestructive } from '../src/ui/confirmations';
import { hapticSuccess } from '../src/ui/haptics';
import { Field } from '../src/ui/inputs';
import { fonts, MIN_TARGET, space, useBeadTheme } from '../src/ui/theme';

export default function DefectTypes() {
  const { p } = useBeadTheme();
  const { data, refresh } = useRecords();
  const [label, setLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  const add = async () => {
    setError(null);
    try {
      const d = makeDefectType({ id: newId('df'), label });
      assertDefectFree(data.defectTypes, d);
      await addDefectType(d);
      hapticSuccess();
      setLabel('');
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This defect type could not be added.');
    }
  };

  const remove = (id: string, name: string) => confirmDestructive({
    title: 'Remove this defect type?', text: `“${name}” will no longer be offered. Tickets already logged keep the name they were logged with.`, button: 'Remove',
    action: async () => { await removeDefectType(id); await refresh(); }, onError: setError,
  });

  return (
    <Screen>
      <PanelHeader reference="EDITABLE LIST" title="Defect types" note="Offered when you REJECT a weld. These are your own labels, a starting list you can change." />
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Field label="New defect type" value={label} onChangeText={setLabel} placeholder="e.g. Lack of penetration" maxLength={60} returnKeyType="done" onSubmitEditing={() => void add()} />
      <Button label="Add defect type" onPress={() => void add()} disabled={!label.trim()} />
      <View style={styles.list}>
        {data.defectTypes.map((d) => (
          <View key={d.id} style={[styles.row, { borderBottomColor: p.rule }]}>
            <Text style={[styles.name, { color: p.ink }]}>{d.label}</Text>
            <Button kind="quiet" label="Remove" hint={`Removes ${d.label} from the list`} onPress={() => remove(d.id, d.label)} disabled={data.defectTypes.length <= 1} />
          </View>
        ))}
      </View>
      <Body muted>At least one defect type stays in the list.</Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { marginTop: space.xl, marginBottom: space.m },
  row: { minHeight: MIN_TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, borderBottomWidth: StyleSheet.hairlineWidth },
  name: { flex: 1, fontFamily: fonts.body, fontSize: 17 },
});

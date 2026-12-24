import { useRef, useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { act } from '../src/act.ts';
import { MAX_NAME, removePitch, savePitch } from '../src/domain/truck.ts';
import { saved } from '../src/haptics.ts';
import { useTruck } from '../src/store.ts';
import { KeyboardFill } from '../src/ui/KeyboardFill.tsx';
import { Button, Field, Footer, IconButton, Note, TimeStepper } from '../src/ui/kit.tsx';
import { sides, useInk } from '../src/ui/theme.ts';

export default function PitchForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { truck, settings } = useTruck();
  const [pitch] = useState(() => truck.pitches.find((x) => x.id === id));
  const [name, setName] = useState(pitch?.name ?? '');
  const [start, setStart] = useState(pitch?.start ?? 0);
  const [end, setEnd] = useState(pitch?.end ?? 0);
  const [tried, setTried] = useState(false);
  const done = useRef(false);
  if (!pitch) return <Stack.Screen options={{ title: 'Pitch deleted' }} />;
  const save = (): void => {
    setTried(true);
    if (done.current || !name.trim() || start === end || !act((t) => savePitch(t, { ...pitch, name, start, end }, settings.cushion))) return;
    done.current = true;
    saved();
    router.back();
  };
  const remove = (): void => Alert.alert(`Delete ${pitch.name}?`, 'Finished days there stay in History.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { if (act((t) => removePitch(t, pitch.id))) router.back(); } },
  ]);
  return (
    <KeyboardFill>
      <Stack.Screen options={{ title: 'Edit pitch', headerRight: () => <IconButton icon="delete" label="Delete pitch" tone={p.out} onPress={remove} /> }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, ...sides(inset), gap: 22 }}>
        <Field label="Pitch name" value={name} onChangeText={(v) => { setTried(false); setName(v); }} maxLength={MAX_NAME} autoCapitalize="words" error={!name.trim() ? 'Name the pitch.' : null} showError={tried} />
        <TimeStepper label="Usually opens" minute={start} onChange={setStart} />
        <TimeStepper label="Usually closes" minute={end} onChange={setEnd} />
        {start === end ? <Note tone="out">Opening and closing time must differ.</Note> : end < start ? <Note tone="muted" icon="moon">Closes the next day</Note> : null}
      </ScrollView>
      <Footer><Button icon="save" label="Save" onPress={save} /></Footer>
    </KeyboardFill>
  );
}

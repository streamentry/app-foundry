import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import { newSighting, sameLabel, stillThere } from '../model/label.ts';
import { Button, IconButton } from '../ui/controls.tsx';
import { CORNER, useColors } from '../ui/look.ts';
import { T } from '../ui/T.tsx';

/** EAN and UPC are read so that they can be named and refused, not taken for a serial. */
const KINDS: BarcodeType[] = [
  'code128',
  'code39',
  'code93',
  'itf14',
  'qr',
  'datamatrix',
  'pdf417',
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
];
const STRIP = 150;

/**
 * The camera as a strip, so that the roof stays in sight. Asks for the camera here and nowhere else. Whatever happens to
 * the camera, the serial can still be typed below.
 */
export function Scanner({
  paused,
  again,
  onCode,
  onClose,
}: {
  /** A question about the last label is open. */
  readonly paused: boolean;
  /** Changes when the last label may be read once more, after an undo for example. */
  readonly again: number;
  readonly onCode: (raw: string, type: string) => void;
  readonly onClose: () => void;
}) {
  const p = useColors();
  const [permission, ask, look] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [broken, setBroken] = useState(false);
  const sighting = useRef(newSighting());
  useEffect(() => {
    sighting.current = newSighting();
  }, [again]);
  // The permission may have been given in the system settings meanwhile.
  useEffect(() => {
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active') void look();
    });
    return () => front.remove();
  }, [look]);

  if (permission === null) return <View style={{ height: STRIP }} />;
  if (!permission.granted || broken) {
    const final = !permission.canAskAgain;
    const line = broken
      ? 'The camera did not start. Type the serial below.'
      : 'The camera only reads the barcode. No picture is kept.';
    return (
      <View style={{ gap: 10, padding: 12, borderRadius: CORNER, backgroundColor: p.press }}>
        <T as="small">{line}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {broken ? null : (
            <Button
              icon={final ? 'settings' : 'camera'}
              label={final ? 'Open settings' : 'Allow camera'}
              onPress={() => void (final ? Linking.openSettings() : ask())}
            />
          )}
          <Button icon="edit" label="Type instead" onPress={onClose} />
        </View>
      </View>
    );
  }
  return (
    <View
      style={{ height: STRIP, borderRadius: CORNER, overflow: 'hidden', backgroundColor: p.glass }}
    >
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        enableTorch={torch}
        accessible
        accessibilityLabel="Camera, reading barcodes"
        barcodeScannerSettings={{ barcodeTypes: KINDS }}
        onMountError={() => setBroken(true)}
        onBarcodeScanned={({ data, type }) => {
          if (paused) stillThere(sighting.current, data, Date.now());
          else if (!sameLabel(sighting.current, data, Date.now())) onCode(data, type);
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 24,
          right: 72,
          top: STRIP / 2,
          height: 2,
          backgroundColor: p.chalk,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 6,
          right: 6,
          gap: 6,
          borderRadius: CORNER,
          backgroundColor: p.sheet,
        }}
      >
        <IconButton
          icon={torch ? 'torchOff' : 'torch'}
          label={torch ? 'Light off' : 'Light on'}
          onPress={() => setTorch(!torch)}
        />
        <IconButton icon="close" label="Close camera" onPress={onClose} />
      </View>
    </View>
  );
}

import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { LIMITS } from '../src/core/check.ts';
import type { Fabric, Job, Price } from '../src/core/job.ts';
import { CURRENCIES, readPrice, typedPrice } from '../src/core/money.ts';
import { onShelf, removeFabric, layCloth } from '../src/shop/acts.ts';
import { useShop } from '../src/shop/store.ts';
import { ask, useUnsaved } from '../src/ui/ask.ts';
import { ClothPicture } from '../src/ui/ClothPicture.tsx';
import {
  ChalkButton,
  Choices,
  IconButton,
  SwitchLine,
  TapeButton,
  WordField,
} from '../src/ui/Controls.tsx';
import { useColors } from '../src/ui/looks.ts';
import { Heading, Print } from '../src/ui/Print.tsx';
import { Block, Notice, Sheet } from '../src/ui/Sheet.tsx';
import { LengthLine, TapePad } from '../src/ui/TapePad.tsx';
import { useOnce } from '../src/ui/useOnce.ts';
import { withJob } from '../src/ui/withJob.tsx';
import { ASK, CLOTH, DO, PAD } from '../src/words.ts';

type Length = 'width' | 'repeatV' | 'repeatH' | 'motifX';

function ClothEditor({ job }: { job: Job }) {
  const { fabrics, settings } = useShop();
  const track = useTrack();
  const [cloth, setCloth] = useState<Fabric>(job.fabric);
  const [currency, setCurrency] = useState(job.fabric.price?.currency ?? settings.currency);
  const [per, setPer] = useState<Price['per']>(
    job.fabric.price?.per ?? (job.ruler === 'inch' ? 'yard' : 'metre'),
  );
  const [typed, setTyped] = useState(() =>
    job.fabric.price ? typedPrice(job.fabric.price.minor, job.fabric.price.currency) : '',
  );
  const [keep, setKeep] = useState(false);
  const [open, setOpen] = useState<Length | null>(null);
  const [touched, setTouched] = useState(false);
  const release = useUnsaved(touched);
  const set = (patch: Partial<Fabric>): void => {
    setCloth({ ...cloth, ...patch });
    setTouched(true);
  };
  const { ruler } = job;
  const minor = typed.trim() === '' ? undefined : readPrice(typed, currency);
  const price: Price | null =
    minor === undefined || minor === null ? null : { minor, per, currency };
  const drops = cloth.repeatV > 0 && cloth.repeatH > 0;
  const next: Fabric = {
    ...cloth,
    name: cloth.name.trim(),
    price,
    halfDrop: cloth.halfDrop && drops,
    motifX: cloth.repeatH > 0 ? cloth.motifX : null,
  };
  const within = (v: number, least: number, most: number): boolean => v >= least && v <= most;
  const repeatOk = (v: number): boolean => v === 0 || within(v, LIMITS.leastRepeat, LIMITS.repeat);
  const faults = {
    width: !within(cloth.width, LIMITS.leastWidth, LIMITS.width),
    repeatV: !repeatOk(cloth.repeatV),
    repeatH: !repeatOk(cloth.repeatH),
    motifX: next.motifX !== null && next.motifX > cloth.width,
    price: minor === null,
  };
  const sound = !Object.values(faults).some(Boolean);
  const named = next.name !== '';

  const once = useOnce();
  const store = (): void =>
    once(() => {
      // Job and shelf are written together or not at all.
      if (!sound || !layCloth(job.id, next, keep && named)) return false;
      track('feature_used', { feature: 'cloth_saved' });
      release();
      router.back();
      return true;
    });
  const save = (): void => {
    const same = keep && named ? onShelf(next.name) : undefined;
    if (same) ask(ASK.replaceFabric(same.fabric.name), DO.replace, store);
    else store();
  };
  const line = (key: Length, label: string, problem: string, none?: string) => (
    <View style={{ gap: 6 }}>
      <LengthLine
        label={label}
        grains={cloth[key]}
        ruler={ruler}
        none={none}
        open={open === key}
        onOpen={() => setOpen(open === key ? null : key)}
      />
      {open === key ? (
        <>
          <TapePad
            ruler={ruler}
            grains={cloth[key] ?? 0}
            onChange={(grains) => set({ [key]: grains })}
          />
          {none === undefined ? null : (
            <ChalkButton
              label={key === 'motifX' ? CLOTH.middle : PAD.clear}
              icon="clearEntry"
              onPress={() => {
                set({ [key]: key === 'motifX' ? null : 0 });
                setOpen(null);
              }}
            />
          )}
        </>
      ) : null}
      {faults[key] ? (
        <Notice icon="warning" tone="stop">
          {problem}
        </Notice>
      ) : null}
    </View>
  );
  return (
    <Sheet foot={<TapeButton label={DO.save} icon="save" off={!sound} onPress={save} />}>
      {sound ? <Swatch cloth={next} /> : null}
      {fabrics.length > 0 ? (
        <Block>
          <Heading>{CLOTH.shelf}</Heading>
          {fabrics.map(({ id, fabric }) => (
            <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <ChalkButton
                  icon="archive"
                  label={fabric.name}
                  spoken={`${CLOTH.shelf}: ${fabric.name}`}
                  onPress={() => {
                    setCloth(fabric);
                    setTyped(
                      fabric.price ? typedPrice(fabric.price.minor, fabric.price.currency) : '',
                    );
                    if (fabric.price) {
                      setPer(fabric.price.per);
                      setCurrency(fabric.price.currency);
                    }
                    setOpen(null);
                    setTouched(true);
                  }}
                />
              </View>
              <IconButton
                icon="delete"
                tone="stop"
                label={`${DO.delete}, ${fabric.name}`}
                onPress={() =>
                  ask(ASK.deleteFabric(fabric.name), DO.delete, () => void removeFabric(id))
                }
              />
            </View>
          ))}
        </Block>
      ) : null}
      <Block>
        {line('width', CLOTH.width, CLOTH.badWidth)}
        {line('repeatV', CLOTH.repeatV, CLOTH.badRepeat, CLOTH.none)}
        {line('repeatH', CLOTH.repeatH, CLOTH.badRepeat, CLOTH.none)}
        {cloth.repeatH > 0 ? line('motifX', CLOTH.motif, CLOTH.badMotif, CLOTH.middle) : null}
      </Block>
      <Block>
        {drops ? (
          <SwitchLine
            words={CLOTH.halfDrop}
            icon="puzzle"
            on={cloth.halfDrop}
            onChange={(halfDrop) => set({ halfDrop })}
          />
        ) : null}
        <SwitchLine
          words={CLOTH.oneWay}
          icon="directionUp"
          on={cloth.oneWay}
          onChange={(oneWay) => set({ oneWay })}
        />
        <SwitchLine
          words={CLOTH.railroad}
          icon="turn"
          on={cloth.mayRailroad}
          onChange={(mayRailroad) => set({ mayRailroad })}
        />
      </Block>
      <Block last>
        <WordField
          label={CLOTH.name}
          icon="tag"
          placeholder={CLOTH.hint}
          value={cloth.name}
          onChangeText={(name) => set({ name })}
          maxLength={LIMITS.name}
          returnKeyType="done"
        />
        <SwitchLine
          words={CLOTH.keep}
          icon="archive"
          on={keep && named}
          off={!named}
          onChange={(on) => {
            setKeep(on);
            setTouched(true);
          }}
        />
        <WordField
          label={`${CLOTH.price}, ${currency}`}
          icon="money"
          value={typed}
          onChangeText={(text) => {
            setTyped(text);
            // A price keeps the currency it was given in; a new one takes the currency from Settings.
            if (text.trim() === '') setCurrency(settings.currency);
            setTouched(true);
          }}
          keyboardType={CURRENCIES[currency] === 0 ? 'number-pad' : 'decimal-pad'}
          maxLength={11}
        />
        {faults.price ? (
          <Notice icon="warning" tone="stop">
            {CLOTH.badPrice}
          </Notice>
        ) : null}
        <Choices
          name={CLOTH.price}
          value={per}
          onChange={(p) => {
            setPer(p);
            setTouched(true);
          }}
          options={[
            { value: 'yard', label: CLOTH.yard },
            { value: 'metre', label: CLOTH.metre },
          ]}
        />
      </Block>
    </Sheet>
  );
}
export default withJob(ClothEditor, false);

/** Where the repeat falls on this roll: what the numbers below it mean. */
function Swatch({ cloth }: { cloth: Fabric }) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const scale = width / cloth.width;
  const length = Math.min(170 / scale, Math.max(cloth.repeatV * 1.6, 60 / scale));
  return (
    <View style={{ borderBottomWidth: 1, borderColor: colors.line }}>
      <ClothPicture cloth={cloth} length={length} scale={scale} />
      <View
        style={{
          position: 'absolute',
          end: 8,
          bottom: 4,
          backgroundColor: colors.cloth,
          paddingHorizontal: 4,
        }}
      >
        <Print as="fine" tone="chalk">
          {CLOTH.picture}
        </Print>
      </View>
    </View>
  );
}

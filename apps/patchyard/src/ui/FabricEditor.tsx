import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { textLimit } from '../core/scale.ts';
import {
  MAX_FABRICS,
  MAX_NAME,
  SWATCHES,
  addFabric,
  removeFabric,
  swatchName,
  type Fabric,
  type Plan,
} from '../core/plan.ts';
import { tapped } from '../feedback.ts';
import { ActionButton, IconButton, Txt } from './kit.tsx';
import { fabricColors } from './palette.ts';
import { Swatch } from './Swatch.tsx';
import { usePalette } from './theme.ts';

/** The plan's fabrics. One at a time opens for its color and name. */
export function FabricEditor({
  plan,
  change,
}: {
  plan: Plan;
  change: (edit: (p: Plan) => Plan) => void;
}) {
  const p = usePalette();
  const [openId, setOpen] = useState<string | null>(null);
  const update = (id: string, next: Partial<Fabric>): void =>
    change((x) => ({ ...x, fabrics: x.fabrics.map((f) => (f.id === id ? { ...f, ...next } : f)) }));
  return (
    <View style={{ gap: 6 }}>
      {plan.fabrics.map((f) => {
        const open = f.id === openId;
        return (
          <View key={f.id} style={{ gap: 12 }}>
            <Pressable
              onPress={() => setOpen(open ? null : f.id)}
              accessibilityRole="button"
              accessibilityLabel={`Fabric ${f.id.toUpperCase()}, ${f.name}`}
              accessibilityState={{ expanded: open }}
              style={({ pressed }) => ({
                minHeight: 54,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                borderRadius: 12,
                backgroundColor: pressed ? p.press : 'transparent',
              })}
            >
              <Swatch fabric={f} />
              <Txt style={{ flex: 1 }}>{f.name}</Txt>
              <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} color={p.soft} />
            </Pressable>
            {open ? (
              <View style={{ gap: 12, paddingBottom: 12 }}>
                <View
                  accessibilityRole="radiogroup"
                  accessibilityLabel="Color"
                  style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
                >
                  {SWATCHES.map((s) => (
                    <Pressable
                      key={s}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: s === f.swatch }}
                      accessibilityLabel={swatchName(s)}
                      // The name follows the color until the quilter types one.
                      onPress={() => {
                        tapped();
                        update(f.id, {
                          swatch: s,
                          ...(f.name === swatchName(f.swatch) ? { name: swatchName(s) } : {}),
                        });
                      }}
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        borderWidth: s === f.swatch ? 3 : 1,
                        borderColor: s === f.swatch ? p.ink : p.edge,
                        padding: 3,
                      }}
                    >
                      <View
                        style={{
                          flex: 1,
                          borderRadius: 20,
                          backgroundColor: fabricColors[s].cloth,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {s === f.swatch ? (
                          <Icon
                            name="check"
                            size={16}
                            color={fabricColors[s].letter}
                            weight="bold"
                          />
                        ) : null}
                      </View>
                    </Pressable>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <TextInput
                    key={f.swatch}
                    defaultValue={f.name}
                    onChangeText={(t) => update(f.id, { name: t.trim() || swatchName(f.swatch) })}
                    maxLength={MAX_NAME}
                    maxFontSizeMultiplier={textLimit(17)}
                    accessibilityLabel="Fabric name"
                    returnKeyType="done"
                    autoCorrect={false}
                    style={{
                      flex: 1,
                      minHeight: 48,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: p.edge,
                      paddingHorizontal: 14,
                      color: p.ink,
                      fontSize: 17,
                    }}
                  />
                  <IconButton
                    icon="delete"
                    tone="alert"
                    label={`Remove ${f.name}`}
                    disabled={plan.fabrics.length === 1}
                    onPress={() => {
                      setOpen(null);
                      change((x) => removeFabric(x, f.id));
                    }}
                  />
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
      {plan.fabrics.length < MAX_FABRICS ? (
        <ActionButton
          icon="add"
          label="Add fabric"
          onPress={() => change(addFabric)}
          style={{ backgroundColor: p.ground, alignSelf: 'flex-start' }}
        />
      ) : null}
    </View>
  );
}

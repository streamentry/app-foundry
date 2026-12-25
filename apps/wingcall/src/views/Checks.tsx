import { Pressable, ScrollView, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { Check } from '../domain/checks.ts';
import { PROGRAMME, checkWords } from '../strings.ts';
import { Flag } from '../ui/controls.tsx';
import { TOUCH, useInk, useSides } from '../ui/look.ts';
import { CHECK_ICON, SEVERITY_SHADE } from '../ui/marks.ts';
import { Say } from '../ui/Say.tsx';

/** What stands out, the worst first. A tap goes to the act it is about. */
export function Checks({
  checks,
  inset,
  onJump,
}: {
  checks: readonly Check[];
  /** Keeps to the sides of the page. Not needed inside a page that has them. */
  inset: boolean;
  onJump: (itemId: string) => void;
}) {
  const ink = useInk();
  const own = useSides();
  const sides = inset ? own : null;
  if (checks.length === 0)
    return (
      <View style={[sides, { minHeight: 32, justifyContent: 'center' }]}>
        <Flag icon="done" shade="cue" words={PROGRAMME.noChecks} />
      </View>
    );
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={[sides, { gap: 8 }]}
    >
      {checks.map((c) => {
        const [title, about] = checkWords(c);
        const shade = SEVERITY_SHADE[c.severity];
        const { itemId } = c;
        return (
          <Pressable
            key={`${c.kind}-${c.itemId}-${c.otherId}-${c.name}`}
            accessibilityRole={itemId === null ? 'text' : 'button'}
            accessibilityLabel={`${title}: ${about}`}
            disabled={itemId === null}
            onPress={() => itemId !== null && onJump(itemId)}
            style={({ pressed }) => ({
              minHeight: TOUCH,
              maxWidth: 280,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: ink[shade],
              backgroundColor: pressed ? ink.line : ink.sheet,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            })}
          >
            <Icon name={CHECK_ICON[c.kind]} size={20} color={ink[shade]} />
            <View style={{ flexShrink: 1 }}>
              <Say as="small" shade={shade} style={{ fontWeight: '700' }}>
                {title}
              </Say>
              <Say as="small">{about}</Say>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

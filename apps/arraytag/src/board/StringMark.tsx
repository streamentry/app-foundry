import { Icon } from '@foundry/icons';
import { useColors } from '../ui/look.ts';
import { looks } from '../ui/palette.ts';

/** The shape and tone of a string. Its letter always stands beside it. */
export function StringMark({ look, size = 14 }: { readonly look: number; readonly size?: number }) {
  const { tone, mark } = looks(useColors(), look);
  return <Icon name={mark} size={size} color={tone} />;
}

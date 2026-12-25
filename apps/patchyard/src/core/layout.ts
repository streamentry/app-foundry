/** What the quilter asked for: a finished size to come close to, or an exact number of blocks. */
export type QuiltSize =
  | { readonly kind: 'target'; readonly width: number; readonly height: number }
  | { readonly kind: 'grid'; readonly across: number; readonly down: number };

export interface Layout {
  readonly across: number;
  readonly down: number;
  /** Blocks and sashing, before the border. */
  readonly innerWidth: number;
  readonly innerHeight: number;
  readonly width: number;
  readonly height: number;
  /** Real size minus the target, negative when smaller; null for an exact grid. */
  readonly overWidth: number | null;
  readonly overHeight: number | null;
}

/** The whole number of blocks that comes nearest to `target`; an exact half goes up, because too big can be trimmed. */
function nearestCount(target: number, block: number, sash: number, border: number): number {
  const room = target - 2 * border + sash;
  const step = block + sash;
  return Math.max(1, Math.floor((2 * room + step) / (2 * step)));
}

export function layOut(size: QuiltSize, block: number, sash: number, border: number): Layout {
  const target = size.kind === 'target' ? size : null;
  const across = size.kind === 'grid' ? size.across : nearestCount(size.width, block, sash, border);
  const down = size.kind === 'grid' ? size.down : nearestCount(size.height, block, sash, border);
  const innerWidth = across * block + (across - 1) * sash;
  const innerHeight = down * block + (down - 1) * sash;
  const width = innerWidth + 2 * border;
  const height = innerHeight + 2 * border;
  return {
    across,
    down,
    innerWidth,
    innerHeight,
    width,
    height,
    overWidth: target && width - target.width,
    overHeight: target && height - target.height,
  };
}

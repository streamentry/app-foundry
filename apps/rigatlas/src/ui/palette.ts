/**
 * RigAtlas palette: road atlas. Navy map ink on yellowed atlas paper, a pale-blue map grid,
 * route-map blue for actions, highway-sign green / amber / route red for status.
 * Status is always also written in words, never colour alone. Contrast is unit tested.
 */
export interface AtlasPalette {
  /** Page background (atlas paper). */
  readonly canvas: string;
  /** Raised surfaces: index rows, cards, inputs. */
  readonly paper: string;
  readonly ink: string;
  readonly muted: string;
  /** Map grid lines and dividers. Decorative only, never text. */
  readonly grid: string;
  /** Card and input borders. Decorative only, never text. */
  readonly rule: string;
  /** Route-map blue: buttons, links, route tags. */
  readonly accent: string;
  readonly onAccent: string;
  /** Route-red rule under screen headers. */
  readonly shieldBand: string;
  readonly overdue: string;
  readonly soon: string;
  readonly ok: string;
  /** Tinted panels (banners, the atlas legend). */
  readonly statusTint: string;
  /** Odometer drum window and digits. */
  readonly drum: string;
  readonly drumText: string;
}

export const LIGHT: AtlasPalette = {
  canvas: '#F6F0DC',
  paper: '#FFFCF2',
  ink: '#15233F',
  muted: '#4B5670',
  grid: '#C3D3E3',
  rule: '#CDBF9C',
  accent: '#1C4A93',
  onAccent: '#FFFFFF',
  shieldBand: '#B0281F',
  overdue: '#B0281F',
  soon: '#8A4B00',
  ok: '#1A6640',
  statusTint: '#EDE4C8',
  drum: '#15233F',
  drumText: '#FFF6D8',
};

export const DARK: AtlasPalette = {
  canvas: '#0D1422',
  paper: '#162038',
  ink: '#EEF2FA',
  muted: '#A8B3CA',
  grid: '#253553',
  rule: '#33415F',
  accent: '#8DB4FF',
  onAccent: '#0B1530',
  shieldBand: '#E0574C',
  overdue: '#FF8F84',
  soon: '#FFC46B',
  ok: '#6CD6A0',
  statusTint: '#1E2A45',
  drum: '#050A14',
  drumText: '#F7E9B8',
};

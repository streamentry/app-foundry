/**
 * The Foundry icon vocabulary.
 *
 * One semantic name maps to the platform's own symbol set: SF Symbols on iOS and
 * Material Symbols on Android, both rendered by `expo-symbols`. Screens ask for
 * meaning (`delete`, `export`), never for a glyph, so the same action always looks
 * the same across apps and each platform keeps its native shape language.
 *
 * Add a name here before using a new icon, then run `npm run glyphs`. `tests/registry.test.mjs`
 * checks every entry against the real SF Symbols and Material Symbols name lists.
 */
export interface PlatformSymbol {
  /** SF Symbols name, e.g. `trash`. Prefer the outline form; use `.fill` for selected or primary states. */
  readonly ios: string;
  /** Material Symbols name in snake_case, e.g. `delete`. */
  readonly android: string;
}

export const ICONS = {
  // Actions
  add: { ios: 'plus', android: 'add' },
  addCircle: { ios: 'plus.circle.fill', android: 'add_circle' },
  edit: { ios: 'pencil', android: 'edit' },
  delete: { ios: 'trash', android: 'delete' },
  share: { ios: 'square.and.arrow.up', android: 'share' },
  exportTable: { ios: 'tablecells', android: 'table_view' },
  backup: { ios: 'externaldrive.badge.checkmark', android: 'backup' },
  archive: { ios: 'archivebox', android: 'archive' },
  restore: { ios: 'clock.arrow.circlepath', android: 'restore' },
  search: { ios: 'magnifyingglass', android: 'search' },
  settings: { ios: 'gearshape', android: 'settings' },
  close: { ios: 'xmark', android: 'close' },
  undo: { ios: 'arrow.uturn.backward', android: 'undo' },
  increment: { ios: 'plus', android: 'add' },
  decrement: { ios: 'minus', android: 'remove' },
  save: { ios: 'checkmark', android: 'check' },
  reveal: { ios: 'eye', android: 'visibility' },
  conceal: { ios: 'eye.slash', android: 'visibility_off' },
  play: { ios: 'play.fill', android: 'play_arrow' },
  stop: { ios: 'stop.fill', android: 'stop' },
  more: { ios: 'ellipsis', android: 'more_horiz' },
  filter: { ios: 'line.3.horizontal.decrease', android: 'filter_list' },
  sort: { ios: 'arrow.up.arrow.down', android: 'swap_vert' },
  attach: { ios: 'paperclip', android: 'attach_file' },
  camera: { ios: 'camera', android: 'photo_camera' },
  message: { ios: 'message', android: 'sms' },
  call: { ios: 'phone', android: 'call' },

  // Navigation and disclosure
  chevronRight: { ios: 'chevron.right', android: 'chevron_right' },
  chevronLeft: { ios: 'chevron.left', android: 'chevron_left' },
  chevronDown: { ios: 'chevron.down', android: 'expand_more' },
  chevronUp: { ios: 'chevron.up', android: 'expand_less' },

  // State and status
  done: { ios: 'checkmark.circle.fill', android: 'check_circle' },
  todo: { ios: 'circle', android: 'radio_button_unchecked' },
  info: { ios: 'info.circle', android: 'info' },
  warning: { ios: 'exclamationmark.triangle', android: 'warning' },
  overdue: { ios: 'exclamationmark.circle.fill', android: 'error' },
  soon: { ios: 'clock.badge.exclamationmark', android: 'schedule' },
  ok: { ios: 'checkmark.seal', android: 'verified' },
  locked: { ios: 'lock', android: 'lock' },
  privacy: { ios: 'lock.shield', android: 'shield' },
  offline: { ios: 'iphone', android: 'smartphone' },
  pro: { ios: 'star.circle', android: 'stars' },
  empty: { ios: 'tray', android: 'inbox' },

  // Objects and fields
  calendar: { ios: 'calendar', android: 'calendar_month' },
  clock: { ios: 'clock', android: 'schedule' },
  timer: { ios: 'timer', android: 'timer' },
  bell: { ios: 'bell', android: 'notifications' },
  note: { ios: 'note.text', android: 'sticky_note_2' },
  list: { ios: 'list.bullet', android: 'list' },
  tag: { ios: 'tag', android: 'sell' },
  number: { ios: 'number', android: 'tag' },
  money: { ios: 'banknote', android: 'payments' },
  receipt: { ios: 'doc.text', android: 'receipt_long' },
  document: { ios: 'doc', android: 'description' },
  person: { ios: 'person', android: 'person' },
  people: { ios: 'person.2', android: 'group' },
  location: { ios: 'mappin.and.ellipse', android: 'location_on' },
  gauge: { ios: 'gauge.with.dots.needle.33percent', android: 'speed' },
  thermometer: { ios: 'thermometer.medium', android: 'thermostat' },
  drop: { ios: 'drop', android: 'water_drop' },
  bolt: { ios: 'bolt', android: 'bolt' },
  flame: { ios: 'flame', android: 'local_fire_department' },
  wrench: { ios: 'wrench.and.screwdriver', android: 'build' },
  history: { ios: 'clock.arrow.trianglehead.counterclockwise.rotate.90', android: 'history' },
  chart: { ios: 'chart.bar', android: 'bar_chart' },
  card: { ios: 'rectangle.on.rectangle', android: 'style' },

  // Domains (category marks for research prototypes and app headers)
  work: { ios: 'hammer', android: 'construction' },
  business: { ios: 'briefcase', android: 'work' },
  home: { ios: 'house', android: 'home' },
  family: { ios: 'figure.2.and.child.holdinghands', android: 'family_restroom' },
  pets: { ios: 'pawprint', android: 'pets' },
  travel: { ios: 'car', android: 'directions_car' },
  crafts: { ios: 'paintbrush', android: 'palette' },
  learning: { ios: 'book', android: 'menu_book' },
  admin: { ios: 'folder', android: 'folder' },
  specialist: { ios: 'square.grid.2x2', android: 'apps' },
  boat: { ios: 'sailboat', android: 'sailing' },
  truck: { ios: 'truck.box', android: 'local_shipping' },
  certificate: { ios: 'rosette', android: 'workspace_premium' },
  scale: { ios: 'scalemass', android: 'scale' },
  leaf: { ios: 'leaf', android: 'eco' },
  medical: { ios: 'cross.case', android: 'medical_services' },
  anchor: { ios: 'ferry', android: 'anchor' },
  fuel: { ios: 'fuelpump', android: 'local_gas_station' },
  engine: { ios: 'engine.combustion', android: 'settings_suggest' },
  sun: { ios: 'sun.max', android: 'light_mode' },
  moon: { ios: 'moon', android: 'dark_mode' },
  sunrise: { ios: 'sunrise', android: 'wb_twilight' },
  sunset: { ios: 'sunset', android: 'routine' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz' },
  today: { ios: 'calendar.badge.clock', android: 'today' },
  weight: { ios: 'scalemass', android: 'monitor_weight' },
  animal: { ios: 'hare', android: 'cruelty_free' },
  shield: { ios: 'checkmark.shield', android: 'verified_user' },
  link: { ios: 'link', android: 'link' },
  photo: { ios: 'photo', android: 'image' },
  cart: { ios: 'cart', android: 'shopping_cart' },
  box: { ios: 'shippingbox', android: 'inventory_2' },
  pin: { ios: 'pin', android: 'push_pin' },
  feed: { ios: 'fork.knife', android: 'restaurant' },
  shed: { ios: 'arrow.triangle.2.circlepath', android: 'autorenew' },
  refuse: { ios: 'hand.raised', android: 'block' },
  void: { ios: 'circle.slash', android: 'do_not_disturb_on' },
  coins: { ios: 'centsign.circle', android: 'toll' },
  // Puzzles (Gridwell)
  erase: { ios: 'delete.left', android: 'backspace' },
  pencil: { ios: 'pencil.and.scribble', android: 'stylus_note' },
  puzzle: { ios: 'square.grid.3x3', android: 'grid_on' },
  hint: { ios: 'lightbulb', android: 'lightbulb' },
  // Rooms (BidWalk pictograms)
  door: { ios: 'door.left.hand.closed', android: 'door_front' },
  bed: { ios: 'bed.double', android: 'bed' },
  bathtub: { ios: 'bathtub', android: 'bathtub' },
  sofa: { ios: 'sofa', android: 'weekend' },
  fridge: { ios: 'refrigerator', android: 'kitchen' },
  tree: { ios: 'tree', android: 'park' },
  pause: { ios: 'pause.fill', android: 'pause' },
  haptics: { ios: 'iphone.radiowaves.left.and.right', android: 'vibration' },
  stairs: { ios: 'stairs', android: 'stairs' },
  // Cleaning (SweepProof)
  broom: { ios: 'sparkles', android: 'cleaning_services' },
  // Units (Swapscale)
  ruler: { ios: 'ruler', android: 'straighten' },
  area: { ios: 'square.dashed', android: 'square_foot' },
  data: { ios: 'internaldrive', android: 'storage' },
  pressure: { ios: 'barometer', android: 'compress' },
  swapVertical: { ios: 'arrow.up.arrow.down', android: 'swap_vert' },
  plusMinus: { ios: 'plus.forwardslash.minus', android: 'exposure' },
  clearEntry: { ios: 'xmark.circle', android: 'cancel' },
  check: { ios: 'checkmark', android: 'check' },
  // Temperature logs (ColdHold)
  snowflake: { ios: 'snowflake', android: 'ac_unit' },
  trend: { ios: 'chart.xyaxis.line', android: 'show_chart' },
  language: { ios: 'globe', android: 'language' },
  print: { ios: 'printer', android: 'print' },
  skip: { ios: 'forward.end', android: 'skip_next' },
  // Quilt cutting (Patchyard)
  cut: { ios: 'scissors', android: 'content_cut' },
  rotate: { ios: 'rotate.right', android: 'rotate_right' },
  // Goods out and back (Crateback)
  outbound: { ios: 'arrow.up.right', android: 'north_east' },
  inbound: { ios: 'arrow.down.left', android: 'south_west' },
  becomes: { ios: 'arrow.forward', android: 'arrow_forward' },
  // Parts counters (Coreturn)
  storefront: { ios: 'storefront', android: 'storefront' },
  // Cutting tests (Cutweigh)
  cut: { ios: 'scissors', android: 'content_cut' },
  byproduct: { ios: 'arrow.triangle.2.circlepath', android: 'autorenew' },
  again: { ios: 'repeat', android: 'repeat' },
  // Sprinkler yards (Zoneflag). The four arrows move a flag on a photo, so they never flip.
  flag: { ios: 'flag.fill', android: 'flag' },
  walk: { ios: 'figure.walk', android: 'directions_walk' },
  sprinkler: { ios: 'sprinkler.and.droplets', android: 'sprinkler' },
  valve: { ios: 'spigot', android: 'faucet' },
  pipe: { ios: 'pipe.and.drop', android: 'plumbing' },
  cable: { ios: 'cable.connector', android: 'cable' },
  sketch: { ios: 'square.grid.3x3', android: 'grid_4x4' },
  library: { ios: 'photo.on.rectangle', android: 'photo_library' },
  checklist: { ios: 'checklist', android: 'checklist' },
  moveUp: { ios: 'arrow.up', android: 'arrow_upward' },
  moveDown: { ios: 'arrow.down', android: 'arrow_downward' },
  moveLeft: { ios: 'arrow.left', android: 'arrow_back' },
  moveRight: { ios: 'arrow.right', android: 'arrow_forward' },
  // Cloth on a table (Boltrun)
  scissors: { ios: 'scissors', android: 'content_cut' },
  duplicate: { ios: 'plus.square.on.square', android: 'content_copy' },
  target: { ios: 'scope', android: 'center_focus_strong' },
  turn: { ios: 'rotate.right', android: 'rotate_right' },
  zoomIn: { ios: 'plus.magnifyingglass', android: 'zoom_in' },
  zoomOut: { ios: 'minus.magnifyingglass', android: 'zoom_out' },
  fit: { ios: 'arrow.up.left.and.arrow.down.right', android: 'fit_screen' },
  directionUp: { ios: 'arrow.up', android: 'arrow_upward' },
  // Roof maps (Arraytag). The four compass arrows name a direction on a drawing and never flip.
  barcode: { ios: 'barcode.viewfinder', android: 'barcode_scanner' },
  torch: { ios: 'flashlight.on.fill', android: 'flashlight_on' },
  torchOff: { ios: 'flashlight.off.fill', android: 'flashlight_off' },
  wiring: { ios: 'cable.connector', android: 'cable' },
  pdf: { ios: 'doc.richtext', android: 'picture_as_pdf' },
  zoomIn: { ios: 'plus.magnifyingglass', android: 'zoom_in' },
  zoomOut: { ios: 'minus.magnifyingglass', android: 'zoom_out' },
  toRight: { ios: 'arrow.right', android: 'east' },
  toLeft: { ios: 'arrow.left', android: 'west' },
  toTop: { ios: 'arrow.up', android: 'north' },
  toBottom: { ios: 'arrow.down', android: 'south' },
  walkRows: { ios: 'line.3.horizontal', android: 'table_rows' },
  walkSnake: { ios: 'point.topleft.down.to.point.bottomright.curvepath', android: 'conversion_path' },
  walkColumns: { ios: 'rectangle.split.3x1', android: 'view_column' },
  upright: { ios: 'rectangle.portrait', android: 'crop_portrait' },
  lying: { ios: 'rectangle', android: 'crop_landscape' },
  markCircle: { ios: 'circle.fill', android: 'circle' },
  markTriangle: { ios: 'triangle.fill', android: 'change_history' },
  markSquare: { ios: 'square.fill', android: 'square' },
  markDiamond: { ios: 'diamond.fill', android: 'diamond' },
  markHexagon: { ios: 'hexagon.fill', android: 'hexagon' },
  markStar: { ios: 'star.fill', android: 'star' },
  markPentagon: { ios: 'pentagon.fill', android: 'pentagon' },
  // Running orders (Wingcall)
  music: { ios: 'music.note', android: 'music_note' },
  piano: { ios: 'pianokeys', android: 'piano' },
  microphone: { ios: 'music.mic', android: 'mic' },
  grip: { ios: 'line.3.horizontal', android: 'drag_handle' },
  moveUp: { ios: 'arrow.up', android: 'arrow_upward' },
  moveDown: { ios: 'arrow.down', android: 'arrow_downward' },
  refreshments: { ios: 'cup.and.saucer', android: 'local_cafe' },
  award: { ios: 'trophy', android: 'trophy' },
  announce: { ios: 'megaphone', android: 'campaign' },
  finishFlag: { ios: 'flag.checkered', android: 'sports_score' },
} as const satisfies Record<string, PlatformSymbol>;

export type IconName = keyof typeof ICONS;

export function isIconName(value: string): value is IconName {
  return Object.hasOwn(ICONS, value);
}

// The colors of the original page, as a gtkrc text for GTK 2. The tile colors
// are the values that its style/main.scss computes.
const PAGE = '#faf8ef';
const EMPTY = '#cdc1b4';
const TEXT = '#776e65';
const BRIGHT = '#f9f6f2';
const KEY = '#8f7a66';
const KEY_DOWN = '#6f5e4e';

const TILES: Record<string, [background: string, text: string, size: number]> = {
  '0': [EMPTY, EMPTY, 24],
  '2': ['#eee4da', TEXT, 28],
  '4': ['#ede0c8', TEXT, 28],
  '8': ['#f2b179', BRIGHT, 28],
  '16': ['#f59563', BRIGHT, 28],
  '32': ['#f67c5f', BRIGHT, 28],
  '64': ['#f65e3b', BRIGHT, 28],
  '128': ['#edcf72', BRIGHT, 24],
  '256': ['#edcc61', BRIGHT, 24],
  '512': ['#edc850', BRIGHT, 24],
  '1024': ['#edc53f', BRIGHT, 19],
  '2048': ['#edc22e', BRIGHT, 19],
  more: ['#3c3a32', BRIGHT, 17],
};

/** The widget name of a tile, which selects its style. */
export const tileName = (value: number) => `tile-${value in TILES ? value : 'more'}`;

/** One color in each state of the widget: a touch must not change it. */
function flat(name: string, bg: string, fg: string, more = '') {
  const each = (key: string, color: string) =>
    ['NORMAL', 'ACTIVE', 'PRELIGHT', 'SELECTED', 'INSENSITIVE'].map((state) => `  ${key}[${state}] = "${color}"\n`).join('');
  return `
style "${name}" {
  engine "" { }
${each('bg_pixmap', '<none>')}${each('bg', bg)}${each('fg', fg)}  xthickness = 0
  ythickness = 0
  GtkWidget::focus-line-width = 0
  GtkButton::child-displacement-x = 0
  GtkButton::child-displacement-y = 0
${more}}
`;
}

/** Use a style for the widget with this name, and for the text in it. */
const named = (name: string) => `widget "*.${name}" style "${name}"\nwidget "*.${name}.*" style "${name}"\n`;

export const THEME = [
  flat('page', PAGE, TEXT),
  'class "GtkWidget" style "page"\nclass "HildonWindow" style "page"\n',
  flat('key', KEY, BRIGHT, `  bg[ACTIVE] = "${KEY_DOWN}"\n  font_name = "Sans Bold 18"\n`),
  'class "GtkButton" style "key"\nwidget_class "*GtkButton*" style "key"\n',
  flat('small', PAGE, TEXT, '  font_name = "Sans 13"\n'),
  named('small'),
  flat('number', PAGE, TEXT, '  font_name = "Sans Bold 22"\n'),
  named('number'),
  ...Object.entries(TILES).map(
    ([value, [bg, fg, size]]) => flat(`tile-${value}`, bg, fg, `  font_name = "Sans Bold ${size}"\n`) + named(`tile-${value}`),
  ),
  // The menu and the banner keep the white images of the Maemo theme.
  'style "menu" { fg[NORMAL] = "#000000" fg[PRELIGHT] = "#000000" }\nwidget_class "*GtkMenu*" style "menu"\n',
].join('');

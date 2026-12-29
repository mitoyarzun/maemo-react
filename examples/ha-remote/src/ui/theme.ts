// The look, as a gtkrc text for GTK 2: slate, and light where something is on.
// The same way as examples/2048/src/theme.ts: each named style is one ground.
import type { Tone } from './tones.js';

const PAGE = '#14181d';
const PANEL = '#1d232a';
const KEY = '#2c343e';
const KEY_DOWN = '#475361';
const TEXT = '#eef1f4';
const FADED = '#8a93a0';
const DARK = '#1b1508';
const AMBER = '#ffc23d';
export const LINE = '#323b46';

/** The ground and the text of each tone. */
const TONES: Record<Tone, [ground: string, text: string]> = {
  dim: ['#66501f', '#ffe9b8'],
  half: ['#cf9c30', DARK],
  bright: [AMBER, DARK],
  on: ['#7fd1ae', DARK],
  heat: ['#f08a4b', DARK],
  cool: ['#6fb7e8', DARK],
  open: ['#a9b8e8', DARK],
  off: [KEY, TEXT],
  none: [PANEL, FADED],
};

const STATES = ['NORMAL', 'ACTIVE', 'PRELIGHT', 'SELECTED', 'INSENSITIVE'];

/** One color in each state of the widget. engine "" turns off the images of the Maemo themes. */
function flat(name: string, bg: string, fg: string, more = '') {
  const each = (key: string, color: string) => STATES.map((state) => `  ${key}[${state}] = "${color}"\n`).join('');
  return `
style "${name}" {
  engine "" { }
${each('bg_pixmap', '<none>')}${each('bg', bg)}${each('fg', fg)}${each('base', PANEL)}${each('text', TEXT)}  xthickness = 0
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
  flat('key', KEY, TEXT, `  bg[ACTIVE] = "${KEY_DOWN}"\n`),
  'class "GtkButton" style "key"\nwidget_class "*GtkButton*" style "key"\n',
  flat('entry', PANEL, TEXT, '  GtkEntry::inner-border = { 10, 10, 4, 4 }\n'),
  'class "GtkEntry" style "entry"\n',
  flat('list', PAGE, TEXT, `  base[NORMAL] = "${PAGE}"\n  base[SELECTED] = "${KEY}"\n  base[ACTIVE] = "${KEY}"\n  GtkTreeView::vertical-separator = 14\n  GtkTreeView::horizontal-separator = 12\n`),
  'class "GtkTreeView" style "list"\n',
  flat('range', AMBER, TEXT, `  bg[ACTIVE] = "${KEY}"\n  bg[INSENSITIVE] = "${KEY}"\n  GtkRange::slider-width = 34\n  GtkRange::trough-border = 0\n  GtkScale::slider-length = 48\n`),
  'class "GtkScale" style "range"\n',
  flat('bar', KEY_DOWN, TEXT, `  bg[ACTIVE] = "${PANEL}"\n  GtkRange::slider-width = 20\n  GtkRange::trough-border = 0\n  GtkRange::stepper-size = 0\n`),
  'class "GtkScrollbar" style "bar"\n',
  ...Object.entries(TONES).map(([tone, [bg, fg]]) => flat(tone, bg, fg) + named(tone)),
  // The banner, the menu and the list of a combo box keep the white ground of the Maemo theme.
  'style "paper" { fg[NORMAL] = "#000000" fg[PRELIGHT] = "#000000" fg[SELECTED] = "#000000" }\nwidget_class "*GtkMenu*" style "paper"\n',
  flat('banner', '#ffffff', '#000000'),
  'widget_class "*HildonBanner*" style "banner"\n',
].join('');

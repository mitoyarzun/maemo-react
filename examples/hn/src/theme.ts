// Orange, and black on a light page. A gtkrc text for GTK 2.
export const LINE = '#dcdccf';
const PAGE = '#f6f6ef';
const INK = '#1c1c1c';
const FADED = '#6a6a64';
const ORANGE = '#ff6600';
const KEY = '#e4e4d6';

/** The colors of the lines beside the comments, by depth. */
const DEPTHS = ['#ff6600', '#2f80c2', '#3c9d5b', '#a05cc0', '#c79a00', '#c24a4a'];
export const depthName = (depth: number) => 'depth-' + (depth % DEPTHS.length);

/** A style with one color in each state, except the pressed state. */
function style(name: string, bg: string, fg: string, more = '', pressed = bg, pressedInk = fg) {
  const each = (key: string, color: string, active = color) =>
    ['NORMAL', 'PRELIGHT', 'SELECTED', 'INSENSITIVE'].map((s) => `  ${key}[${s}] = "${color}"\n`).join('') + `  ${key}[ACTIVE] = "${active}"\n`;
  return `
style "${name}" {
  engine "" { }
${each('bg_pixmap', '<none>')}${each('bg', bg, pressed)}${each('fg', fg, pressedInk)}${each('base', bg)}${each('text', fg)}  xthickness = 0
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
  style('page', PAGE, INK, '  font_name = "Sans 14"\n'),
  'class "GtkWidget" style "page"\nclass "HildonWindow" style "page"\n',
  style('key', KEY, INK, '  font_name = "Sans 14"\n  fg[INSENSITIVE] = "#a9a99c"\n', ORANGE, '#ffffff'),
  'class "GtkButton" style "key"\nwidget_class "*GtkButton*" style "key"\n',
  style('tab-on', ORANGE, '#ffffff', '  font_name = "Sans Bold 14"\n'),
  named('tab-on'),
  // A row under the finger or the arrow keys.
  style(
    'list',
    PAGE,
    INK,
    `  bg[SELECTED] = "${ORANGE}"\n  base[SELECTED] = "${ORANGE}"\n  text[SELECTED] = "#ffffff"\n  base[ACTIVE] = "${KEY}"\n  text[ACTIVE] = "${INK}"\n  GtkTreeView::vertical-separator = 8\n  GtkTreeView::horizontal-separator = 10\n`,
  ),
  'class "GtkTreeView" style "list"\n',
  style('scrollbar', '#c9c9ba', INK, '  bg[ACTIVE] = "#ebebdf"\n  GtkRange::slider-width = 26\n  GtkRange::stepper-size = 0\n  GtkRange::trough-border = 0\n'),
  'class "GtkScrollbar" style "scrollbar"\n',
  style('title', PAGE, INK, '  font_name = "Sans Bold 17"\n'),
  named('title'),
  style('faded', PAGE, FADED, '  font_name = "Sans 13"\n'),
  named('faded'),
  style('by', PAGE, FADED, '  font_name = "Sans Bold 12"\n', KEY),
  named('by'),
  ...DEPTHS.map((color, depth) => style(depthName(depth), color, color) + named(depthName(depth))),
  // The menu keeps the white images of the Maemo theme.
  'style "menu" { fg[NORMAL] = "#000000" fg[PRELIGHT] = "#000000" }\nwidget_class "*GtkMenu*" style "menu"\n',
].join('');

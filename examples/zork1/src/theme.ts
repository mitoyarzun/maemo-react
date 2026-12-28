// Green text on black, like a terminal of 1980. A gtkrc text for GTK 2.
const each = (key: string, color: string) =>
  ['NORMAL', 'ACTIVE', 'PRELIGHT', 'SELECTED', 'INSENSITIVE'].map((state) => `  ${key}[${state}] = "${color}"\n`).join('');

const style = (name: string, bg: string, fg: string, more = '') => `
style "${name}" {
  engine "" { }
${each('bg_pixmap', '<none>')}${each('bg', bg)}${each('fg', fg)}${each('base', bg)}${each('text', fg)}  xthickness = 0
  ythickness = 0
  GtkWidget::focus-line-width = 0
${more}}
`;

const BLACK = '#0b0f0b';
const GREEN = '#a6e3a1';
const BRIGHT = '#e8ffe5';
const DARK = '#1e2b1e';

export const THEME = [
  style('screen', BLACK, GREEN, '  font_name = "Sans 15"\n'),
  'class "GtkWidget" style "screen"\nclass "HildonWindow" style "screen"\n',
  style('key', DARK, GREEN, `  bg[ACTIVE] = "${GREEN}"\n  fg[ACTIVE] = "${BLACK}"\n  font_name = "Sans 14"\n`),
  'class "GtkButton" style "key"\nwidget_class "*GtkButton*" style "key"\n',
  style('entry', DARK, BRIGHT, `  base[SELECTED] = "${GREEN}"\n  text[SELECTED] = "${BLACK}"\n  GtkWidget::cursor-color = "${BRIGHT}"\n  font_name = "Monospace 16"\n  xthickness = 6\n  ythickness = 6\n`),
  'class "GtkEntry" style "entry"\n',
  style('scrollbar', DARK, GREEN, '  bg[ACTIVE] = "#121912"\n  GtkRange::slider-width = 22\n  GtkRange::stepper-size = 0\n  GtkRange::trough-border = 0\n'),
  'class "GtkScrollbar" style "scrollbar"\n',
  style('strong', BLACK, BRIGHT, '  font_name = "Sans Bold 15"\n'),
  'widget "*.strong" style "strong"\n',
  // The menu keeps the white images of the Maemo theme.
  'style "menu" { fg[NORMAL] = "#000000" fg[PRELIGHT] = "#000000" }\nwidget_class "*GtkMenu*" style "menu"\n',
].join('');

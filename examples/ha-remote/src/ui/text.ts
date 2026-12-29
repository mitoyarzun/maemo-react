// Pango markup for a label with useMarkup.
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const bold = (text: string) => `<b>${escape(text)}</b>`;
export const small = (text: string) => `<small>${escape(text)}</small>`;

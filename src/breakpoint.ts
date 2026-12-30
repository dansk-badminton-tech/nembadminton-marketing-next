/*
 * Where phone pictures and recordings give way to the desktop ones.
 * Media attributes and scripts cannot read the stylesheet, so this is the same
 * value as --breakpoint-wide in src/styles/global.css: change them together.
 */
const width = '43.75rem'; // 700px

export const wide = `(width >= ${width})`;
export const narrow = `(width < ${width})`;

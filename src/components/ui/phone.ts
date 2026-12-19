/** "+46 70-581 40 98" → "070-581 40 98", the form Swedish visitors expect to read. */
export function phoneLocal(display: string): string {
  return display.replace(/^\+46\s*/, '0');
}

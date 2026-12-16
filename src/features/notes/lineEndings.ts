// A text with only "\n" after a single-line edit keeps the ending seen before.
export function lineEndingOf(text: string, previous: string) {
  if (text.includes("\r\n")) return "\r\n";
  return text.includes("\n") ? "\n" : previous;
}

export function withLineEnding(text: string, ending: string) {
  return ending === "\n" ? text : text.replace(/\n/g, ending);
}

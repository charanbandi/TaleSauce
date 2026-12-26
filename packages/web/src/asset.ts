/** Only the single-file build inlines media. Pages fetches sounds on demand. */
declare const __MEDIA__: Record<string, string> | undefined;
export function asset(path: string) {
  return (typeof __MEDIA__ !== "undefined" && __MEDIA__?.[path]) || import.meta.env.BASE_URL + path;
}

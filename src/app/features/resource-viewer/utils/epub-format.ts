/** The API derives the format from the validated storage object, not the semantic resource type. */
export function isEpubFormat(format: string | null | undefined): boolean {
  return format === 'epub';
}

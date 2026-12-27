/** A title as the address of its anchor: "Why it’s cheap" is at #why-its-cheap. */
export const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[’“”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

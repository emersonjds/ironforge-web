/** `getNextPageParam` for `{ items, total }` envelopes: the next offset, or undefined at the end. */
export function nextPageOffset<Page extends { items: unknown[]; total: number }>(
  lastPage: Page,
  pages: Page[],
): number | undefined {
  const loaded = pages.reduce((count, page) => count + page.items.length, 0);
  return loaded < lastPage.total ? loaded : undefined;
}

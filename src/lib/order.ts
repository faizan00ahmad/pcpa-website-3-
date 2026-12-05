/**
 * Sorts by the number typed beside each item. An item whose number was changed goes ahead of the one
 * that already had that number when it moved up, and behind it when it moved down.
 */
export function byOrder<T>(list: { item: T; order: number; at: number }[]): T[] {
  const lean = (x: { order: number; at: number }) => Math.sign(x.order - (x.at + 1));
  return [...list].sort((a, b) => a.order - b.order || lean(a) - lean(b) || a.at - b.at).map((x) => x.item);
}

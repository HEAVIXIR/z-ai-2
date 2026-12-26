/**
 * Aggregate direct listing counts across a category and every descendant.
 * The input is expected to contain the complete category set for the scope
 * being counted (for example, all active CATALOG categories).
 */
export type CategoryListingCountNode = {
  id: string;
  parentId: string | null;
  listingCount: number;
};

export function aggregateCategoryListingCounts(
  categories: readonly CategoryListingCountNode[],
): Map<string, number> {
  const directCounts = new Map<string, number>();
  const childrenByParent = new Map<string, string[]>();

  for (const category of categories) {
    directCounts.set(category.id, Math.max(0, Number(category.listingCount) || 0));
    if (category.parentId) {
      const siblings = childrenByParent.get(category.parentId) ?? [];
      siblings.push(category.id);
      childrenByParent.set(category.parentId, siblings);
    }
  }

  const totals = new Map<string, number>();
  const visit = (id: string, ancestors: Set<string>): number => {
    const cached = totals.get(id);
    if (cached !== undefined) return cached;
    if (ancestors.has(id)) return 0; // Defensive cycle guard for malformed trees.

    const nextAncestors = new Set(ancestors);
    nextAncestors.add(id);
    const total = (directCounts.get(id) ?? 0) +
      (childrenByParent.get(id) ?? []).reduce(
        (sum, childId) => sum + visit(childId, nextAncestors),
        0,
      );
    totals.set(id, total);
    return total;
  };

  for (const category of categories) visit(category.id, new Set());
  return totals;
}

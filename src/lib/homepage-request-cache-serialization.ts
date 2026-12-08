export type HomepageRequestCacheInput = {
  budgetMin: bigint | null;
  budgetMax: bigint | null;
  deadline: Date | null;
  publishedAt: Date | null;
};

export function serializeHomepageRequestForCache<T extends HomepageRequestCacheInput>(request: T) {
  return {
    ...request,
    budgetMin: request.budgetMin === null ? null : request.budgetMin.toString(),
    budgetMax: request.budgetMax === null ? null : request.budgetMax.toString(),
    deadline: request.deadline?.toISOString() ?? null,
    publishedAt: request.publishedAt?.toISOString() ?? null,
  };
}

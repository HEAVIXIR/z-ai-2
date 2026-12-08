export type HomepageRequestCacheInput = {
  budgetMin: bigint | null;
  budgetMax: bigint | null;
  deadline: Date | string | null;
  publishedAt: Date | string | null;
};

export type HomepageRequestCacheOutput<T extends HomepageRequestCacheInput> = Omit<
  T,
  "budgetMin" | "budgetMax" | "deadline" | "publishedAt"
> & {
  budgetMin: string | null;
  budgetMax: string | null;
  deadline: string | null;
  publishedAt: string | null;
};

export function serializeHomepageRequestForCache<T extends HomepageRequestCacheInput>(
  request: T,
): HomepageRequestCacheOutput<T> {
  return {
    ...request,
    budgetMin: request.budgetMin === null ? null : request.budgetMin.toString(),
    budgetMax: request.budgetMax === null ? null : request.budgetMax.toString(),
    deadline: request.deadline instanceof Date
      ? request.deadline.toISOString()
      : request.deadline,
    publishedAt: request.publishedAt instanceof Date
      ? request.publishedAt.toISOString()
      : request.publishedAt,
  } as HomepageRequestCacheOutput<T>;
}

/**
 * Apply listing-image row changes atomically.
 *
 * The caller validates staged B2 assets and performs external B2 cleanup.
 * This helper repeats ListingImage ownership checks inside the transaction
 * to close the validation/write race for remove, reorder and primary changes.
 */
export async function mutateListingImages(db: any, listingId: string, body: any) {
  const hasAdd = Array.isArray(body.addImages) && body.addImages.length > 0;
  const removeIds = Array.isArray(body.removeImages) ? body.removeImages.map(String) : [];
  const reorderIds = Array.isArray(body.reorderImages) ? body.reorderImages.map(String) : [];
  const primaryId = body.setPrimaryImage == null ? "" : String(body.setPrimaryImage).trim();
  const hasRemove = removeIds.length > 0;
  const hasReorder = reorderIds.length > 0;
  const hasPrimary = primaryId.length > 0;
  if (!hasAdd && !hasRemove && !hasReorder && !hasPrimary) return null;

  if (new Set(removeIds).size !== removeIds.length) {
    throw Object.assign(new Error("Duplicate image IDs in removeImages"), { status: 400 });
  }
  if (new Set(reorderIds).size !== reorderIds.length) {
    throw Object.assign(new Error("Duplicate image IDs in reorderImages"), { status: 400 });
  }
  const removed = new Set(removeIds);
  if (hasPrimary && removed.has(primaryId)) {
    throw Object.assign(new Error("The primary image cannot also be removed"), { status: 400 });
  }
  if (reorderIds.some((imageId) => removed.has(imageId))) {
    throw Object.assign(new Error("An image cannot be removed and reordered in the same request"), { status: 400 });
  }

  const primaryAdditions = hasAdd
    ? body.addImages.filter((image: any) => image?.isPrimary === true)
    : [];
  if (primaryAdditions.length > 1 || (hasPrimary && primaryAdditions.length > 0)) {
    throw Object.assign(new Error("Only one primary image may be selected per request"), { status: 400 });
  }

  return db.$transaction(async (tx: any) => {
    const referencedIds = [...new Set([...removeIds, ...(hasPrimary ? [primaryId] : []), ...reorderIds])];
    if (referencedIds.length) {
      const ownedImages = await tx.listingImage.findMany({
        where: { listingId, id: { in: referencedIds } },
        select: { id: true },
      });
      const ownedIds = new Set(ownedImages.map((image: any) => String(image.id)));
      if (referencedIds.some((imageId) => !ownedIds.has(imageId))) {
        throw Object.assign(new Error("One or more images no longer belong to this listing"), { status: 400 });
      }
    }

    if (hasAdd) {
      const existingCount = await tx.listingImage.count({ where: { listingId } });
      const finalCount = existingCount - removeIds.length + body.addImages.length;
      if (finalCount > 10 || finalCount < 0) {
        throw Object.assign(new Error("A listing may have at most 10 images"), { status: 400 });
      }
      if (primaryAdditions.length > 0) {
        await tx.listingImage.updateMany({ where: { listingId }, data: { isPrimary: false } });
      }
      await tx.listingImage.createMany({
        data: body.addImages.map((image: any, index: number) => ({
          listingId,
          url: String(image.url ?? image),
          alt: typeof image.alt === "string" ? image.alt : null,
          isPrimary: image.isPrimary === true || (!primaryAdditions.length && existingCount === 0 && index === 0),
          sortOrder: Number.isSafeInteger(image.sortOrder) && image.sortOrder >= 0
            ? image.sortOrder
            : existingCount + index,
        })),
      });
    }

    if (hasRemove) {
      await tx.listingImage.deleteMany({ where: { listingId, id: { in: removeIds } } });
    }

    if (hasPrimary) {
      await tx.listingImage.updateMany({ where: { listingId }, data: { isPrimary: false } });
      const selected = await tx.listingImage.updateMany({
        where: { listingId, id: primaryId },
        data: { isPrimary: true },
      });
      if (selected.count !== 1) {
        throw Object.assign(new Error("Unable to select the primary image"), { status: 400 });
      }
    } else if (hasRemove) {
      const currentPrimary = await tx.listingImage.findFirst({
        where: { listingId, isPrimary: true },
        select: { id: true },
      });
      if (!currentPrimary) {
        const fallback = await tx.listingImage.findFirst({
          where: { listingId },
          orderBy: { sortOrder: "asc" },
          select: { id: true },
        });
        if (fallback) {
          await tx.listingImage.updateMany({
            where: { listingId, id: fallback.id },
            data: { isPrimary: true },
          });
        }
      }
    }

    if (hasReorder) {
      for (let index = 0; index < reorderIds.length; index++) {
        await tx.listingImage.updateMany({
          where: { listingId, id: reorderIds[index] },
          data: { sortOrder: index },
        });
      }
    }

    return { added: hasAdd, removed: hasRemove, primary: hasPrimary, reordered: hasReorder };
  });
}

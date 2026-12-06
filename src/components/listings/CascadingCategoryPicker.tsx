"use client";

export type CategoryPathItem = {
  id: string;
  name: string;
  slug?: string;
  icon?: string | null;
  children?: CategoryPathItem[];
};

type Props = {
  roots: CategoryPathItem[];
  value: string;
  selectedPath?: CategoryPathItem[];
  transactionType: string;
  wantedIntent: "SALE" | "RENT" | "SALE_AND_RENT";
};

/**
 * Step 2 uses ordinary same-origin links for category selection.
 * This intentionally works before and without React hydration: every click
 * asks the server to render the next level and validate the selected path.
 */
export default function CascadingCategoryPicker({
  roots,
  value,
  selectedPath = [],
  transactionType,
  wantedIntent,
}: Props) {
  const levels: CategoryPathItem[][] = [roots];
  for (const parent of selectedPath) {
    const children = parent.children ?? [];
    if (children.length === 0) break;
    levels.push(children);
  }

  const selectedPathLabel = selectedPath.map((item) => item.name).join(" / ");

  const hrefFor = (node: CategoryPathItem, level: number) => {
    const nextPath = [...selectedPath.slice(0, level), node];
    const params = new URLSearchParams({
      step: "2",
      transactionType,
      wantedIntent,
      categoryPath: nextPath.map((item) => item.id).join(","),
    });
    return `/listings/new?${params.toString()}`;
  };

  return (
    <div data-testid="category-picker" data-native-fallback="enabled" className="space-y-5">
      {levels.map((options, level) => {
        const selectedId = selectedPath[level]?.id ?? "";
        const title = level === 0 ? "دسته اصلی" : `سطح ${level + 1} دسته‌بندی`;
        return (
          <section key={level} className={level > 0 ? "border-t border-white/10 pt-5" : ""}>
            <label className="mb-2 block text-xs font-bold text-white/60">{title}</label>
            <div className="flex flex-wrap gap-2">
              {options.map((option) => {
                const selected = selectedId === option.id;
                return (
                  <a
                    key={option.id}
                    href={hrefFor(option, level)}
                    aria-current={selected ? "step" : undefined}
                    data-category-name={option.name}
                    data-category-id={option.id}
                    className={`inline-flex cursor-pointer items-center rounded-xl border px-4 py-2.5 text-xs font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F58220] ${
                      selected
                        ? "border-[#F58220] bg-[#F58220]/15 text-[#F58220]"
                        : "border-white/10 bg-black/30 text-white/65 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {level === 0 && option.icon ? <span className="ml-1">{option.icon}</span> : null}
                    {option.name}
                  </a>
                );
              })}
            </div>
          </section>
        );
      })}

      {selectedPath.length > 0 && (
        <div className="rounded-xl border border-[#F58220]/20 bg-[#F58220]/[0.04] p-3 text-[11px] text-white/60">
          مسیر انتخاب‌شده: <span className="font-bold text-[#F58220]">{selectedPathLabel}</span>
          {!value && (
            <p className="mt-2 text-white/45">برای ادامه، آخرین زیرشاخه را انتخاب کنید؛ ثبت روی دستهٔ مادر مجاز نیست.</p>
          )}
        </div>
      )}
    </div>
  );
}

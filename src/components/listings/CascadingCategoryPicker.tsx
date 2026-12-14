"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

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
  transactionType: string;
  wantedIntent?: string;
  selectedPath?: CategoryPathItem[];
  onChange: (id: string, path: CategoryPathItem[]) => void;
};

export default function CascadingCategoryPicker({
  roots,
  value,
  transactionType,
  wantedIntent,
  selectedPath,
  onChange,
}: Props) {
  const [path, setPath] = useState<CategoryPathItem[]>(selectedPath ?? []);
  const [childrenByParent, setChildrenByParent] = useState<Record<string, CategoryPathItem[]>>(() =>
    Object.fromEntries(
      (selectedPath ?? [])
        .filter((item) => Array.isArray(item.children))
        .map((item) => [item.id, item.children ?? []]),
    ),
  );
  const [hydrated, setHydrated] = useState(false);
  const [loadingParent, setLoadingParent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    setHydrated(true);
  }, []);

  // Restore the selected hierarchy when the user returns to this wizard step.
  useEffect(() => {
    const restoredPath = selectedPath ?? [];
    setPath((current) =>
      current.map((item) => item.id).join("/") === restoredPath.map((item) => item.id).join("/")
        ? current
        : restoredPath,
    );

    let alive = true;
    (async () => {
      const hydrated: Record<string, CategoryPathItem[]> = {};
      await Promise.all(restoredPath.map(async (node) => {
        if (node.children) {
          hydrated[node.id] = node.children;
          return;
        }
        try {
          const response = await fetch(`/api/taxonomy/categories/${encodeURIComponent(node.id)}`, {
            cache: "no-store",
          });
          if (!response.ok) return;
          const payload = await response.json() as { category?: { children?: CategoryPathItem[] } };
          hydrated[node.id] = payload.category?.children ?? [];
        } catch {
          // Keep the saved selection visible even if a child list cannot be restored.
        }
      }));
      if (alive) setChildrenByParent((current) => ({ ...current, ...hydrated }));
    })();
    return () => {
      alive = false;
    };
  }, [selectedPath]);

  const levels = useMemo(() => {
    const result: CategoryPathItem[][] = [roots];
    for (const parent of path) {
      const children = childrenByParent[parent.id] ?? parent.children ?? [];
      if (children.length === 0) break;
      result.push(children);
    }
    return result;
  }, [roots, path, childrenByParent]);

  const select = async (node: CategoryPathItem, level: number) => {
    const currentRequest = ++requestId.current;
    setLoadingParent(null);
    const nextPath = [...path.slice(0, level), node];
    setPath(nextPath);
    setError(null);

    // A category is submittable only when it is a terminal node.
    // Clear the parent selection while checking whether it has children.
    onChange("", nextPath);

    const embedded = node.children;
    if (embedded) {
      setChildrenByParent((current) => ({ ...current, [node.id]: embedded }));
      if (embedded.length === 0) onChange(node.id, nextPath);
      return;
    }

    if (Object.prototype.hasOwnProperty.call(childrenByParent, node.id)) {
      const cachedChildren = childrenByParent[node.id] ?? [];
      if (cachedChildren.length === 0) onChange(node.id, nextPath);
      return;
    }

    setLoadingParent(node.id);
    try {
      const response = await fetch(`/api/taxonomy/categories/${encodeURIComponent(node.id)}`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error("بارگذاری زیر‌دسته‌ها ناموفق بود.");
      const payload = await response.json() as {
        category?: { children?: CategoryPathItem[] };
      };
      if (currentRequest !== requestId.current) return;
      const children = payload.category?.children ?? [];
      setChildrenByParent((current) => ({ ...current, [node.id]: children }));
      if (children.length === 0) onChange(node.id, nextPath);
    } catch (cause) {
      if (currentRequest === requestId.current) {
        setError(cause instanceof Error ? cause.message : "خطا در دریافت دسته‌بندی‌ها");
      }
    } finally {
      if (currentRequest === requestId.current) setLoadingParent(null);
    }
  };

  const selectedPathLabel = path.map((item) => item.name).join(" / ");

  return (
    <div data-testid="category-picker" data-hydrated={hydrated ? "true" : "false"} data-native-fallback="enabled" className="space-y-5">
      {levels.map((options, level) => {
        const selectedId = path[level]?.id ?? "";
        const title = level === 0 ? "دسته اصلی" : `سطح ${level + 1} دسته‌بندی`;
        return (
          <section key={level} className={level > 0 ? "border-t border-white/10 pt-5" : ""}>
            <label className="mb-2 block text-xs font-bold text-white/60">{title}</label>
            <div className="flex flex-wrap gap-2">
              {options.map((option) => {
                const isSelected = selectedId === option.id;
                const pathIds = [...path.slice(0, level), option].map((item) => item.id).join(",");
                // Build a real href so the category link works without JavaScript.
                // The native GET form submits selectCategoryPath for server restoration.
                const href = `?step=2&transactionType=${encodeURIComponent(transactionType)}${wantedIntent ? `&wantedIntent=${encodeURIComponent(wantedIntent)}` : ""}&selectCategoryPath=${encodeURIComponent(pathIds)}`;
                return (
                  <a
                    key={option.id}
                    href={href}
                    onClick={(event) => {
                      event.preventDefault();
                      void select(option, level);
                    }}
                    aria-pressed={isSelected}
                    data-category-name={option.name}
                    data-category-id={option.id}
                    className={`rounded-xl border px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                      isSelected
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
            {loadingParent && path[level]?.id === loadingParent && (
              <p className="mt-2 flex items-center gap-2 text-xs text-white/45">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                در حال دریافت سطح بعدی…
              </p>
            )}
          </section>
        );
      })}

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/[0.06] p-3 text-xs text-red-300">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              const failedParent = path[path.length - 1];
              if (failedParent) void select(failedParent, path.length - 1);
            }}
            className="mt-2 rounded-lg border border-red-300/30 px-3 py-1.5 font-bold hover:bg-red-300/10"
          >
            تلاش مجدد برای دریافت زیر‌دسته‌ها
          </button>
        </div>
      )}

      {path.length > 0 && (
        <div className="rounded-xl border border-[#F58220]/20 bg-[#F58220]/[0.04] p-3 text-[11px] text-white/60">
          مسیر انتخاب‌شده: <span className="font-bold text-[#F58220]">{selectedPathLabel}</span>
          {!value && !loadingParent && !error && (
            <p className="mt-2 text-white/45">برای ادامه، آخرین زیرشاخه را انتخاب کنید؛ ثبت روی دستهٔ مادر مجاز نیست.</p>
          )}
        </div>
      )}
    </div>
  );
}

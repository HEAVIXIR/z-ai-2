/** Canonical public navigation shown before an administrator customizes it. */
export const DEFAULT_SITE_MENU = [
  { title: "خانه", href: "/", icon: "home", order: 0 },
  { title: "آگهی‌ها", href: "/listings", icon: "list", order: 1 },
  { title: "درخواست خرید", href: "/requests/new", icon: "shopping-cart", order: 2 },
  { title: "برندها", href: "/listings", icon: "tag", order: 3 },
  { title: "دسته‌بندی‌ها", href: "/listings", icon: "grid", order: 4 },
  { title: "بلاگ", href: "/knowledge", icon: "book", order: 5 },
  { title: "درباره ما", href: "/#about", icon: "info", order: 6 },
  { title: "تماس با ما", href: "/#contact", icon: "phone", order: 7 },
] as const;

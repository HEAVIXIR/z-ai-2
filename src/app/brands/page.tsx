import type { Metadata } from "next";
import BrandDirectoryClient from "./BrandDirectoryClient";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "دایرکتوری برندهای صنعتی و ماشین‌آلات | HEAVIX",
  description: "دایرکتوری برندهای ماشین‌آلات، قطعات، تجهیزات و صنایع مختلف؛ جستجو و مشاهده آگهی‌های هر برند در بازار صنعتی هویکس.",
  alternates: { canonical: "/brands" },
  openGraph: {
    title: "دایرکتوری برندهای صنعتی | هویکس",
    description: "جستجو و مرور برندهای صنعتی و آگهی‌های مرتبط.",
    type: "website",
    locale: "fa_IR",
  },
};

export default function BrandsDirectoryPage() {
  return <BrandDirectoryClient />;
}

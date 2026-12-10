"use client";

import { useEffect, useState } from "react";
import InteractiveLocationMap from "@/components/listings/InteractiveLocationMap";
import { Loader2, MapPin } from "lucide-react";

/* ============================================================
   LocationPicker — cascading country / province / city dropdowns.

   Fetches from /api/locations:
   - GET /api/locations                       → countries
   - GET /api/locations?country=<code|id>     → provinces
   - GET /api/locations?province=<id>         → cities

   Default country = ایران (IR). When the parent doesn't supply a
   countryId, we auto-select Iran once the country list loads.
   ============================================================ */

export type LocationValue = {
  countryId: string;
  provinceId: string;
  cityId: string;
  // P0-B: resolved display names for the review screen. Populated by
  // the LocationPicker when the user selects a country/province/city,
  // so the wizard's Step 7 review can show human-readable names instead
  // of raw cuid IDs.
  countryLabel?: string;
  provinceLabel?: string;
  cityLabel?: string;
  latitude?: string;
  longitude?: string;
};

type Country = { id: string; name: string; nameEn: string | null; code: string | null };
type Province = { id: string; name: string; nameEn: string | null; code: string | null; countryId: string };
type City = {
  id: string;
  name: string;
  nameEn: string | null;
  provinceId: string;
  latitude: number | null;
  longitude: number | null;
};

const selectCls =
  "h-11 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-white outline-none transition focus:border-[#F58220] focus:shadow-[0_0_0_3px_rgba(245,130,32,.12)]";
const labelCls = "mb-1.5 block text-xs font-bold text-white/60";

export default function LocationPicker({
  value,
  onChange,
  showExactPoint = true,
}: {
  value: LocationValue;
  onChange: (v: LocationValue) => void;
  showExactPoint?: boolean;
}) {
  const [countries, setCountries] = useState<Country[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [provincesCountryId, setProvincesCountryId] = useState("");
  const [cities, setCities] = useState<City[]>([]);
  const [mapCenter, setMapCenter] = useState<{ latitude: number; longitude: number; cityId: string } | null>(null);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [countryError, setCountryError] = useState(false);
  const [provinceError, setProvinceError] = useState(false);
  const [cityError, setCityError] = useState(false);
  const [countryRetry, setCountryRetry] = useState(0);
  const [provinceRetry, setProvinceRetry] = useState(0);
  const [cityRetry, setCityRetry] = useState(0);

  const latitude = value.latitude?.trim() ? Number(value.latitude) : NaN;
  const longitude = value.longitude?.trim() ? Number(value.longitude) : NaN;
  const hasValidExactPoint =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;
  const exactPointOpenUrl = hasValidExactPoint
    ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=15/${latitude}/${longitude}`
    : "";

  // 1) Load country list (default to ایران)
  useEffect(() => {
    let alive = true;
    setLoadingCountries(true);
    setCountryError(false);
    (async () => {
      try {
        const res = await fetch("/api/locations?includeDefaultProvinces=1", { cache: "no-store" });
        if (!res.ok) throw new Error("fetch failed");
        const data = (await res.json()) as {
          countries: Country[];
          country: { id: string } | null;
          provinces: Province[];
        };
        if (!alive) return;
        const countryList = data.countries ?? [];
        setCountries(countryList);
        if (countryList.length === 0) {
          setCountryError(true);
          return;
        }
        if (!value.countryId) {
          const defaultCountry =
            countryList.find((c) => c.id === data.country?.id) ??
            countryList.find((c) => c.code === "IR" || c.name === "ایران") ??
            countryList[0];
          const initialProvinces = data.country?.id === defaultCountry.id
            ? data.provinces ?? []
            : [];
          setProvinces(initialProvinces);
          setProvincesCountryId(data.country?.id === defaultCountry.id ? defaultCountry.id : "");
          onChange({
            ...value,
            countryId: defaultCountry.id,
            provinceId: "",
            cityId: "",
            countryLabel: defaultCountry.name,
            provinceLabel: undefined,
            cityLabel: undefined,
            latitude: "",
            longitude: "",
          });
        }
      } catch {
        if (alive) setCountryError(true);
      } finally {
        if (alive) setLoadingCountries(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [countryRetry]);

  // 2) Load provinces when country changes
  useEffect(() => {
    if (!value.countryId) {
      setProvinces([]);
      setProvincesCountryId("");
      setCities([]);
      setLoadingProvinces(false);
      setLoadingCities(false);
      setProvinceError(false);
      setCityError(false);
      return;
    }
    if (provincesCountryId === value.countryId) {
      setLoadingProvinces(false);
      return;
    }
    let alive = true;
    setProvinceError(false);
    setLoadingProvinces(true);
    (async () => {
      try {
        const country = countries.find((c) => c.id === value.countryId);
        const code = country?.code ?? country?.name ?? value.countryId;
        const res = await fetch(`/api/locations?country=${encodeURIComponent(code)}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("fetch failed");
        const data = (await res.json()) as { provinces: Province[] };
        if (!alive) return;
        setProvinces(data.provinces ?? []);
        setProvincesCountryId(value.countryId);
        if ((data.provinces ?? []).length === 0) setProvinceError(true);
        // If the current provinceId is no longer valid, clear it
        if (value.provinceId && !(data.provinces ?? []).some((p) => p.id === value.provinceId)) {
          onChange({ ...value, provinceId: "", cityId: "", provinceLabel: undefined, cityLabel: undefined });
        }
      } catch {
        if (alive) {
          setProvinces([]);
          setProvinceError(true);
        }
      } finally {
        if (alive) setLoadingProvinces(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [value.countryId, countryRetry, provinceRetry, provincesCountryId]);

  // 3) Load cities when province changes
  useEffect(() => {
    if (!value.provinceId) {
      setCities([]);
      setLoadingCities(false);
      setCityError(false);
      return;
    }
    let alive = true;
    setCityError(false);
    setLoadingCities(true);
    (async () => {
      try {
        const res = await fetch(
          `/api/locations?province=${encodeURIComponent(value.provinceId)}`,
          { cache: "no-store" },
        );
        if (!res.ok) throw new Error("fetch failed");
        const data = (await res.json()) as { cities: City[] };
        if (!alive) return;
        const cityRows = data.cities ?? [];
        setCities(cityRows);
        if (cityRows.length === 0) setCityError(true);
        const selectedCity = cityRows.find((city) => city.id === value.cityId);
        setMapCenter(
          selectedCity &&
          Number.isFinite(selectedCity.latitude) &&
          Number.isFinite(selectedCity.longitude)
            ? { latitude: Number(selectedCity.latitude), longitude: Number(selectedCity.longitude), cityId: selectedCity.id }
            : null,
        );
        if (value.cityId && !selectedCity) {
          onChange({ ...value, cityId: "", cityLabel: undefined });
        }
      } catch {
        if (alive) {
          setCities([]);
          setCityError(true);
        }
      } finally {
        if (alive) setLoadingCities(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [value.provinceId, cityRetry]);

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {/* Country */}
      <div>
        <label className={labelCls}>
          <MapPin className="ml-1 inline h-3 w-3 text-[#F58220]" />
          کشور
        </label>
        <div className="relative">
          <select
            value={value.countryId}
            onChange={(e) => {
              const selected = countries.find((c) => c.id === e.target.value);
              setMapCenter(null);
              onChange({ ...value, countryId: e.target.value, provinceId: "", cityId: "", countryLabel: selected?.name, provinceLabel: undefined, cityLabel: undefined, latitude: "", longitude: "" });
            }}
            className={selectCls}
            disabled={loadingCountries}
          >
            <option value="">
              {loadingCountries ? "بارگذاری…" : "انتخاب کنید"}
            </option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {loadingCountries && (
            <Loader2 className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#F58220]" />
          )}
        </div>
        {countryError && (
          <p role="alert" className="mt-2 text-xs text-red-300">
            فهرست کشورها دریافت نشد یا هنوز داده‌ای در آن ثبت نشده است.
            <button type="button" onClick={() => setCountryRetry((current) => current + 1)} className="mr-2 underline">تلاش مجدد</button>
          </p>
        )}
      </div>

      {/* Province */}
      <div>
        <label className={labelCls}>استان</label>
        <div className="relative">
          <select
            value={value.provinceId}
            onChange={(e) => {
              const selected = provinces.find((p) => p.id === e.target.value);
              setMapCenter(null);
              onChange({
                countryId: value.countryId,
                countryLabel: value.countryLabel,
                provinceId: e.target.value,
                provinceLabel: selected?.name,
                cityId: "",
                cityLabel: undefined,
                latitude: "",
                longitude: "",
              });
            }}
            className={selectCls}
            disabled={loadingProvinces || !value.countryId}
          >
            <option value="">
              {!value.countryId
                ? "ابتدا کشور را انتخاب کنید"
                : loadingProvinces
                  ? "بارگذاری…"
                  : "انتخاب کنید"}
            </option>
            {provinces.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {loadingProvinces && (
            <Loader2 className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#F58220]" />
          )}
        </div>
        {provinceError && (
          <p role="alert" className="mt-2 text-xs text-red-300">
            فهرست استان‌های این کشور دریافت نشد یا خالی است.
            <button type="button" onClick={() => setProvinceRetry((current) => current + 1)} className="mr-2 underline">تلاش مجدد</button>
          </p>
        )}
      </div>

      {/* City */}
      <div>
        <label className={labelCls}>شهر</label>
        <div className="relative">
          <select
            value={value.cityId}
            onChange={(e) => {
              const selected = cities.find((c) => c.id === e.target.value);
              setMapCenter(
                selected &&
                Number.isFinite(selected.latitude) &&
                Number.isFinite(selected.longitude)
                  ? { latitude: Number(selected.latitude), longitude: Number(selected.longitude), cityId: selected.id }
                  : null,
              );
              onChange({
                countryId: value.countryId,
                countryLabel: value.countryLabel,
                provinceId: value.provinceId,
                provinceLabel: value.provinceLabel,
                cityId: e.target.value,
                cityLabel: selected?.name,
                latitude: "",
                longitude: "",
              });
            }}
            className={selectCls}
            disabled={loadingCities || !value.provinceId}
          >
            <option value="">
              {!value.provinceId
                ? "ابتدا استان را انتخاب کنید"
                : loadingCities
                  ? "بارگذاری…"
                  : "انتخاب کنید"}
            </option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {loadingCities && (
            <Loader2 className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#F58220]" />
          )}
        </div>
        {cityError && (
          <p role="alert" className="mt-2 text-xs text-red-300">
            فهرست شهرهای این استان دریافت نشد یا خالی است.
            <button type="button" onClick={() => setCityRetry((current) => current + 1)} className="mr-2 underline">تلاش مجدد</button>
          </p>
        )}
      </div>
      {showExactPoint && (
      <div className="sm:col-span-3 rounded-2xl border border-white/10 bg-black/20 p-4">
        <div className="mb-2 text-xs font-bold text-white/75">نقطهٔ دقیق محل دستگاه (اختیاری)</div>
        {value.cityId && !mapCenter && (
          <p role="status" className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/5 px-3 py-2 text-[11px] leading-5 text-amber-200/90">
            مختصات مرکز این شهر هنوز در کاتالوگ جغرافیایی ثبت نشده است؛ فعلاً می‌توانید نقشه را دستی جابه‌جا کنید. با تکمیل دادهٔ مختصات شهرها، انتقال خودکار برای این شهر نیز فعال می‌شود.
          </p>
        )}
        <p className="mb-3 text-[11px] leading-6 text-white/45">
          اگر مختصات مرکز شهر در کاتالوگ نقشه موجود باشد، نقشه روی همان شهر قرار می‌گیرد. سپس محل دقیق دستگاه را روی نقشه انتخاب کنید؛ مرکز شهر به‌عنوان نقطهٔ دقیق ثبت نمی‌شود.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelCls}>
            عرض جغرافیایی (Latitude)
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="-90"
              max="90"
              value={value.latitude ?? ""}
              onChange={(event) => onChange({ ...value, latitude: event.target.value })}
              placeholder="مثلاً 35.6892"
              className={selectCls + " mt-1.5"}
            />
          </label>
          <label className={labelCls}>
            طول جغرافیایی (Longitude)
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="-180"
              max="180"
              value={value.longitude ?? ""}
              onChange={(event) => onChange({ ...value, longitude: event.target.value })}
              placeholder="مثلاً 51.3890"
              className={selectCls + " mt-1.5"}
            />
          </label>
        </div>
        {(Boolean(value.latitude?.trim()) !== Boolean(value.longitude?.trim())) && (
          <p role="alert" className="mt-2 text-xs text-red-300">برای ثبت نقطهٔ دقیق، هر دو مختصات عرض و طول باید وارد شوند.</p>
        )}
        {hasValidExactPoint && (
          <p className="mt-2 text-[11px] text-emerald-300">
            نقطهٔ انتخاب‌شده: {latitude.toFixed(6)} ، {longitude.toFixed(6)}
          </p>
        )}
        {((!value.latitude?.trim() && !value.longitude?.trim()) || hasValidExactPoint) && (
          <InteractiveLocationMap
            latitude={value.latitude}
            longitude={value.longitude}
            centerLatitude={mapCenter?.latitude}
            centerLongitude={mapCenter?.longitude}
            centerKey={mapCenter?.cityId}
            onChange={(point) => onChange({
              ...value,
              latitude: point.latitude.toFixed(6),
              longitude: point.longitude.toFixed(6),
            })}
            onClear={() => onChange({ ...value, latitude: "", longitude: "" })}
          />
        )}
        {hasValidExactPoint && (
          <a
            href={exactPointOpenUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex text-[11px] font-bold text-[#F58220] underline underline-offset-4"
          >
            بازکردن نقطه در نقشهٔ کامل
          </a>
        )}
        {value.latitude?.trim() && value.longitude?.trim() && !hasValidExactPoint && (
          <p role="alert" className="mt-2 text-xs text-red-300">
            مختصات واردشده خارج از محدودهٔ معتبر جغرافیایی است.
          </p>
        )}
      </div>
      )}
    </div>
  );
}

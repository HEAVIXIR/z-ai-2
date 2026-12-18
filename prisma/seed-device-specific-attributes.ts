import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const EXPECTED_SYSTEM_IDENTIFIER = "7701427422680793119";

type AttributeSpec = {
  key: string; name: string; nameEn: string; type: string; unit?: string;
  required?: boolean; filterable?: boolean; searchable?: boolean; sortable?: boolean;
  options?: Array<{ value: string; label: string }>;
};

const shared: AttributeSpec[] = [
  { key: "device-engine-power", name: "قدرت موتور", nameEn: "Engine Power", type: "DECIMAL", unit: "اسب بخار", filterable: true, sortable: true },
  { key: "device-operating-weight", name: "وزن عملیاتی", nameEn: "Operating Weight", type: "DECIMAL", unit: "تن", filterable: true, sortable: true },
  { key: "device-serial-number", name: "شماره سریال / شاسی", nameEn: "Serial / PIN", type: "TEXT", searchable: true },
  { key: "device-fuel-type", name: "نوع سوخت", nameEn: "Fuel Type", type: "SELECT", filterable: true, options: [
    { value: "diesel", label: "دیزل" }, { value: "gasoline", label: "بنزین" },
    { value: "electric", label: "برقی" }, { value: "hybrid", label: "هیبرید" }, { value: "lpg", label: "گاز" },
  ] },
];

const n = (key: string, name: string, nameEn: string, unit?: string, filterable = true): AttributeSpec =>
  ({ key, name, nameEn, type: "DECIMAL", unit, filterable, sortable: filterable });
const s = (key: string, name: string, nameEn: string, options?: string[]): AttributeSpec =>
  ({ key, name, nameEn, type: options?.length ? "SELECT" : "TEXT", filterable: !!options,
     options: options?.map((value) => ({ value, label: value })) });

const deviceCatalog: Record<string, AttributeSpec[]> = {
  "Excavator": [
    n("excavator-bucket-capacity", "ظرفیت باکت", "Bucket Capacity", "متر مکعب"),
    n("excavator-digging-depth", "حداکثر عمق حفاری", "Maximum Digging Depth", "متر"),
    n("excavator-reach", "حداکثر دسترسی", "Maximum Reach", "متر"),
    n("excavator-arm-length", "طول بازو", "Arm Length", "متر"),
    s("excavator-undercarriage", "نوع زیربندی", "Undercarriage", ["زنجیری", "چرخ لاستیکی"]),
  ],
  "Mining Excavator": [
    n("mining-excavator-bucket", "ظرفیت باکت معدنی", "Mining Bucket Capacity", "متر مکعب"),
    n("mining-excavator-digging-depth", "عمق حفاری", "Digging Depth", "متر"),
    s("mining-excavator-undercarriage", "نوع زیربندی", "Undercarriage", ["زنجیری", "چرخ لاستیکی"]),
  ],
  "Wheel Loader": [
    n("loader-bucket-capacity", "ظرفیت باکت", "Bucket Capacity", "متر مکعب"),
    n("loader-dump-clearance", "ارتفاع تخلیه", "Dump Clearance", "متر"),
    n("loader-breakout-force", "نیروی شکست", "Breakout Force", "کیلو نیوتن"),
    s("loader-axle", "نوع محور", "Axle Type", ["صلب", "مفصلی"]),
  ],
  "Skid Steer Loader": [
    n("skid-steer-rated-operating-capacity", "ظرفیت عملیاتی مجاز", "Rated Operating Capacity", "کیلوگرم"),
    n("skid-steer-tipping-load", "بار واژگونی", "Tipping Load", "کیلوگرم"),
    n("skid-steer-hydraulic-flow", "دبی هیدرولیک", "Hydraulic Flow", "لیتر بر دقیقه"),
  ],
  "Compactor": [
    n("compactor-drum-width", "عرض درام", "Drum Width", "میلی‌متر"),
    n("compactor-vibration-frequency", "فرکانس ارتعاش", "Vibration Frequency", "هرتز"),
    n("compactor-amplitude", "دامنه ارتعاش", "Vibration Amplitude", "میلی‌متر"),
  ],
  "Telehandler": [
    n("telehandler-lift-capacity", "ظرفیت بالابری", "Lift Capacity", "تن"),
    n("telehandler-lift-height", "حداکثر ارتفاع بالابری", "Maximum Lift Height", "متر"),
    n("telehandler-forward-reach", "دسترسی افقی", "Forward Reach", "متر"),
  ],
  "Backhoe Loader": [
    n("backhoe-digging-depth", "عمق حفاری بکهو", "Backhoe Digging Depth", "متر"),
    n("backhoe-loader-bucket", "ظرفیت باکت جلو", "Front Loader Bucket", "متر مکعب"),
    n("backhoe-excavator-bucket", "ظرفیت باکت عقب", "Rear Excavator Bucket", "متر مکعب"),
  ],
  "Bulldozer": [
    n("dozer-blade-width", "عرض تیغه", "Blade Width", "متر"),
    s("dozer-blade-type", "نوع تیغه", "Blade Type", ["Straight", "U-Blade", "Semi-U", "Angle"]),
    s("dozer-ripper", "ریپر", "Ripper", ["ندارد", "تک‌شاخه", "چندشاخه"]),
    n("dozer-ground-pressure", "فشار بر زمین", "Ground Pressure", "کیلوپاسکال"),
  ],
  "Motor Grader": [
    n("grader-moldboard-width", "عرض تیغه وسط", "Moldboard Width", "متر"),
    n("grader-articulation-angle", "زاویه مفصل", "Articulation Angle", "درجه"),
    n("grader-front-blade-width", "عرض تیغه جلو", "Front Blade Width", "متر"),
  ],
  "Crane": [
    n("crane-max-lift-capacity", "حداکثر ظرفیت بالابری", "Maximum Lift Capacity", "تن"),
    n("crane-boom-length", "حداکثر طول بوم", "Maximum Boom Length", "متر"),
    n("crane-lifting-height", "حداکثر ارتفاع بالابری", "Maximum Lifting Height", "متر"),
    s("crane-type", "نوع جرثقیل", "Crane Type", ["موبایل", "برجی", "دروازه‌ای", "زنجیری", "کامیونی"]),
  ],
  "Forklift": [
    n("forklift-lift-capacity", "ظرفیت باربرداری", "Rated Lift Capacity", "تن"),
    n("forklift-lift-height", "حداکثر ارتفاع بالابری", "Maximum Lift Height", "متر"),
    n("forklift-free-lift", "ارتفاع آزاد", "Free Lift", "متر"),
    s("forklift-mast-type", "نوع دکل", "Mast Type", ["دو مرحله‌ای", "سه مرحله‌ای", "چهار مرحله‌ای"]),
  ],
  "Reach Truck": [
    n("reach-truck-lift-capacity", "ظرفیت باربرداری", "Rated Capacity", "تن"),
    n("reach-truck-lift-height", "ارتفاع بالابری", "Lift Height", "متر"),
    n("reach-truck-aisle-width", "عرض راهرو کاری", "Aisle Width", "میلی‌متر"),
  ],
  "Stackers": [
    n("stacker-lift-capacity", "ظرفیت باربرداری", "Rated Capacity", "کیلوگرم"),
    n("stacker-lift-height", "ارتفاع بالابری", "Lift Height", "متر"),
    s("stacker-drive", "نوع حرکت", "Drive Type", ["دستی", "نیمه‌برقی", "تمام‌برقی"]),
  ],
  "Mining Dump Truck": [
    n("mining-truck-payload", "ظرفیت بار مفید", "Payload Capacity", "تن"),
    n("mining-truck-body-volume", "حجم اتاق بار", "Body Volume", "متر مکعب"),
    n("mining-truck-max-speed", "حداکثر سرعت", "Maximum Speed", "کیلومتر بر ساعت"),
    s("mining-truck-drive", "آرایش انتقال قدرت", "Drive Configuration", ["4x2", "4x4", "6x4", "6x6", "8x4", "8x8"]),
  ],
  "Rigid Dump Truck": [
    n("rigid-truck-payload", "ظرفیت بار مفید", "Payload Capacity", "تن"),
    n("rigid-truck-body-volume", "حجم اتاق بار", "Body Volume", "متر مکعب"),
    n("rigid-truck-tire-diameter", "قطر تایر", "Tire Diameter", "اینچ"),
  ],
  "Articulated Dump Truck": [
    n("adt-payload", "ظرفیت بار مفید", "Payload Capacity", "تن"),
    n("adt-body-volume", "حجم اتاق بار", "Body Volume", "متر مکعب"),
    s("adt-traction", "سیستم کشش", "Traction", ["شش چرخ محرک", "تمام چرخ محرک"]),
  ],
  "Drilling Machine": [
    n("drill-depth-capacity", "عمق حفاری", "Drilling Depth", "متر"),
    n("drill-hole-diameter", "قطر گمانه", "Hole Diameter", "میلی‌متر"),
    n("drill-air-flow", "دبی هوای کمپرسور", "Compressor Air Flow", "متر مکعب بر دقیقه"),
    s("drill-method", "روش حفاری", "Drilling Method", ["DTH", "Rotary", "Top Hammer", "Core"]),
  ],
  "Crusher": [
    s("crusher-type", "نوع سنگ‌شکن", "Crusher Type", ["فکی", "مخروطی", "ضربه‌ای", "چکشی", "ژیراتوری"]),
    n("crusher-capacity", "ظرفیت تولید", "Throughput Capacity", "تن بر ساعت"),
    n("crusher-feed-opening", "دهانه ورودی", "Feed Opening", "میلی‌متر"),
    n("crusher-output-size", "اندازه محصول خروجی", "Output Size", "میلی‌متر"),
  ],
  "Screening Machine": [
    n("screening-capacity", "ظرفیت دانه‌بندی", "Screening Capacity", "تن بر ساعت"),
    n("screening-decks", "تعداد طبقات سرند", "Number of Decks"),
    n("screening-area", "سطح سرند", "Screening Area", "متر مربع"),
    s("screening-motion", "نوع حرکت", "Screen Motion", ["لرزشی", "دوار", "خطی"]),
  ],
  "Asphalt Paver": [
    n("paver-paving-width", "عرض پخش", "Paving Width", "متر"),
    n("paver-paving-thickness", "ضخامت پخش", "Paving Thickness", "میلی‌متر"),
    n("paver-capacity", "ظرفیت پخش", "Paving Capacity", "تن بر ساعت"),
  ],
  "Asphalt Plant": [
    n("asphalt-plant-capacity", "ظرفیت تولید آسفالت", "Plant Capacity", "تن بر ساعت"),
    n("asphalt-plant-mixer", "ظرفیت میکسر", "Mixer Capacity", "کیلوگرم"),
    s("asphalt-plant-type", "نوع کارخانه", "Plant Type", ["ثابت", "سیار", "درام میکس"]),
  ],
  "Road Roller": [
    n("road-roller-drum-width", "عرض درام", "Drum Width", "متر"),
    n("road-roller-operating-weight", "وزن عملیاتی", "Operating Weight", "تن"),
    n("road-roller-vibration-frequency", "فرکانس ارتعاش", "Vibration Frequency", "هرتز"),
  ],
  "Stabilizer": [
    n("stabilizer-working-width", "عرض کاری", "Working Width", "متر"),
    n("stabilizer-working-depth", "عمق کاری", "Working Depth", "میلی‌متر"),
    n("stabilizer-mixing-capacity", "ظرفیت اختلاط", "Mixing Capacity", "تن بر ساعت"),
  ],
  "Cold Milling Machine": [
    n("milling-width", "عرض تراش", "Milling Width", "میلی‌متر"),
    n("milling-depth", "عمق تراش", "Milling Depth", "میلی‌متر"),
    n("milling-drum-speed", "سرعت درام", "Milling Drum Speed", "دور بر دقیقه"),
  ],
  "Batching Plant": [
    n("batching-plant-capacity", "ظرفیت تولید بتن", "Plant Capacity", "متر مکعب بر ساعت"),
    n("batching-aggregate-bins", "تعداد مخازن سنگدانه", "Aggregate Bins"),
    n("batching-mixer-volume", "حجم میکسر", "Mixer Volume", "لیتر"),
  ],
  "Concrete Mixer": [
    n("mixer-drum-volume", "حجم دیگ", "Drum Volume", "متر مکعب"),
    n("mixer-output-capacity", "ظرفیت تولید", "Output Capacity", "متر مکعب بر ساعت"),
  ],
  "Concrete Pump": [
    n("concrete-pump-output", "ظرفیت پمپاژ بتن", "Concrete Pump Output", "متر مکعب بر ساعت"),
    n("concrete-pump-pressure", "فشار پمپاژ", "Pumping Pressure", "بار"),
    n("concrete-pump-boom", "طول بوم", "Boom Length", "متر"),
  ],
  "Generators": [
    n("generator-prime-power", "توان دائم", "Prime Power", "kVA"),
    n("generator-standby-power", "توان اضطراری", "Standby Power", "kVA"),
    n("generator-voltage", "ولتاژ خروجی", "Output Voltage", "ولت"),
    n("generator-frequency", "فرکانس", "Frequency", "هرتز"),
    s("generator-phase", "تعداد فاز", "Phase", ["تک‌فاز", "سه‌فاز"]),
  ],
  "Compressors": [
    n("compressor-air-flow", "دبی هوای خروجی", "Air Flow", "لیتر بر ثانیه"),
    n("compressor-working-pressure", "فشار کاری", "Working Pressure", "بار"),
    s("compressor-type", "نوع کمپرسور", "Compressor Type", ["اسکرو", "پیستونی", "سانتریفیوژ"]),
  ],
  "Pumps": [
    n("pump-flow-rate", "دبی پمپ", "Flow Rate", "متر مکعب بر ساعت"),
    n("pump-total-head", "هد کل", "Total Head", "متر"),
    n("pump-inlet-diameter", "قطر ورودی", "Inlet Diameter", "اینچ"),
    n("pump-outlet-diameter", "قطر خروجی", "Outlet Diameter", "اینچ"),
    s("pump-type", "نوع پمپ", "Pump Type", ["گریز از مرکز", "دنده‌ای", "پیستونی", "شناور", "دیافراگمی"]),
  ],
  "Tractor": [
    n("tractor-pto-power", "توان محور PTO", "PTO Power", "اسب بخار"),
    n("tractor-hydraulic-flow", "دبی هیدرولیک", "Hydraulic Flow", "لیتر بر دقیقه"),
    s("tractor-drive", "سیستم محرک", "Drive Type", ["دوچرخ محرک", "چهارچرخ محرک"]),
    s("tractor-hitch", "رده اتصال سه‌نقطه", "Hitch Category", ["I", "II", "III", "IV"]),
  ],
  "Combine Harvester": [
    n("combine-header-width", "عرض هد", "Header Width", "متر"),
    n("combine-grain-tank", "ظرفیت مخزن غله", "Grain Tank Capacity", "لیتر"),
    s("combine-threshing", "سیستم کوبنده", "Threshing System", ["کاه‌کوب", "روتاری", "ترکیبی"]),
  ],
};

async function ensureAttribute(tx: any, spec: AttributeSpec) {
  // Seed owns creation only. Existing definitions and admin-managed flags remain untouched.
  const existing = await tx.attributeDefinition.findUnique({ where: { key: spec.key } });
  if (existing && existing.type !== spec.type) {
    throw new Error(`Attribute type conflict for ${spec.key}: expected ${spec.type}, found ${existing.type}`);
  }
  const definition = existing ?? await tx.attributeDefinition.create({
    data: {
      key: spec.key, name: spec.name, nameEn: spec.nameEn, type: spec.type,
      unit: spec.unit ?? null, filterable: spec.filterable ?? false,
      searchable: spec.searchable ?? false, sortable: spec.sortable ?? false,
      required: false, visibleOnCard: false, visibleOnDetail: true,
    },
  });
  for (const option of spec.options ?? []) {
    const existingOption = await tx.attributeOption.findFirst({
      where: { attributeId: definition.id, value: option.value },
      select: { id: true },
    });
    if (!existingOption) {
      await tx.attributeOption.create({
        data: { attributeId: definition.id, value: option.value, label: option.label, sortOrder: (spec.options ?? []).indexOf(option) },
      });
    }
  }
  return definition;
}

async function assertPreviewTarget() {
  if (process.env.HEAVIX_ENV !== "preview" ||
      process.env.HEAVIX_SEED_TARGET !== "app-preview" ||
      !process.env.DATABASE_URL) {
    throw new Error("Blocked: run only against HEAVIX app-preview with HEAVIX_ENV=preview.");
  }
  const expectedOid = process.env.HEAVIX_APP_PREVIEW_DATABASE_OID?.trim();
  if (!expectedOid || !/^[1-9]\\d{0,9}$/.test(expectedOid)) {
    throw new Error("Missing approved app-preview database OID.");
  }
  const identity = await db.$queryRaw<Array<{ database_oid: string; system_identifier: string }>>`
    SELECT
      (SELECT oid FROM pg_database WHERE datname=current_database())::text AS database_oid,
      (SELECT system_identifier::text FROM pg_control_system()) AS system_identifier
  `;
  if (identity[0]?.database_oid !== expectedOid ||
      identity[0]?.system_identifier !== EXPECTED_SYSTEM_IDENTIFIER) {
    throw new Error("Blocked: database identity does not match the approved HEAVIX app-preview target.");
  }
}
// Canonical slugs from the active taxonomy take precedence over legacy nameEn
// matching. Several current MACHINE categories are created by seed-machine-taxonomy
// with Persian names and stable slugs (without a nameEn field).
const DEVICE_CATEGORY_SLUGS: Record<string, string[]> = {
  Excavator: ["excavator"],
  "Mining Excavator": ["mining-excavator-machine", "excavator-mining"],
  "Wheel Loader": ["wheel-loader", "loader"],
  "Skid Steer Loader": ["skid-steer-loader", "compact-loader"],
  Compactor: ["soil-roller"],
  Telehandler: ["telehandler", "telehandler-loader"],
  "Backhoe Loader": ["backhoe-loader"],
  Bulldozer: ["bulldozer"],
  "Motor Grader": ["motor-grader", "grader"],
  Crane: ["mobile-crane"],
  Forklift: ["forklift"],
  "Reach Truck": ["reach-truck"],
  Stackers: ["stackers"],
  "Mining Dump Truck": ["mining-dump-truck"],
  "Rigid Dump Truck": ["rigid-mining-truck", "mining-dump-truck"],
  "Articulated Dump Truck": ["articulated-mining-truck", "mining-dump-truck"],
  "Drilling Machine": ["drill-rig", "drilling"],
  // Generic crusher fields are shared across every crusher subtype, not just jaw crushers.
  Crusher: [],
  "Screening Machine": ["screen"],
  "Asphalt Paver": ["asphalt-finisher", "track-paver"],
  "Asphalt Plant": ["asphalt-plant", "asphalt-machinery"],
  "Road Roller": ["road-roller"],
  // Stabilizer and Cold Milling Machine intentionally use exact nameEn fallback;
  // their broad road-construction parents must not receive device-specific fields.
  "Batching Plant": ["batching-plant"],
  "Concrete Mixer": ["concrete-mixer", "transit-mixer"],
  "Concrete Pump": ["concrete-pump"],
  Generators: ["generators"],
  Compressors: ["compressors"],
  Pumps: ["pumps"],
  Tractor: ["tractor"],
  "Combine Harvester": ["combine-harvester"],
};

// Device families that intentionally share fields across multiple leaf categories.
// Keeping these links on leaves avoids exposing crusher-only fields on screens,
// conveyors, feeders, or other equipment in the broader crushing-processing group.
const DEVICE_CATEGORY_GROUP_SLUGS: Record<string, string[]> = {
  Crusher: [
    "jaw-crusher",
    "cone-crusher",
    "impact-crusher",
    "cubiti-crusher",
    "hammer-crusher",
    "gyratory-crusher",
    "roll-crusher",
  ],
};

const DEVICE_DOMAINS: Record<string, string> = {
  Generators: "INDUSTRIAL_EQUIPMENT", Compressors: "INDUSTRIAL_EQUIPMENT", Pumps: "INDUSTRIAL_EQUIPMENT",
  Tractor: "AGRICULTURE", "Combine Harvester": "AGRICULTURE",
};

async function main() {
  await assertPreviewTarget();

  const resolvedFamilies: Array<{
    deviceNameEn: string;
    categories: { id: string; name: string; nameEn: string | null }[];
    specs: AttributeSpec[];
  }> = [];
  const missing: string[] = [];

  for (const [deviceNameEn, specific] of Object.entries(deviceCatalog)) {
    const domain = DEVICE_DOMAINS[deviceNameEn] ?? "MACHINE";
    const categories: { id: string; name: string; nameEn: string | null }[] = [];
    const groupedSlugs = DEVICE_CATEGORY_GROUP_SLUGS[deviceNameEn];

    if (groupedSlugs) {
      const missingSlugs: string[] = [];
      for (const slug of groupedSlugs) {
        const match = await db.category.findFirst({
          where: { slug, domain, layer: "CATALOG", active: true },
          select: { id: true, name: true, nameEn: true },
        });
        if (match) categories.push(match);
        else missingSlugs.push(slug);
      }
      if (missingSlugs.length) missing.push(`${deviceNameEn}: missing taxonomy slugs ${missingSlugs.join(", ")}`);
    } else {
      let category: { id: string; name: string; nameEn: string | null } | null = null;
      for (const slug of DEVICE_CATEGORY_SLUGS[deviceNameEn] ?? []) {
        category = await db.category.findFirst({
          where: { slug, domain, layer: "CATALOG", active: true },
          select: { id: true, name: true, nameEn: true },
        });
        if (category) break;
      }
      if (!category) {
        for (const level of [2, 3, 1]) {
          category = await db.category.findFirst({
            where: { domain, layer: "CATALOG", active: true, level, nameEn: deviceNameEn },
            select: { id: true, name: true, nameEn: true },
          });
          if (category) break;
        }
      }
      if (category) categories.push(category);
      else missing.push(`${deviceNameEn}: no active category match in domain ${domain}`);
    }

    if (categories.length) {
      resolvedFamilies.push({ deviceNameEn, categories, specs: [...shared, ...specific] });
    } else if (!missing.some((item) => item.startsWith(`${deviceNameEn}:`))) {
      missing.push(`${deviceNameEn}: no active category match in domain ${domain}`);
    }
  }

  console.log(JSON.stringify({
    mode: APPLY ? "APPLY" : "DRY_RUN",
    resolvedFamilies: resolvedFamilies.map((family) => ({
      device: family.deviceNameEn,
      categories: family.categories.map((category) => ({ id: category.id, name: category.name, nameEn: category.nameEn })),
      attributeCount: family.specs.length,
    })),
    missing,
    writesEnabled: APPLY,
  }, null, 2));

  // Never apply a partial catalog: every requested device family/leaf must resolve first.
  if (missing.length) {
    throw new Error("Taxonomy coverage is incomplete; no attribute or category-link writes were performed.");
  }
  if (!APPLY) {
    console.log("Dry run complete. Re-run with --apply only after reviewing the Preview taxonomy report.");
    return;
  }

  await db.$transaction(async (tx) => {
    let linked = 0;
    for (const family of resolvedFamilies) {
      const definitions = await Promise.all(family.specs.map((spec) => ensureAttribute(tx, spec)));
      for (const category of family.categories) {
        for (let i = 0; i < family.specs.length; i++) {
          const spec = family.specs[i];
          const definition = definitions[i];
          const existingLink = await tx.categoryAttribute.findUnique({
            where: { categoryId_attributeId: { categoryId: category.id, attributeId: definition.id } },
            select: { categoryId: true },
          });
          if (!existingLink) {
            await tx.categoryAttribute.create({
              data: {
                categoryId: category.id, attributeId: definition.id,
                required: spec.required ?? false, filterable: spec.filterable ?? false,
                searchable: spec.searchable ?? false, sortable: spec.sortable ?? false,
                displayOrder: i,
              },
            });
          }
          linked++;
        }
      }
    }
    console.log(`[device-attributes] applied: ${resolvedFamilies.length} device families, ${linked} category links checked; existing admin settings preserved`);
  }, { maxWait: 10000, timeout: 120000 });
}
main().catch((error) => {
  console.error("[device-attributes] seed failed:", error);
  process.exitCode = 1;
}).finally(async () => {
  await db.$disconnect();
});

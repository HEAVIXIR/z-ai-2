/**
 * HEAVIX App Preview logical-export field allowlist.
 *
 * Generated from prisma/schema.prisma; intentionally static at runtime.
 * This is a proposed recovery manifest only. It is not wired to an endpoint
 * and must not be used to export live data until the contract tests, offline
 * encryption path, independent review, and full disposable restore proof pass.
 *
 * PII and free-text fields are included only as restricted payload data:
 * the future transport must use authenticated App Preview access, stream
 * directly into Age PQ encryption, and never log or persist plaintext.
 */
export const APP_PREVIEW_EXPORT_FORMAT = "heavix-app-preview-logical/v1" as const;

export const APP_PREVIEW_EXPORT_EXCLUDED_MODELS = {
  "AIGatewayLog": "Prompt, output and error telemetry may contain user data or secrets; not required for application recovery.",
  "Session": "Ephemeral user sessions; restoring them would resurrect authentication state.",
  "AdminSession": "Legacy/admin session tokens are ephemeral and must not survive restore.",
  "VerificationCode": "One-time verification codes are ephemeral authentication material.",
  "Setting": "Arbitrary key/value values are unclassified and may contain secrets; require a key-by-key allowlist.",
  "SellIn7DaysUploadGrant": "Temporary bearer upload grants; regenerate after restore.",
  "ComparisonSession": "Temporary shared-comparison sessions may contain bearer share tokens.",
  "ComparisonItem": "Rows depend on temporary ComparisonSession state and are excluded with it.",
  "CompanyInvitation": "Pending invitation/token state is ephemeral; invitations can be reissued after restore."
} as const;

export const APP_PREVIEW_EXPORT_EXCLUDED_FIELDS = {
  "SiteSettings": {
    "manualPaymentCardNumber": "Payment card data is not part of the application recovery export.",
    "manualPaymentCardholder": "Payment cardholder data is not part of the application recovery export.",
    "zarinpalMerchantIdEncrypted": "Encrypted payment-gateway merchant credential is restored through controlled configuration, not database export."
  },
  "Payment": {
    "payerCard": "Card data is excluded from recovery export.",
    "gatewayUrl": "Gateway URL may contain sensitive callback or authority material.",
    "manualCardNumberSnapshot": "Historical card-number snapshot is excluded.",
    "manualCardholderSnapshot": "Historical cardholder snapshot is excluded."
  }
} as const;

export const APP_PREVIEW_EXPORT_MANIFEST = {
  "Brand": {
    "delegate": "brand",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "name",
      "nameEn",
      "shortName",
      "slug",
      "logoUrl",
      "website",
      "country",
      "description",
      "featured",
      "active",
      "status",
      "type",
      "verification",
      "parentBrandId",
      "brandFamilyId",
      "manufacturer",
      "foundedYear",
      "sortOrder",
      "createdAt",
      "updatedAt"
    ]
  },
  "BrandAlias": {
    "delegate": "brandAlias",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "brandId",
      "value",
      "normalizedValue",
      "language",
      "type",
      "confidence",
      "createdAt"
    ]
  },
  "BrandFamily": {
    "delegate": "brandFamily",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "name",
      "nameEn",
      "slug",
      "description",
      "logoUrl",
      "website",
      "country",
      "sortOrder",
      "createdAt",
      "updatedAt"
    ]
  },
  "BrandIndustry": {
    "delegate": "brandIndustry",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "brandId",
      "industry"
    ]
  },
  "Industry": {
    "delegate": "industry",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "nameFa",
      "nameEn",
      "sortOrder",
      "active",
      "createdAt"
    ]
  },
  "BrandCategory": {
    "delegate": "brandCategory",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "brandId",
      "categoryId"
    ]
  },
  "BrandDomain": {
    "delegate": "brandDomain",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "brandId",
      "domain"
    ]
  },
  "BrandMedia": {
    "delegate": "brandMedia",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "brandId",
      "type",
      "url",
      "title",
      "sortOrder"
    ]
  },
  "BrandSEO": {
    "delegate": "brandSEO",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "brandId",
      "metaTitle",
      "metaDescription",
      "keywords",
      "ogImage"
    ]
  },
  "BrandDisplay": {
    "delegate": "brandDisplay",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "brandId",
      "showOnHomepage",
      "showInFooter",
      "accentColor",
      "displayOrder"
    ]
  },
  "Category": {
    "delegate": "category",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "parentId",
      "name",
      "nameEn",
      "slug",
      "icon",
      "imageUrl",
      "description",
      "domain",
      "layer",
      "taxPath",
      "featured",
      "active",
      "showOnHome",
      "sortOrder",
      "level",
      "createdAt",
      "updatedAt"
    ]
  },
  "TransactionType": {
    "delegate": "transactionType",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "nameFa",
      "nameEn",
      "description",
      "icon",
      "active",
      "sortOrder",
      "createdAt"
    ]
  },
  "ServiceType": {
    "delegate": "serviceType",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "nameFa",
      "nameEn",
      "description",
      "icon",
      "active",
      "sortOrder",
      "createdAt"
    ]
  },
  "Service": {
    "delegate": "service",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "nameFa",
      "nameEn",
      "description",
      "icon",
      "imageUrl",
      "sortOrder",
      "active",
      "featured",
      "createdAt",
      "updatedAt"
    ]
  },
  "HomeCategoryConfig": {
    "delegate": "homeCategoryConfig",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "homeCategoryGeneration",
      "homeCategoryParentId",
      "updatedAt"
    ]
  },
  "ApplicationIndustry": {
    "delegate": "applicationIndustry",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "nameFa",
      "nameEn",
      "icon",
      "sortOrder",
      "active",
      "createdAt"
    ]
  },
  "CategoryApplicationIndustry": {
    "delegate": "categoryApplicationIndustry",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "categoryId",
      "applicationIndustryId"
    ]
  },
  "Country": {
    "delegate": "country",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "name",
      "nameEn",
      "code",
      "phoneCode",
      "sortOrder",
      "createdAt"
    ]
  },
  "Province": {
    "delegate": "province",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "countryId",
      "name",
      "nameEn",
      "code",
      "sourceCode",
      "sortOrder",
      "createdAt"
    ]
  },
  "City": {
    "delegate": "city",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "provinceId",
      "name",
      "nameEn",
      "sourceCode",
      "latitude",
      "longitude",
      "sortOrder",
      "createdAt"
    ]
  },
  "GeoZone": {
    "delegate": "geoZone",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "name",
      "slug",
      "level",
      "boundaryGeoJson",
      "centerLatitude",
      "centerLongitude",
      "countryId",
      "provinceId",
      "isActive",
      "createdAt",
      "updatedAt"
    ]
  },
  "AttributeDefinition": {
    "delegate": "attributeDefinition",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "name",
      "nameEn",
      "labelFa",
      "labelEn",
      "type",
      "unit",
      "required",
      "filterable",
      "searchable",
      "sortable",
      "visibleOnCard",
      "visibleOnDetail",
      "seoRelevant",
      "aiRelevant",
      "sortOrder",
      "createdAt",
      "updatedAt"
    ]
  },
  "AttributeOption": {
    "delegate": "attributeOption",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "attributeId",
      "value",
      "label",
      "sortOrder"
    ]
  },
  "CategoryAttribute": {
    "delegate": "categoryAttribute",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "categoryId",
      "attributeId",
      "active",
      "required",
      "filterable",
      "searchable",
      "sortable",
      "displayOrder"
    ]
  },
  "ListingAttributeValue": {
    "delegate": "listingAttributeValue",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "attributeId",
      "textValue",
      "numberValue",
      "booleanValue",
      "dateValue",
      "optionId",
      "unit",
      "sourceType",
      "confidence",
      "sourceReference",
      "verifiedAt",
      "verifiedBy",
      "createdAt",
      "updatedAt"
    ]
  },
  "ProductModel": {
    "delegate": "productModel",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "brandId",
      "name",
      "nameEn",
      "slug",
      "description",
      "categoryId",
      "status",
      "sortOrder",
      "createdAt",
      "updatedAt"
    ]
  },
  "ModelCategory": {
    "delegate": "modelCategory",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "modelId",
      "categoryId"
    ]
  },
  "ProductModelAttribute": {
    "delegate": "productModelAttribute",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "modelId",
      "categoryId",
      "attributeId",
      "required",
      "filterable",
      "searchable",
      "sortable",
      "displayOrder",
      "createdAt",
      "updatedAt"
    ]
  },
  "Generation": {
    "delegate": "generation",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "modelId",
      "name",
      "nameEn",
      "slug",
      "description",
      "yearFrom",
      "yearTo",
      "status",
      "sortOrder",
      "createdAt",
      "updatedAt"
    ]
  },
  "Listing": {
    "delegate": "listing",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "slug",
      "title",
      "description",
      "shortDesc",
      "price",
      "priceType",
      "listingType",
      "condition",
      "province",
      "city",
      "locationLatitude",
      "locationLongitude",
      "locationAccuracyMeters",
      "locationUpdatedAt",
      "year",
      "workingHours",
      "status",
      "featured",
      "featuredUntil",
      "featuredSource",
      "verified",
      "showInLatest",
      "viewCount",
      "favoriteCount",
      "publishedAt",
      "expiresAt",
      "soldAt",
      "sellerPhone",
      "sellerName",
      "sourceUrl",
      "sourceSite",
      "adminNotes",
      "sellIn7DaysOptIn",
      "termsAcceptedAt",
      "termsVersion",
      "rentalPeriod",
      "deposit",
      "minimumRentalPeriod",
      "operatorIncluded",
      "fuelIncluded",
      "transportIncluded",
      "availabilityStart",
      "availabilityEnd",
      "createdAt",
      "updatedAt",
      "brandId",
      "categoryId",
      "modelId",
      "modelName",
      "sellerId",
      "companyId",
      "productId",
      "transactionTypeId",
      "serviceTypeId",
      "countryId",
      "provinceId",
      "cityId"
    ]
  },
  "ListingImage": {
    "delegate": "listingImage",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "url",
      "alt",
      "isPrimary",
      "sortOrder"
    ]
  },
  "BuyRequest": {
    "delegate": "buyRequest",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "title",
      "description",
      "category",
      "brandPref",
      "transaction",
      "budgetMin",
      "budgetMax",
      "city",
      "province",
      "countryId",
      "provinceId",
      "cityId",
      "locationLatitude",
      "locationLongitude",
      "locationAccuracyMeters",
      "locationUpdatedAt",
      "deadline",
      "status",
      "verified",
      "viewCount",
      "requesterName",
      "requesterPhone",
      "termsAcceptedAt",
      "termsVersion",
      "adminNotes",
      "publishedAt",
      "expiresAt",
      "createdAt",
      "updatedAt",
      "userId",
      "quantity",
      "categoryId",
      "brandId",
      "modelId",
      "modelName",
      "serviceTypeId",
      "intent",
      "idempotencyKey"
    ]
  },
  "BuyRequestImage": {
    "delegate": "buyRequestImage",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "buyRequestId",
      "assetId",
      "url",
      "alt",
      "isPrimary",
      "sortOrder",
      "createdAt"
    ]
  },
  "BuyRequestAttributeValue": {
    "delegate": "buyRequestAttributeValue",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "buyRequestId",
      "attributeId",
      "optionId",
      "textValue",
      "numberValue",
      "booleanValue",
      "dateValue",
      "unit",
      "sourceType",
      "confidence",
      "sourceReference",
      "verifiedAt",
      "verifiedBy",
      "createdAt",
      "updatedAt"
    ]
  },
  "BuyRequestAttributeOption": {
    "delegate": "buyRequestAttributeOption",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "attributeValueId",
      "optionId",
      "createdAt"
    ]
  },
  "SavedSearch": {
    "delegate": "savedSearch",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "name",
      "query",
      "categorySlug",
      "brandSlug",
      "minPrice",
      "maxPrice",
      "condition",
      "city",
      "notifyEmail",
      "notifyPush",
      "lastNotifiedAt",
      "matchCount",
      "active",
      "createdAt",
      "updatedAt",
      "userId"
    ]
  },
  "Favorite": {
    "delegate": "favorite",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "createdAt",
      "userId",
      "listingId"
    ]
  },
  "Lead": {
    "delegate": "lead",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "leadType",
      "viewerPhone",
      "viewerName",
      "note",
      "createdAt",
      "status",
      "assignedToId",
      "score",
      "scoreVersion",
      "scoreBreakdown",
      "scoredAt",
      "scoreOverrideById",
      "scoreOverrideReason",
      "scoreOverrideNote",
      "scoreOverrideAt"
    ]
  },
  "Article": {
    "delegate": "article",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "slug",
      "title",
      "excerpt",
      "content",
      "category",
      "tags",
      "coverImage",
      "status",
      "viewCount",
      "publishedAt",
      "createdAt",
      "updatedAt",
      "authorId"
    ]
  },
  "Follow": {
    "delegate": "follow",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "followType",
      "targetId",
      "createdAt"
    ]
  },
  "HotSearch": {
    "delegate": "hotSearch",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "term",
      "link",
      "count",
      "active",
      "sortOrder",
      "createdAt"
    ]
  },
  "SiteWidget": {
    "delegate": "siteWidget",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "title",
      "content",
      "active",
      "updatedAt"
    ]
  },
  "KnowledgeEntry": {
    "delegate": "knowledgeEntry",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "entityType",
      "entityId",
      "title",
      "key",
      "value",
      "unit",
      "source",
      "sourceUrl",
      "sourceRef",
      "verified",
      "verifiedBy",
      "verifiedAt",
      "aiSuggested",
      "createdAt",
      "updatedAt"
    ]
  },
  "AIBudget": {
    "delegate": "aIBudget",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "dailyLimitUsd",
      "monthlyLimitUsd",
      "dailySpendUsd",
      "monthlySpendUsd",
      "dailyResetAt",
      "monthlyResetAt",
      "active",
      "createdAt",
      "updatedAt"
    ]
  },
  "AITaskPolicy": {
    "delegate": "aITaskPolicy",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "taskType",
      "allowedRoles",
      "hourlyLimit",
      "dailyLimit",
      "maxInputChars",
      "maxOutputTokens",
      "model",
      "timeoutMs",
      "costCeilingUsd",
      "active",
      "createdAt",
      "updatedAt"
    ]
  },
  "LaunchPhase": {
    "delegate": "launchPhase",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "phase",
      "title",
      "description",
      "targetValue",
      "currentValue",
      "status",
      "startDate",
      "endDate",
      "createdAt",
      "updatedAt"
    ]
  },
  "DemandSignal": {
    "delegate": "demandSignal",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "query",
      "category",
      "brand",
      "city",
      "resultCount",
      "intent",
      "convertedToRequest",
      "createdAt"
    ]
  },
  "RFQ": {
    "delegate": "rFQ",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "title",
      "description",
      "machineType",
      "brandPref",
      "quantity",
      "specJson",
      "budgetMin",
      "budgetMax",
      "location",
      "deadline",
      "terms",
      "status",
      "buyerName",
      "buyerPhone",
      "buyerEmail",
      "buyerId",
      "adminNotes",
      "createdAt",
      "updatedAt"
    ]
  },
  "RFQQuote": {
    "delegate": "rFQQuote",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "rfqId",
      "sellerName",
      "sellerPhone",
      "sellerEmail",
      "sellerId",
      "unitPrice",
      "totalPrice",
      "deliveryTime",
      "notes",
      "status",
      "createdAt"
    ]
  },
  "Auction": {
    "delegate": "auction",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "title",
      "description",
      "startPrice",
      "reservePrice",
      "minIncrement",
      "startDate",
      "endDate",
      "status",
      "visibility",
      "sealedBids",
      "sellerDecision",
      "sellerDecisionAt",
      "sellerDecisionById",
      "winnerId",
      "winnerName",
      "winningBid",
      "inspectionReport",
      "adminNotes",
      "createdAt",
      "updatedAt"
    ]
  },
  "AuctionInvite": {
    "delegate": "auctionInvite",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "auctionId",
      "userId",
      "companyId",
      "invitedById",
      "status",
      "expiresAt",
      "respondedAt",
      "createdAt"
    ]
  },
  "AuctionBid": {
    "delegate": "auctionBid",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "auctionId",
      "bidderName",
      "bidderPhone",
      "bidderId",
      "amount",
      "isWinning",
      "createdAt"
    ]
  },
  "IndustrialTerm": {
    "delegate": "industrialTerm",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "canonical",
      "entityType",
      "entityId",
      "description",
      "active",
      "createdAt"
    ]
  },
  "TermAlias": {
    "delegate": "termAlias",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "termId",
      "alias",
      "aliasType"
    ]
  },
  "FeatureFlag": {
    "delegate": "featureFlag",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "label",
      "description",
      "enabled",
      "rolloutPct",
      "createdAt",
      "updatedAt"
    ]
  },
  "CompanyClaim": {
    "delegate": "companyClaim",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "companyId",
      "userId",
      "claimantName",
      "claimantPhone",
      "claimantEmail",
      "claimantRole",
      "evidence",
      "status",
      "adminNotes",
      "createdAt",
      "reviewedAt"
    ]
  },
  "ListingOffer": {
    "delegate": "listingOffer",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "offerAmount",
      "message",
      "status",
      "counterAmount",
      "buyerName",
      "buyerPhone",
      "buyerEmail",
      "buyerId",
      "sellerNote",
      "respondedAt",
      "createdAt",
      "updatedAt"
    ]
  },
  "ListingRejection": {
    "delegate": "listingRejection",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "reason",
      "reasonLabel",
      "adminNote",
      "status",
      "createdAt",
      "updatedAt"
    ]
  },
  "RejectionMessage": {
    "delegate": "rejectionMessage",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "rejectionId",
      "senderRole",
      "senderName",
      "message",
      "createdAt"
    ]
  },
  "Notification": {
    "delegate": "notification",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "type",
      "title",
      "body",
      "link",
      "read",
      "data",
      "createdAt"
    ]
  },
  "Referral": {
    "delegate": "referral",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "referrerId",
      "referralCode",
      "referredEmail",
      "referredMobile",
      "referredUserId",
      "status",
      "reward",
      "createdAt",
      "completedAt"
    ]
  },
  "FoundingSeller": {
    "delegate": "foundingSeller",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "badgeType",
      "benefits",
      "active",
      "createdAt"
    ]
  },
  "ListingQuotaUsage": {
    "delegate": "listingQuotaUsage",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "sellerId",
      "listingId",
      "quotaType",
      "periodStart",
      "createdAt"
    ]
  },
  "SubscriptionPlan": {
    "delegate": "subscriptionPlan",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "code",
      "nameFa",
      "nameEn",
      "description",
      "priceMonthly",
      "priceYearly",
      "currency",
      "featuredCredits",
      "monthlyOrdinaryListings",
      "analyticsAccess",
      "aiAssistantAccess",
      "priorityLeads",
      "companyPage",
      "maxListings",
      "maxImages",
      "verifiedBadge",
      "supportLevel",
      "sortOrder",
      "active",
      "popular",
      "featuresJson",
      "createdAt",
      "updatedAt"
    ]
  },
  "PremiumSubscription": {
    "delegate": "premiumSubscription",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "plan",
      "status",
      "startedAt",
      "expiresAt",
      "featuredCredits",
      "analyticsAccess",
      "aiAssistantAccess",
      "priorityLeads",
      "companyPage",
      "amount",
      "paymentRef",
      "createdAt",
      "updatedAt"
    ]
  },
  "MachinePassport": {
    "delegate": "machinePassport",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "serialNumber",
      "inspectionDate",
      "inspectionResult",
      "createdAt",
      "updatedAt"
    ]
  },
  "PassportEvent": {
    "delegate": "passportEvent",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "passportId",
      "eventType",
      "title",
      "description",
      "date",
      "performedBy",
      "createdAt"
    ]
  },
  "Company": {
    "delegate": "company",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "name",
      "slug",
      "description",
      "businessType",
      "logoUrl",
      "coverImage",
      "website",
      "phone",
      "email",
      "address",
      "city",
      "province",
      "verified",
      "premium",
      "status",
      "metaTitle",
      "metaDescription",
      "viewCount",
      "createdAt",
      "updatedAt",
      "avgRating",
      "reviewCount"
    ]
  },
  "CompanyPartner": {
    "delegate": "companyPartner",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "companyId",
      "partnerId",
      "status",
      "requestedAt",
      "acceptedAt",
      "notes"
    ]
  },
  "CompanyDocument": {
    "delegate": "companyDocument",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "companyId",
      "type",
      "url",
      "status",
      "verifiedBy",
      "verifiedAt",
      "createdAt"
    ]
  },
  "CompanyBranch": {
    "delegate": "companyBranch",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "companyId",
      "name",
      "address",
      "cityId",
      "phone",
      "isHeadquarters",
      "active",
      "createdAt"
    ]
  },
  "CompanyVerification": {
    "delegate": "companyVerification",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "companyId",
      "status",
      "verificationType",
      "submittedAt",
      "reviewedAt",
      "reviewedBy",
      "notes",
      "evidence",
      "expiresAt",
      "revokedAt",
      "revokedBy",
      "revokeReason"
    ]
  },
  "DealRoom": {
    "delegate": "dealRoom",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "buyerId",
      "sellerId",
      "buyerPhone",
      "sellerPhone",
      "status",
      "buyerConfirmed",
      "sellerConfirmed",
      "agreedPrice",
      "lastMessageAt",
      "createdAt",
      "updatedAt"
    ]
  },
  "DealMessage": {
    "delegate": "dealMessage",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "dealRoomId",
      "senderRole",
      "senderName",
      "message",
      "attachmentUrl",
      "createdAt"
    ]
  },
  "DealDocument": {
    "delegate": "dealDocument",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "dealRoomId",
      "type",
      "url",
      "uploadedBy",
      "status",
      "createdAt"
    ]
  },
  "Inspection": {
    "delegate": "inspection",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "dealRoomId",
      "requestedBy",
      "inspectorId",
      "status",
      "scheduledDate",
      "completedAt",
      "checklist",
      "score",
      "reportUrl",
      "photos",
      "notes",
      "price",
      "createdAt",
      "updatedAt"
    ]
  },
  "TransportRequest": {
    "delegate": "transportRequest",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "dealRoomId",
      "origin",
      "destination",
      "cargoType",
      "cargoWeight",
      "cargoLength",
      "cargoWidth",
      "cargoHeight",
      "vehicleType",
      "loadingDate",
      "deliveryDate",
      "status",
      "quotedPrice",
      "carrierName",
      "carrierPhone",
      "trackingCode",
      "notes",
      "requestedBy",
      "createdAt",
      "updatedAt"
    ]
  },
  "HomepageLayoutSettings": {
    "delegate": "homepageLayoutSettings",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "homepageSectionPaddingTopDesktop",
      "homepageSectionPaddingBottomDesktop",
      "homepageSectionPaddingTopTablet",
      "homepageSectionPaddingBottomTablet",
      "homepageSectionPaddingTopMobile",
      "homepageSectionPaddingBottomMobile",
      "updatedAt",
      "updatedBy"
    ]
  },
  "HomePageSection": {
    "delegate": "homePageSection",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "title",
      "subtitle",
      "description",
      "order",
      "active",
      "config",
      "createdAt",
      "updatedAt"
    ]
  },
  "HeroConfig": {
    "delegate": "heroConfig",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "activeTemplate",
      "cinematicConfig",
      "id",
      "badge",
      "title1",
      "highlight",
      "subtitle",
      "buttonText",
      "buttonLink",
      "secondBtnText",
      "secondBtnLink",
      "slide1",
      "slide2",
      "slide3",
      "cardServicesImg",
      "cardFeaturedImg",
      "cardExclusiveImg",
      "cardServicesListingId",
      "cardFeaturedListingId",
      "cardExclusiveListingId",
      "animationType",
      "statsWidth",
      "cardHeight",
      "cardWidth",
      "titleFontSize",
      "badgeAlign",
      "titleAlign",
      "highlightAlign",
      "subtitleAlign",
      "buttonAlign",
      "statsWidthCustom",
      "statsPaddingCustom",
      "statsGapCustom",
      "cardWidthCustom",
      "cardHeightCustom",
      "cardGapCustom",
      "cardRadiusCustom",
      "titleFontSizeCustom",
      "subtitleFontSizeCustom",
      "badgeFontSizeCustom",
      "buttonPaddingYCustom",
      "buttonPaddingXCustom",
      "heroMinHeightCustom",
      "contentMaxWidthCustom",
      "contentGapCustom",
      "slideOpacityCustom",
      "slideIntervalCustom",
      "overlayColorCustom"
    ]
  },
  "SiteSettings": {
    "delegate": "siteSettings",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "about",
      "phone",
      "email",
      "address",
      "workingHours",
      "copyright",
      "newsletterEnabled",
      "logoUrl",
      "footerLogoUrl",
      "logoText",
      "logoHeight",
      "footerLogoHeight",
      "showPersianName",
      "logoPosition",
      "footerLogoPosition",
      "footerHeavixLogoUrl",
      "footerMekanixLogoUrl",
      "footerAriaLogoUrl",
      "sellIn7DaysPrepaymentAmount",
      "sellIn7DaysCommissionRate",
      "verifiedSectionTitle",
      "verifiedSectionSubtitle",
      "verifiedSectionLimit",
      "verifiedSectionAnimation",
      "verifiedSectionVerifiedOnly",
      "trustedBrandsTitle",
      "trustedBrandsSubtitle",
      "trustedBrandsDescription",
      "trustedBrandsLimit",
      "trustedBrandsTickerSpeed",
      "logoAnimationDurationMs",
      "compareVisibleAttributeIds",
      "manualPaymentEnabled",
      "zarinpalEnabled",
      "zarinpalConfiguredAt"
    ]
  },
  "MenuItem": {
    "delegate": "menuItem",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "title",
      "href",
      "icon",
      "order",
      "parentId",
      "openInNew",
      "active",
      "createdAt",
      "updatedAt"
    ]
  },
  "User": {
    "delegate": "user",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "firstName",
      "lastName",
      "email",
      "mobile",
      "passwordHash",
      "userType",
      "role",
      "status",
      "emailVerified",
      "mobileVerified",
      "companyName",
      "lastLoginAt",
      "verificationDeadline",
      "createdAt",
      "updatedAt",
      "companyId",
      "avgRating",
      "reviewCount"
    ]
  },
  "SocialReel": {
    "delegate": "socialReel",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "platform",
      "videoUrl",
      "thumbnailUrl",
      "duration",
      "status",
      "prompt",
      "taskId",
      "caption",
      "hashtags",
      "createdAt",
      "updatedAt"
    ]
  },
  "AuditLog": {
    "delegate": "auditLog",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "idempotencyKey",
      "actorId",
      "actorType",
      "action",
      "entityType",
      "entityId",
      "beforeJson",
      "afterJson",
      "ip",
      "userAgent",
      "requestId",
      "reason",
      "createdAt"
    ]
  },
  "Role": {
    "delegate": "role",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "nameFa",
      "nameEn",
      "description",
      "createdAt"
    ]
  },
  "Permission": {
    "delegate": "permission",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "nameFa",
      "nameEn",
      "description",
      "resource",
      "createdAt"
    ]
  },
  "RolePermission": {
    "delegate": "rolePermission",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "roleId",
      "permissionId"
    ]
  },
  "UserRole": {
    "delegate": "userRole",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "roleId"
    ]
  },
  "Product": {
    "delegate": "product",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "categoryId",
      "brandId",
      "modelId",
      "canonicalName",
      "slug",
      "status",
      "description",
      "source",
      "confidence",
      "verifiedAt",
      "verifiedBy",
      "sortOrder",
      "createdAt",
      "updatedAt"
    ]
  },
  "Machine": {
    "delegate": "machine",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "productId",
      "listingId",
      "serialNumber",
      "manufactureYear",
      "hours",
      "condition",
      "ownershipHistory",
      "status",
      "createdAt",
      "updatedAt"
    ]
  },
  "Part": {
    "delegate": "part",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "productId",
      "partNumber",
      "oemNumber",
      "condition",
      "status",
      "createdAt",
      "updatedAt"
    ]
  },
  "Attachment": {
    "delegate": "attachment",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "productId",
      "attachmentType",
      "capacity",
      "condition",
      "status",
      "createdAt",
      "updatedAt"
    ]
  },
  "CompatibilityEdge": {
    "delegate": "compatibilityEdge",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "sourceEntityType",
      "sourceEntityId",
      "targetEntityType",
      "targetEntityId",
      "relationType",
      "confidence",
      "source",
      "verified",
      "verifiedBy",
      "verifiedAt",
      "createdAt"
    ]
  },
  "SearchQuery": {
    "delegate": "searchQuery",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "query",
      "normalizedQuery",
      "resultCount",
      "userId",
      "ip",
      "categorySlug",
      "brandSlug",
      "hasResults",
      "createdAt"
    ]
  },
  "AIAgent": {
    "delegate": "aIAgent",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "nameFa",
      "nameEn",
      "description",
      "taskType",
      "config",
      "active",
      "lastRunAt",
      "lastStatus",
      "createdAt",
      "updatedAt"
    ]
  },
  "Opportunity": {
    "delegate": "opportunity",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "type",
      "entityType",
      "entityId",
      "title",
      "description",
      "score",
      "metadata",
      "status",
      "createdAt"
    ]
  },
  "SEOMetadata": {
    "delegate": "sEOMetadata",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "entityType",
      "entityId",
      "metaTitle",
      "metaDescription",
      "keywords",
      "canonicalUrl",
      "ogImage",
      "ogTitle",
      "ogDescription",
      "structuredData",
      "robotsIndex",
      "robotsFollow",
      "sitemapPriority",
      "sitemapChangeFreq",
      "createdAt",
      "updatedAt"
    ]
  },
  "UserRecommendation": {
    "delegate": "userRecommendation",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "listingId",
      "reason",
      "score",
      "dismissed",
      "clickedAt",
      "createdAt"
    ]
  },
  "SiteStat": {
    "delegate": "siteStat",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "labelFa",
      "labelEn",
      "metric",
      "customValue",
      "icon",
      "sortOrder",
      "active",
      "createdAt",
      "updatedAt"
    ]
  },
  "SellIn7DaysApplication": {
    "delegate": "sellIn7DaysApplication",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "trackingCode",
      "attributeValues",
      "listingId",
      "mediaAssetIds",
      "sellerName",
      "sellerMobile",
      "sellerEmail",
      "deviceName",
      "categoryId",
      "brandId",
      "modelName",
      "year",
      "workingHours",
      "condition",
      "province",
      "city",
      "expectedPrice",
      "description",
      "prepaymentPaid",
      "prepaymentAmount",
      "status",
      "currentStep",
      "inspectionDate",
      "valuationPrice",
      "salePrice",
      "commissionAmount",
      "soldAt",
      "createdAt",
      "updatedAt"
    ]
  },
  "PriceObservation": {
    "delegate": "priceObservation",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "productId",
      "brandId",
      "categoryId",
      "modelId",
      "askingPrice",
      "estimatedPrice",
      "priceLower",
      "priceUpper",
      "currency",
      "normalizedPrice",
      "source",
      "sourceType",
      "observedAt",
      "market",
      "quality",
      "status",
      "confidence",
      "comparableCount",
      "notes",
      "createdAt"
    ]
  },
  "PriceEstimate": {
    "delegate": "priceEstimate",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "estimatedPrice",
      "priceLower",
      "priceUpper",
      "confidence",
      "comparableCount",
      "dataFreshness",
      "mainDrivers",
      "warnings",
      "modelVersion",
      "createdAt"
    ]
  },
  "PriceOverride": {
    "delegate": "priceOverride",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "originalEstimate",
      "overridePrice",
      "reason",
      "overriddenBy",
      "overriddenAt"
    ]
  },
  "Conversation": {
    "delegate": "conversation",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "participant1Id",
      "participant2Id",
      "lastMessageAt",
      "lastMessagePreview",
      "status",
      "createdAt",
      "updatedAt"
    ]
  },
  "Message": {
    "delegate": "message",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "conversationId",
      "senderId",
      "body",
      "attachmentUrl",
      "read",
      "readAt",
      "createdAt"
    ]
  },
  "AnalyticsEvent": {
    "delegate": "analyticsEvent",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "eventType",
      "userId",
      "listingId",
      "categoryId",
      "brandId",
      "query",
      "page",
      "referrer",
      "ip",
      "userAgent",
      "metadata",
      "createdAt"
    ]
  },
  "ModerationLog": {
    "delegate": "moderationLog",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "listingId",
      "action",
      "reason",
      "riskScore",
      "flaggedIssues",
      "moderatorId",
      "createdAt"
    ]
  },
  "Payment": {
    "delegate": "payment",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "subscriptionId",
      "orderId",
      "amount",
      "currency",
      "type",
      "status",
      "gateway",
      "providerReference",
      "trackingCode",
      "idempotencyKey",
      "paidAt",
      "listingId",
      "planCode",
      "billingPeriod",
      "receiptUrl",
      "receiptSubmittedAt",
      "reviewedAt",
      "reviewedBy",
      "rejectionReason",
      "createdAt",
      "updatedAt"
    ]
  },
  "Review": {
    "delegate": "review",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "authorId",
      "companyId",
      "sellerId",
      "dealRoomId",
      "dealId",
      "orderId",
      "listingId",
      "rating",
      "title",
      "body",
      "verifiedDeal",
      "sellerResponse",
      "sellerRespondedAt",
      "status",
      "adminNotes",
      "moderatedAt",
      "createdAt",
      "updatedAt"
    ]
  },
  "Deal": {
    "delegate": "deal",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "dealNumber",
      "sourceType",
      "sourceId",
      "buyerId",
      "sellerId",
      "listingId",
      "agreedAmount",
      "currency",
      "transactionType",
      "status",
      "agreedAt",
      "confirmedAt",
      "completedAt",
      "cancelledAt",
      "cancelReason",
      "notes",
      "createdAt",
      "updatedAt"
    ]
  },
  "Order": {
    "delegate": "order",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "orderNumber",
      "dealId",
      "titleSnapshot",
      "priceSnapshot",
      "currencySnapshot",
      "sellerSnapshot",
      "buyerSnapshot",
      "quantity",
      "status",
      "commissionRate",
      "commissionAmount",
      "sellerAmount",
      "confirmedAt",
      "fulfilledAt",
      "completedAt",
      "cancelledAt",
      "notes",
      "createdAt",
      "updatedAt"
    ]
  },
  "Dispute": {
    "delegate": "dispute",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "dealId",
      "orderId",
      "status",
      "reason",
      "description",
      "evidence",
      "openedBy",
      "openedAt",
      "resolution",
      "resolvedBy",
      "resolvedAt",
      "createdAt",
      "updatedAt"
    ]
  },
  "DisputeEvidence": {
    "delegate": "disputeEvidence",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "disputeId",
      "type",
      "url",
      "description",
      "uploadedBy",
      "createdAt"
    ]
  },
  "AdminNavigationGroup": {
    "delegate": "adminNavigationGroup",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "titleFa",
      "titleEn",
      "icon",
      "sortOrder",
      "active",
      "createdAt",
      "updatedAt"
    ]
  },
  "AdminNavigationItem": {
    "delegate": "adminNavigationItem",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "groupId",
      "key",
      "titleFa",
      "titleEn",
      "href",
      "icon",
      "sortOrder",
      "permissionKey",
      "featureFlag",
      "active",
      "openInNewTab",
      "createdAt",
      "updatedAt"
    ]
  },
  "AdminPreference": {
    "delegate": "adminPreference",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "theme",
      "density",
      "locale",
      "timezone",
      "sidebarCollapsed",
      "pinnedItems",
      "hiddenItems",
      "dashboardLayout",
      "defaultPageSize",
      "createdAt",
      "updatedAt"
    ]
  },
  "AdminSavedView": {
    "delegate": "adminSavedView",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "resourceKey",
      "name",
      "scope",
      "config",
      "isDefault",
      "active",
      "createdAt",
      "updatedAt"
    ]
  },
  "AdminPage": {
    "delegate": "adminPage",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "title",
      "slug",
      "pageType",
      "status",
      "publishedVersionId",
      "scheduledPublishAt",
      "scheduledUnpublishAt",
      "seoTitle",
      "seoDescription",
      "seoCanonical",
      "seoOgImage",
      "seoRobotsIndex",
      "seoRobotsFollow",
      "createdBy",
      "updatedBy",
      "createdAt",
      "updatedAt"
    ]
  },
  "AdminPageVersion": {
    "delegate": "adminPageVersion",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "pageId",
      "version",
      "status",
      "layout",
      "changeLog",
      "createdBy",
      "createdAt",
      "publishedAt",
      "publishedBy"
    ]
  },
  "AdminPageTemplate": {
    "delegate": "adminPageTemplate",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "key",
      "name",
      "description",
      "pageType",
      "layout",
      "isSystem",
      "sortOrder",
      "createdAt",
      "updatedAt"
    ]
  },
  "UserCommercialPersona": {
    "delegate": "userCommercialPersona",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "userId",
      "personaKey",
      "isPrimary",
      "status",
      "createdAt",
      "updatedAt"
    ]
  },
  "CompanyMembership": {
    "delegate": "companyMembership",
    "primaryKey": [
      "id"
    ],
    "fields": [
      "id",
      "companyId",
      "userId",
      "roleKey",
      "status",
      "isPrimary",
      "createdAt",
      "updatedAt"
    ]
  }
} as const;

export type AppPreviewExportModel = keyof typeof APP_PREVIEW_EXPORT_MANIFEST;

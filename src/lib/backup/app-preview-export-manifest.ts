/**
 * HEAVIX App Preview logical-export field allowlist.
 *
 * Generated from prisma/schema.prisma; intentionally static at runtime.
 * This is a proposed recovery manifest only. It is not wired to a live
 * export endpoint. PII, free-text and password hashes are restricted data:
 * the future transport must use authenticated access and Age PQ encryption
 * before off-host storage, with no plaintext files or row data in logs.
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
  "CompanyInvitation": "Pending invitation/token state is ephemeral; invitations can be reissued after restore.",
  "SmsAbuseCounter": "Short-lived abuse-control counters and HMAC pseudonyms are operational security state; expire naturally and must not be restored from an application backup."
} as const;

export const APP_PREVIEW_EXPORT_EXCLUDED_FIELDS = {
  "SiteSettings": {
    "manualPaymentCardNumber": "Payment card data is not part of the application recovery export.",
    "manualPaymentCardholder": "Payment cardholder data is not part of the application recovery export.",
    "zarinpalMerchantIdEncrypted": "Encrypted payment-gateway merchant credential is restored through controlled configuration, not database export."
  },
  "Payment": {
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "shortName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "logoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "website": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "country": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "featured": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verification": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "parentBrandId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brandFamilyId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "manufacturer": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "foundedYear": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "value": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "normalizedValue": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "language": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "confidence": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "logoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "website": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "country": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "industry": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "domain": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "metaTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "metaDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "keywords": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "ogImage": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "showOnHomepage": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "showInFooter": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "accentColor": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "displayOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "parentId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "imageUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "domain": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "layer": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "taxPath": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "featured": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "showOnHome": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "level": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "imageUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "featured": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "homeCategoryGeneration": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "homeCategoryParentId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "applicationIndustryId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "code": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "phoneCode": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "countryId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "code": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sourceCode": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "provinceId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sourceCode": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "latitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "longitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "level": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "boundaryGeoJson": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "centerLatitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "centerLongitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "countryId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "provinceId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "isActive": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "labelFa": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "labelEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "unit": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "required": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "filterable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "searchable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "visibleOnCard": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "visibleOnDetail": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "seoRelevant": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "aiRelevant": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "value": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "label": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "required": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "filterable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "searchable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "displayOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "textValue": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "numberValue": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "booleanValue": {
        "type": "Boolean",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "dateValue": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "optionId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "unit": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sourceType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "confidence": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sourceReference": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "required": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "filterable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "searchable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "displayOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "yearFrom": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "yearTo": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "shortDesc": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "price": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "priceType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "province": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "locationLatitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "locationLongitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "locationAccuracyMeters": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "locationUpdatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "year": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "workingHours": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "featured": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "featuredUntil": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "featuredSource": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "showInLatest": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "viewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "favoriteCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "publishedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "soldAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sourceUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sourceSite": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellIn7DaysOptIn": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "termsAcceptedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "termsVersion": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "rentalPeriod": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "deposit": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "minimumRentalPeriod": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "operatorIncluded": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "fuelIncluded": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "transportIncluded": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "availabilityStart": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "availabilityEnd": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "modelName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "transactionTypeId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "serviceTypeId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "countryId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "provinceId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cityId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "alt": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "isPrimary": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "category": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brandPref": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "transaction": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "budgetMin": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "budgetMax": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "province": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "countryId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "provinceId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cityId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "locationLatitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "locationLongitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "locationAccuracyMeters": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "locationUpdatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "deadline": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "viewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "requesterName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "requesterPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "termsAcceptedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "termsVersion": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "publishedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "quantity": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "modelName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "serviceTypeId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "intent": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "idempotencyKey": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "buyRequestId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "assetId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "alt": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "isPrimary": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "buyRequestId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "optionId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "textValue": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "numberValue": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "booleanValue": {
        "type": "Boolean",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "dateValue": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "unit": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sourceType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "confidence": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sourceReference": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "attributeValueId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "optionId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "query": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "categorySlug": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brandSlug": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "minPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "maxPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "notifyEmail": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "notifyPush": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "lastNotifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "matchCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "leadType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "viewerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "viewerName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "note": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "assignedToId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "score": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "scoreVersion": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "scoreBreakdown": {
        "type": "Json",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "scoredAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "scoreOverrideById": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "scoreOverrideReason": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "scoreOverrideNote": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "scoreOverrideAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "excerpt": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "content": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "category": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "tags": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "coverImage": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "viewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "publishedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      },
      "authorId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "followType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "targetId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "term": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "link": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "count": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "content": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "value": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "unit": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "source": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sourceUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sourceRef": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "aiSuggested": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dailyLimitUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "monthlyLimitUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dailySpendUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "monthlySpendUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dailyResetAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "monthlyResetAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "taskType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "allowedRoles": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "hourlyLimit": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dailyLimit": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "maxInputChars": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "maxOutputTokens": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "model": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "timeoutMs": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "costCeilingUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "phase": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "targetValue": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "currentValue": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "startDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "endDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "query": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "category": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brand": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "resultCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "intent": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "convertedToRequest": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "machineType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brandPref": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "quantity": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "specJson": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "budgetMin": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "budgetMax": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "location": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "deadline": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "terms": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "buyerName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buyerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "buyerEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buyerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "rfqId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerName": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "unitPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "totalPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "deliveryTime": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "startPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reservePrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "minIncrement": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "startDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "endDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "visibility": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sealedBids": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerDecision": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerDecisionAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerDecisionById": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "winnerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "winnerName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "winningBid": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "inspectionReport": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "auctionId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "invitedById": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "respondedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "auctionId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "bidderName": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "bidderPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "bidderId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "amount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "isWinning": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "canonical": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "termId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "alias": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "aliasType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "label": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "enabled": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "rolloutPct": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "claimantName": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "claimantPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "claimantEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "claimantRole": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "evidence": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reviewedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "offerAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "message": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "counterAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buyerName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buyerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "buyerEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buyerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerNote": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "respondedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reasonLabel": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "adminNote": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "rejectionId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "senderRole": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "senderName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "message": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "body": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "link": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "read": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "data": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "referrerId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "referralCode": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "referredEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "referredMobile": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "referredUserId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reward": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "completedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "badgeType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "benefits": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "quotaType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "periodStart": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "code": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "priceMonthly": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "priceYearly": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "currency": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "featuredCredits": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "monthlyOrdinaryListings": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "analyticsAccess": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "aiAssistantAccess": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "priorityLeads": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyPage": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "maxListings": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "maxImages": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "verifiedBadge": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "supportLevel": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "popular": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "featuresJson": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "plan": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "startedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "featuredCredits": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "analyticsAccess": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "aiAssistantAccess": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "priorityLeads": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyPage": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "amount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "paymentRef": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "serialNumber": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "inspectionDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "inspectionResult": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "passportId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "eventType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "date": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "performedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "businessType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "logoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "coverImage": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "website": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "phone": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "email": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "address": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "province": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "premium": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "metaTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "metaDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "viewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      },
      "avgRating": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "reviewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "partnerId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "requestedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "acceptedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "address": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cityId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "phone": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "isHeadquarters": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "verificationType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "submittedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reviewedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "reviewedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "evidence": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "revokedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "revokedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "revokeReason": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "buyerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buyerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "buyerConfirmed": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerConfirmed": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "agreedPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "lastMessageAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "senderRole": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "senderName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "message": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "attachmentUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "uploadedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "requestedBy": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "inspectorId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "scheduledDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "completedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "checklist": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "score": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "reportUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "photos": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "price": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "origin": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "destination": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "cargoType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cargoWeight": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cargoLength": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cargoWidth": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cargoHeight": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "vehicleType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "loadingDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "deliveryDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "quotedPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "carrierName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "carrierPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "trackingCode": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "requestedBy": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "homepageSectionPaddingTopDesktop": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "homepageSectionPaddingBottomDesktop": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "homepageSectionPaddingTopTablet": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "homepageSectionPaddingBottomTablet": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "homepageSectionPaddingTopMobile": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "homepageSectionPaddingBottomMobile": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      },
      "updatedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "subtitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "order": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "config": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "activeTemplate": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cinematicConfig": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "badge": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "title1": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "highlight": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "subtitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buttonText": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buttonLink": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "secondBtnText": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "secondBtnLink": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slide1": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slide2": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slide3": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardServicesImg": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardFeaturedImg": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardExclusiveImg": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardServicesListingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardFeaturedListingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardExclusiveListingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "animationType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "statsWidth": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardHeight": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardWidth": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "titleFontSize": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "badgeAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "titleAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "highlightAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "subtitleAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buttonAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "statsWidthCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "statsPaddingCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "statsGapCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardWidthCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardHeightCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardGapCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cardRadiusCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "titleFontSizeCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "subtitleFontSizeCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "badgeFontSizeCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buttonPaddingYCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buttonPaddingXCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "heroMinHeightCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "contentMaxWidthCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "contentGapCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slideOpacityCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "slideIntervalCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "overlayColorCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "about": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "phone": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "email": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "address": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "workingHours": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "copyright": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "newsletterEnabled": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "logoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "footerLogoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "logoText": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "logoHeight": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "footerLogoHeight": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "showPersianName": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "logoPosition": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "footerLogoPosition": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "footerHeavixLogoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "footerMekanixLogoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "footerAriaLogoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellIn7DaysPrepaymentAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellIn7DaysCommissionRate": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedSectionTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedSectionSubtitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedSectionLimit": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedSectionAnimation": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedSectionVerifiedOnly": {
        "type": "Boolean",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "trustedBrandsTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "trustedBrandsSubtitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "trustedBrandsDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "trustedBrandsLimit": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "trustedBrandsTickerSpeed": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "logoAnimationDurationMs": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "compareVisibleAttributeIds": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "manualPaymentEnabled": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "zarinpalEnabled": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "zarinpalConfiguredAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "href": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "order": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "parentId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "openInNew": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "firstName": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "lastName": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "email": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "mobile": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "passwordHash": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "role": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "emailVerified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "mobileVerified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "lastLoginAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verificationDeadline": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "avgRating": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "reviewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "platform": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "videoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "thumbnailUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "duration": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "prompt": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "taskId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "caption": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "hashtags": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "idempotencyKey": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "actorId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "actorType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "action": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "beforeJson": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "afterJson": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "ip": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "userAgent": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "requestId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "resource": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "roleId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "permissionId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "roleId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "canonicalName": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "source": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "confidence": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "serialNumber": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "manufactureYear": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "hours": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "ownershipHistory": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "partNumber": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "oemNumber": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "attachmentType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "capacity": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sourceEntityType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sourceEntityId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "targetEntityType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "targetEntityId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "relationType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "confidence": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "source": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "query": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "normalizedQuery": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "resultCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "ip": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "categorySlug": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brandSlug": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "hasResults": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "taskType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "config": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "lastRunAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "lastStatus": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "score": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "metadata": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "metaTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "metaDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "keywords": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "canonicalUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "ogImage": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "ogTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "ogDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "structuredData": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "robotsIndex": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "robotsFollow": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sitemapPriority": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sitemapChangeFreq": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "score": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dismissed": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "clickedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "labelFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "labelEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "metric": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "customValue": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "trackingCode": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "attributeValues": {
        "type": "Json",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "mediaAssetIds": {
        "type": "Json",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerName": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerMobile": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "deviceName": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "modelName": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "year": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "workingHours": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "province": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "expectedPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "prepaymentPaid": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "prepaymentAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "currentStep": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "inspectionDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "valuationPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "salePrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "commissionAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "soldAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "askingPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "estimatedPrice": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "priceLower": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "priceUpper": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "currency": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "normalizedPrice": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "source": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sourceType": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "observedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "market": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "quality": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "confidence": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "comparableCount": {
        "type": "Int",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "estimatedPrice": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "priceLower": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "priceUpper": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "confidence": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "comparableCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dataFreshness": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "mainDrivers": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "warnings": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "modelVersion": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "originalEstimate": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "overridePrice": {
        "type": "Float",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "overriddenBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "overriddenAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "participant1Id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "participant2Id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "lastMessageAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "lastMessagePreview": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "conversationId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "senderId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "body": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "attachmentUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "read": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "readAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "eventType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "query": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "page": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "referrer": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "ip": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "userAgent": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "metadata": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "action": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "riskScore": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "flaggedIssues": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "moderatorId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "subscriptionId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "orderId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "amount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "currency": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "gateway": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "providerReference": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "trackingCode": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "idempotencyKey": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "paidAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "planCode": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "billingPeriod": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "receiptUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "receiptSubmittedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "reviewedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "reviewedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "rejectionReason": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "authorId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "dealId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "orderId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "rating": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "body": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "verifiedDeal": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerResponse": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerRespondedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "moderatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dealNumber": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sourceType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sourceId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "buyerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "agreedAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "currency": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "transactionType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "agreedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "confirmedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "completedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cancelledAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cancelReason": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "orderNumber": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dealId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "titleSnapshot": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "priceSnapshot": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "currencySnapshot": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sellerSnapshot": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "buyerSnapshot": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "quantity": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "commissionRate": {
        "type": "Float",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "commissionAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sellerAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "confirmedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "fulfilledAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "completedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "cancelledAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "dealId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "orderId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "evidence": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "openedBy": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "openedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "resolution": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "resolvedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "resolvedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "disputeId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "uploadedBy": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "titleFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "titleEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "groupId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "titleFa": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "titleEn": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "href": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "permissionKey": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "featureFlag": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "openInNewTab": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "theme": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "density": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "locale": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "timezone": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sidebarCollapsed": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "pinnedItems": {
        "type": "Json",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "hiddenItems": {
        "type": "Json",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "dashboardLayout": {
        "type": "Json",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "defaultPageSize": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "resourceKey": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "scope": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "config": {
        "type": "Json",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "isDefault": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "pageType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "publishedVersionId": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "scheduledPublishAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "scheduledUnpublishAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "seoTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "seoDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "seoCanonical": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "seoOgImage": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "seoRobotsIndex": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "seoRobotsFollow": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "updatedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "pageId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "version": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "layout": {
        "type": "Json",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "changeLog": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "publishedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "publishedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false,
        "isUpdatedAt": false
      },
      "pageType": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "layout": {
        "type": "Json",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "isSystem": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "personaKey": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "isPrimary": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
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
    ],
    "fieldTypes": {
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "roleKey": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "isPrimary": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true,
        "isUpdatedAt": true
      }
    }
  }
} as const;

export const APP_PREVIEW_EXPORT_IMPORT_ORDER = [
  "AIAgent",
  "AIBudget",
  "AITaskPolicy",
  "AdminNavigationGroup",
  "AdminPage",
  "AdminPageTemplate",
  "AdminPreference",
  "AdminSavedView",
  "AnalyticsEvent",
  "ApplicationIndustry",
  "AttributeDefinition",
  "AuditLog",
  "BrandFamily",
  "Category",
  "Company",
  "CompatibilityEdge",
  "Country",
  "DemandSignal",
  "FeatureFlag",
  "HeroConfig",
  "HomeCategoryConfig",
  "HomePageSection",
  "HomepageLayoutSettings",
  "HotSearch",
  "IndustrialTerm",
  "Industry",
  "KnowledgeEntry",
  "LaunchPhase",
  "ListingQuotaUsage",
  "MenuItem",
  "Opportunity",
  "Permission",
  "Role",
  "SEOMetadata",
  "SearchQuery",
  "Service",
  "ServiceType",
  "SiteSettings",
  "SiteStat",
  "SiteWidget",
  "SubscriptionPlan",
  "TransactionType",
  "AdminNavigationItem",
  "AdminPageVersion",
  "AttributeOption",
  "Brand",
  "CategoryApplicationIndustry",
  "CategoryAttribute",
  "CompanyDocument",
  "CompanyPartner",
  "CompanyVerification",
  "Province",
  "RolePermission",
  "TermAlias",
  "User",
  "Article",
  "BrandAlias",
  "BrandCategory",
  "BrandDisplay",
  "BrandDomain",
  "BrandIndustry",
  "BrandMedia",
  "BrandSEO",
  "City",
  "CompanyClaim",
  "CompanyMembership",
  "Follow",
  "FoundingSeller",
  "GeoZone",
  "Notification",
  "PremiumSubscription",
  "ProductModel",
  "Referral",
  "SavedSearch",
  "UserCommercialPersona",
  "UserRole",
  "BuyRequest",
  "CompanyBranch",
  "Generation",
  "ModelCategory",
  "Product",
  "ProductModelAttribute",
  "Attachment",
  "BuyRequestAttributeValue",
  "BuyRequestImage",
  "Listing",
  "Part",
  "Auction",
  "BuyRequestAttributeOption",
  "Conversation",
  "Deal",
  "DealRoom",
  "Favorite",
  "Inspection",
  "Lead",
  "ListingAttributeValue",
  "ListingImage",
  "ListingOffer",
  "ListingRejection",
  "Machine",
  "MachinePassport",
  "ModerationLog",
  "PriceEstimate",
  "PriceObservation",
  "PriceOverride",
  "RFQ",
  "SellIn7DaysApplication",
  "SocialReel",
  "TransportRequest",
  "UserRecommendation",
  "AuctionBid",
  "AuctionInvite",
  "DealDocument",
  "DealMessage",
  "Message",
  "Order",
  "PassportEvent",
  "RFQQuote",
  "RejectionMessage",
  "Review",
  "Dispute",
  "Payment",
  "DisputeEvidence"
] as const;

export const APP_PREVIEW_EXPORT_SELF_REFERENCES = [
  {
    "model": "Brand",
    "fields": [
      "parentBrandId"
    ]
  },
  {
    "model": "Category",
    "fields": [
      "parentId"
    ]
  }
] as const;

export type AppPreviewExportModel = keyof typeof APP_PREVIEW_EXPORT_MANIFEST;

export const APP_PREVIEW_BACKUP_MIGRATION_ORDER = [
  "20261207130000_sell7_dynamic_attributes_listing_link",
  "20261208190000_monthly_listing_quotas_and_featured_expiry",
  "20261210120000_add_listing_quota_runtime_schema",
  "20261210193000_sell7_b2_upload_grants",
  "20261212120000_add_homepage_layout_settings",
  "20261212130000_add_private_auction_invitations",
  "20270101190000_sms_abuse_controls",
] as const;

export type AppPreviewBackupOperation = "RECONCILE_ALREADY_PRESENT" | "APPLY_ONE_PENDING";
export interface AppPreviewExportPlan {
  planId: "pre-sell7-b2-grants-v1" | "post-sell7-b2-grants-v1" | "post-homepage-layout-v1" | "pre-sms-abuse-controls-v1";
  stage: 0 | 1 | 2;
  manifest: Record<string, {
    delegate: string;
    primaryKey: readonly string[];
    fields: readonly string[];
    fieldTypes: Record<string, { type: string; isList: boolean; isRequired: boolean; isUpdatedAt?: boolean }>;
  }>;
  importOrder: readonly string[];
  selfReferences: readonly { model: string; fields: readonly string[] }[];
}

const PRE_AUCTION_MIGRATION_FIELDS = [
  "visibility",
  "sealedBids",
  "sellerDecision",
  "sellerDecisionAt",
  "sellerDecisionById",
] as const;

/**
 * Build the export allowlist for the exact App Preview schema state immediately
 * before the selected Migration Gate v2 operation. The first three migrations
 * are reconciliation-only and already exist structurally. The final four are
 * applied one at a time; later tables/columns must not be queried prematurely.
 */
export function getAppPreviewExportPlan(
  migrationName: string,
  operation: AppPreviewBackupOperation,
): AppPreviewExportPlan {
  const migrationIndex = APP_PREVIEW_BACKUP_MIGRATION_ORDER.indexOf(
    migrationName as (typeof APP_PREVIEW_BACKUP_MIGRATION_ORDER)[number],
  );
  if (migrationIndex < 0) throw new Error("Unknown App Preview backup migration.");
  if (migrationIndex < 3 && operation !== "RECONCILE_ALREADY_PRESENT") {
    throw new Error("The selected migration is reconciliation-only.");
  }
  if (migrationIndex >= 3 && operation !== "APPLY_ONE_PENDING") {
    throw new Error("The selected migration must be applied individually.");
  }

  const stage: 0 | 1 | 2 =
    operation === "RECONCILE_ALREADY_PRESENT" || migrationIndex === 3
      ? 0
      : migrationIndex === 4
        ? 1
        : 2;
  const excludedModels = new Set<string>();
  // Auction invitations are introduced by migration 6; exclude them from
  // the pre-migration backup for that migration, but include them for SMS.
  if (migrationIndex < 6) excludedModels.add("AuctionInvite");
  // Homepage layout settings are introduced by migration 5.
  if (stage < 2) excludedModels.add("HomepageLayoutSettings");
  const excludedFields: Record<string, Set<string>> = {};
  if (migrationIndex < 6) excludedFields.Auction = new Set(PRE_AUCTION_MIGRATION_FIELDS);
  if (stage === 0) {
    excludedFields.SellIn7DaysApplication = new Set(["mediaAssetIds"]);
  }

  const fullManifest = APP_PREVIEW_EXPORT_MANIFEST as unknown as Record<
    string,
    {
      delegate: string;
      primaryKey: readonly string[];
      fields: readonly string[];
      fieldTypes: Record<string, { type: string; isList: boolean; isRequired: boolean; isUpdatedAt?: boolean }>;
    }
  >;
  const manifest = Object.fromEntries(
    Object.entries(fullManifest)
      .filter(([model]) => !excludedModels.has(model))
      .map(([model, spec]) => {
        const fields = spec.fields.filter((field) => !excludedFields[model]?.has(field));
        const fieldTypes = Object.fromEntries(fields.map((field) => [field, spec.fieldTypes[field]]));
        return [model, { ...spec, fields, fieldTypes }];
      }),
  );
  const importOrder = APP_PREVIEW_EXPORT_IMPORT_ORDER.filter((model) =>
    Object.prototype.hasOwnProperty.call(manifest, model),
  );
  const selfReferences = APP_PREVIEW_EXPORT_SELF_REFERENCES
    .filter((entry) => Object.prototype.hasOwnProperty.call(manifest, entry.model))
    .map((entry) => ({
      model: entry.model,
      fields: entry.fields.filter((field) => manifest[entry.model].fields.includes(field)),
    }))
    .filter((entry) => entry.fields.length > 0);

  const planId = stage === 0
    ? "pre-sell7-b2-grants-v1"
    : stage === 1
      ? "post-sell7-b2-grants-v1"
      : migrationIndex === 6
        ? "pre-sms-abuse-controls-v1"
        : "post-homepage-layout-v1";
  return { planId, stage, manifest, importOrder, selfReferences };
}

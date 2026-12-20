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
  "CompanyInvitation": "Pending invitation/token state is ephemeral; invitations can be reissued after restore."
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
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "shortName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "logoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "website": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "country": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "featured": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verification": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "parentBrandId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brandFamilyId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "manufacturer": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "foundedYear": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "value": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "normalizedValue": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "language": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "confidence": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "logoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "website": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "country": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "industry": {
        "type": "String",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "domain": {
        "type": "String",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "metaTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "metaDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "keywords": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "ogImage": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "showOnHomepage": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "showInFooter": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "accentColor": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "displayOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "parentId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "imageUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "domain": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "layer": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "taxPath": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "featured": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "showOnHome": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "level": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "imageUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "featured": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "homeCategoryGeneration": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "homeCategoryParentId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "applicationIndustryId": {
        "type": "String",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "code": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "phoneCode": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "countryId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "code": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sourceCode": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "provinceId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sourceCode": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "latitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "longitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "level": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "boundaryGeoJson": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "centerLatitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "centerLongitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "countryId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "provinceId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "isActive": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "labelFa": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "labelEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "unit": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "required": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "filterable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "searchable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "visibleOnCard": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "visibleOnDetail": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "seoRelevant": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "aiRelevant": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "value": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "label": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "required": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "filterable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "searchable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "displayOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "textValue": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "numberValue": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "booleanValue": {
        "type": "Boolean",
        "isList": false,
        "isRequired": false
      },
      "dateValue": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "optionId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "unit": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sourceType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "confidence": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "sourceReference": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "required": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "filterable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "searchable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortable": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "displayOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "yearFrom": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "yearTo": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "shortDesc": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "price": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "priceType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "listingType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "province": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "locationLatitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "locationLongitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "locationAccuracyMeters": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "locationUpdatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "year": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "workingHours": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "featured": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "featuredUntil": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "featuredSource": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "showInLatest": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "viewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "favoriteCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "publishedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "soldAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "sellerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellerName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sourceUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sourceSite": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellIn7DaysOptIn": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "termsAcceptedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "termsVersion": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "rentalPeriod": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "deposit": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "minimumRentalPeriod": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "operatorIncluded": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "fuelIncluded": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "transportIncluded": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "availabilityStart": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "availabilityEnd": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "modelName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "transactionTypeId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "serviceTypeId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "countryId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "provinceId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cityId": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "alt": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "isPrimary": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "category": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brandPref": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "transaction": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "budgetMin": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "budgetMax": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "province": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "countryId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "provinceId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cityId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "locationLatitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "locationLongitude": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "locationAccuracyMeters": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "locationUpdatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "deadline": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "viewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "requesterName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "requesterPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "termsAcceptedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "termsVersion": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "publishedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "quantity": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "modelName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "serviceTypeId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "intent": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "idempotencyKey": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "buyRequestId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "assetId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "alt": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "isPrimary": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "buyRequestId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "attributeId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "optionId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "textValue": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "numberValue": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "booleanValue": {
        "type": "Boolean",
        "isList": false,
        "isRequired": false
      },
      "dateValue": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "unit": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sourceType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "confidence": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "sourceReference": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "attributeValueId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "optionId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "query": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "categorySlug": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brandSlug": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "minPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "maxPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "notifyEmail": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "notifyPush": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "lastNotifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "matchCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "leadType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "viewerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "viewerName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "note": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "assignedToId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "score": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "scoreVersion": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "scoreBreakdown": {
        "type": "Json",
        "isList": false,
        "isRequired": false
      },
      "scoredAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "scoreOverrideById": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "scoreOverrideReason": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "scoreOverrideNote": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "scoreOverrideAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "excerpt": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "content": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "category": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "tags": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "coverImage": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "viewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "publishedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "authorId": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "followType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "targetId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "term": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "link": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "count": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "content": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "value": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "unit": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "source": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sourceUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sourceRef": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "aiSuggested": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "dailyLimitUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "monthlyLimitUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "dailySpendUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "monthlySpendUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "dailyResetAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "monthlyResetAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "taskType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "allowedRoles": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "hourlyLimit": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "dailyLimit": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "maxInputChars": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "maxOutputTokens": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "model": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "timeoutMs": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "costCeilingUsd": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "phase": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "targetValue": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "currentValue": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "startDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "endDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "query": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "category": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brand": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "resultCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "intent": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "convertedToRequest": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "machineType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brandPref": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "quantity": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "specJson": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "budgetMin": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "budgetMax": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "location": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "deadline": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "terms": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "buyerName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buyerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "buyerEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buyerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "rfqId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sellerName": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sellerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sellerEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "unitPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true
      },
      "totalPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true
      },
      "deliveryTime": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "startPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true
      },
      "reservePrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "minIncrement": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true
      },
      "startDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "endDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "visibility": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sealedBids": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sellerDecision": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sellerDecisionAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "sellerDecisionById": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "winnerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "winnerName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "winningBid": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "inspectionReport": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "auctionId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "invitedById": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "respondedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "auctionId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "bidderName": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "bidderPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "bidderId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "amount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true
      },
      "isWinning": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "canonical": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "termId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "alias": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "aliasType": {
        "type": "String",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "label": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "enabled": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "rolloutPct": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "claimantName": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "claimantPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "claimantEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "claimantRole": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "evidence": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "reviewedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "offerAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true
      },
      "message": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "counterAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "buyerName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buyerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "buyerEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buyerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellerNote": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "respondedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "reasonLabel": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "adminNote": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "rejectionId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "senderRole": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "senderName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "message": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "body": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "link": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "read": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "data": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "referrerId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "referralCode": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "referredEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "referredMobile": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "referredUserId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "reward": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "completedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "badgeType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "benefits": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "quotaType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "periodStart": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "code": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "priceMonthly": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true
      },
      "priceYearly": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "currency": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "featuredCredits": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "monthlyOrdinaryListings": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "analyticsAccess": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "aiAssistantAccess": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "priorityLeads": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "companyPage": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "maxListings": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "maxImages": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "verifiedBadge": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "supportLevel": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "popular": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "featuresJson": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "plan": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "startedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "featuredCredits": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "analyticsAccess": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "aiAssistantAccess": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "priorityLeads": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "companyPage": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "amount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "paymentRef": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "serialNumber": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "inspectionDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "inspectionResult": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "passportId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "eventType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "date": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "performedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "businessType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "logoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "coverImage": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "website": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "phone": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "email": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "address": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "province": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "premium": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "metaTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "metaDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "viewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "avgRating": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "reviewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "partnerId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "requestedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "acceptedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "address": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cityId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "phone": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "isHeadquarters": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "verificationType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "submittedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "reviewedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "reviewedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "evidence": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "expiresAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "revokedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "revokedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "revokeReason": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "buyerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buyerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sellerPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "buyerConfirmed": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sellerConfirmed": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "agreedPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "lastMessageAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "senderRole": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "senderName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "message": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "attachmentUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "uploadedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "requestedBy": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "inspectorId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "scheduledDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "completedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "checklist": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "score": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "reportUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "photos": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "price": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "origin": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "destination": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "cargoType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cargoWeight": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "cargoLength": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "cargoWidth": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "cargoHeight": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "vehicleType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "loadingDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "deliveryDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "quotedPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "carrierName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "carrierPhone": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "trackingCode": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "requestedBy": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "homepageSectionPaddingTopDesktop": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "homepageSectionPaddingBottomDesktop": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "homepageSectionPaddingTopTablet": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "homepageSectionPaddingBottomTablet": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "homepageSectionPaddingTopMobile": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "homepageSectionPaddingBottomMobile": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "subtitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "order": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "config": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": false
      },
      "cinematicConfig": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "id": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "badge": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "title1": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "highlight": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "subtitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buttonText": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buttonLink": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "secondBtnText": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "secondBtnLink": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slide1": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slide2": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slide3": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardServicesImg": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardFeaturedImg": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardExclusiveImg": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardServicesListingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardFeaturedListingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardExclusiveListingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "animationType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "statsWidth": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardHeight": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardWidth": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "titleFontSize": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "badgeAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "titleAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "highlightAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "subtitleAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buttonAlign": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "statsWidthCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "statsPaddingCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "statsGapCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardWidthCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardHeightCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardGapCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "cardRadiusCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "titleFontSizeCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "subtitleFontSizeCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "badgeFontSizeCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buttonPaddingYCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buttonPaddingXCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "heroMinHeightCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "contentMaxWidthCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "contentGapCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slideOpacityCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "slideIntervalCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "overlayColorCustom": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "about": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "phone": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "email": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "address": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "workingHours": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "copyright": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "newsletterEnabled": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "logoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "footerLogoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "logoText": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "logoHeight": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "footerLogoHeight": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "showPersianName": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "logoPosition": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "footerLogoPosition": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "footerHeavixLogoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "footerMekanixLogoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "footerAriaLogoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellIn7DaysPrepaymentAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "sellIn7DaysCommissionRate": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "verifiedSectionTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verifiedSectionSubtitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verifiedSectionLimit": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "verifiedSectionAnimation": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verifiedSectionVerifiedOnly": {
        "type": "Boolean",
        "isList": false,
        "isRequired": false
      },
      "trustedBrandsTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "trustedBrandsSubtitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "trustedBrandsDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "trustedBrandsLimit": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "trustedBrandsTickerSpeed": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "logoAnimationDurationMs": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "compareVisibleAttributeIds": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "manualPaymentEnabled": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "zarinpalEnabled": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "zarinpalConfiguredAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "href": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "order": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "parentId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "openInNew": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "firstName": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "lastName": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "email": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "mobile": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "passwordHash": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "userType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "role": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "emailVerified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "mobileVerified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "companyName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "lastLoginAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "verificationDeadline": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "avgRating": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "reviewCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "platform": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "videoUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "thumbnailUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "duration": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "prompt": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "taskId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "caption": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "hashtags": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "idempotencyKey": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "actorId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "actorType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "action": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "beforeJson": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "afterJson": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "ip": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "userAgent": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "requestId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "resource": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "roleId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "permissionId": {
        "type": "String",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "roleId": {
        "type": "String",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "canonicalName": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "source": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "confidence": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "serialNumber": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "manufactureYear": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "hours": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "ownershipHistory": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "partNumber": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "oemNumber": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "attachmentType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "capacity": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "sourceEntityType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sourceEntityId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "targetEntityType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "targetEntityId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "relationType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "confidence": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "source": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verified": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "verifiedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "verifiedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "query": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "normalizedQuery": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "resultCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "ip": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "categorySlug": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brandSlug": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "hasResults": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "nameEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "taskType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "config": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "lastRunAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "lastStatus": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "score": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "metadata": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "entityType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "entityId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "metaTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "metaDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "keywords": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "canonicalUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "ogImage": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "ogTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "ogDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "structuredData": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "robotsIndex": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "robotsFollow": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sitemapPriority": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "sitemapChangeFreq": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "score": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "dismissed": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "clickedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "labelFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "labelEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "metric": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "customValue": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "trackingCode": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "attributeValues": {
        "type": "Json",
        "isList": false,
        "isRequired": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "mediaAssetIds": {
        "type": "Json",
        "isList": false,
        "isRequired": false
      },
      "sellerName": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sellerMobile": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sellerEmail": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "deviceName": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "modelName": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "year": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "workingHours": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "condition": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "province": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "city": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "expectedPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "prepaymentPaid": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "prepaymentAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "currentStep": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "inspectionDate": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "valuationPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "salePrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "commissionAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "soldAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "productId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "modelId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "askingPrice": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "estimatedPrice": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "priceLower": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "priceUpper": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "currency": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "normalizedPrice": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "source": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sourceType": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "observedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "market": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "quality": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "confidence": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "comparableCount": {
        "type": "Int",
        "isList": false,
        "isRequired": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "estimatedPrice": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "priceLower": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "priceUpper": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "confidence": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "comparableCount": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "dataFreshness": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "mainDrivers": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "warnings": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "modelVersion": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "originalEstimate": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "overridePrice": {
        "type": "Float",
        "isList": false,
        "isRequired": true
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "overriddenBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "overriddenAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "participant1Id": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "participant2Id": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "lastMessageAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "lastMessagePreview": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "conversationId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "senderId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "body": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "attachmentUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "read": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "readAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "eventType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "categoryId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "brandId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "query": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "page": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "referrer": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "ip": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "userAgent": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "metadata": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "action": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "riskScore": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "flaggedIssues": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "moderatorId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "subscriptionId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "orderId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "amount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true
      },
      "currency": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "gateway": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "providerReference": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "trackingCode": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "idempotencyKey": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "paidAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "planCode": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "billingPeriod": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "receiptUrl": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "receiptSubmittedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "reviewedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "reviewedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "rejectionReason": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "authorId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "dealRoomId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "dealId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "orderId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "rating": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "body": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "verifiedDeal": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sellerResponse": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellerRespondedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "adminNotes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "moderatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "dealNumber": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sourceType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sourceId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "buyerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sellerId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "listingId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "agreedAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "currency": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "transactionType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "agreedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "confirmedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "completedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "cancelledAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "cancelReason": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "orderNumber": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "dealId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "titleSnapshot": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "priceSnapshot": {
        "type": "BigInt",
        "isList": false,
        "isRequired": true
      },
      "currencySnapshot": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sellerSnapshot": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "buyerSnapshot": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "quantity": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "commissionRate": {
        "type": "Float",
        "isList": false,
        "isRequired": false
      },
      "commissionAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "sellerAmount": {
        "type": "BigInt",
        "isList": false,
        "isRequired": false
      },
      "confirmedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "fulfilledAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "completedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "cancelledAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "notes": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "dealId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "orderId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "reason": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "evidence": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "openedBy": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "openedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "resolution": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "resolvedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "resolvedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "disputeId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "type": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "url": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "uploadedBy": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "titleFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "titleEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "groupId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "titleFa": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "titleEn": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "href": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "icon": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "permissionKey": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "featureFlag": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "openInNewTab": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "theme": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "density": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "locale": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "timezone": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "sidebarCollapsed": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "pinnedItems": {
        "type": "Json",
        "isList": false,
        "isRequired": false
      },
      "hiddenItems": {
        "type": "Json",
        "isList": false,
        "isRequired": false
      },
      "dashboardLayout": {
        "type": "Json",
        "isList": false,
        "isRequired": false
      },
      "defaultPageSize": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "resourceKey": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "scope": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "config": {
        "type": "Json",
        "isList": false,
        "isRequired": true
      },
      "isDefault": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "active": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "title": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "slug": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "pageType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "publishedVersionId": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "scheduledPublishAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "scheduledUnpublishAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "seoTitle": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "seoDescription": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "seoCanonical": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "seoOgImage": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "seoRobotsIndex": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "seoRobotsFollow": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "updatedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "pageId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "version": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "layout": {
        "type": "Json",
        "isList": false,
        "isRequired": true
      },
      "changeLog": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "publishedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": false
      },
      "publishedBy": {
        "type": "String",
        "isList": false,
        "isRequired": false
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
        "isRequired": true
      },
      "key": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "name": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "description": {
        "type": "String",
        "isList": false,
        "isRequired": false
      },
      "pageType": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "layout": {
        "type": "Json",
        "isList": false,
        "isRequired": true
      },
      "isSystem": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "sortOrder": {
        "type": "Int",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "personaKey": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "isPrimary": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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
        "isRequired": true
      },
      "companyId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "userId": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "roleKey": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "status": {
        "type": "String",
        "isList": false,
        "isRequired": true
      },
      "isPrimary": {
        "type": "Boolean",
        "isList": false,
        "isRequired": true
      },
      "createdAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
      },
      "updatedAt": {
        "type": "DateTime",
        "isList": false,
        "isRequired": true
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

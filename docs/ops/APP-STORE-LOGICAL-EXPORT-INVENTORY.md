# HEAVIX App + Store logical-export schema inventory

**Status:** Inventory for architecture review only — not an approved export manifest.  
**Date:** 2027-01-01  
**Canonical source branch:** `integration/preview-readiness-workerd-2026-11-15`  
**Prisma toolchain:** `prisma` and `@prisma/client` = `6.19.3`  
**Scope:** schema metadata only; no Preview/Production connection and no row data read.

## Source fingerprints

| Source | Blob SHA |
|---|---|
| `prisma/schema.prisma` (App) | `1fe1f0a62e96bc63964384f7dbdacf14f307ebee` |
| `prisma/store/schema.prisma` (Store) | `b5ca8e80c6a3bc25fae33d984d15274025e7948b` |
| `package.json` | `c0c64616d985323a742ddd7cb7241404e56b5d6e` |

## Inventory summary

- App schema: **133 models**, 1552 scalar/enum fields and 312 relation fields.
- Store schema: **34 models**, 341 scalar/enum fields and 70 relation fields.
- Combined inventory: **167 models**. The existing CI proof covers only App `Brand` and Store `CarModel`; it is not full-schema coverage.
- This document enumerates schema fields, not live rows, database objects outside Prisma models, or media binaries.

## Classification policy for review

This pass applies **explicit field-name lists**, not substring matching. It is still a triage aid, not semantic approval. Unflagged fields are not automatically safe, and the same field name may mean different things in different models.

| Class | Meaning | Default handling proposal |
|---|---|---|
| Credential/auth | Password hashes, session tokens, API keys, secrets, OTPs, private keys | Exclude ephemeral tokens and keys. Password hashes require a separate explicit decision; if retained, only inside the Age-encrypted payload and offline custody boundary. |
| Payment-sensitive | Card data, gateway authority/reference, merchant settings, receipts | Exclude payment credentials and card data. Retain only non-secret transaction metadata after field-level review. |
| Direct identifier | Email, phone, national code, address, precise location, IP/user-agent, person names, shipment/referral identifiers | Restricted personal/operational data. Include only if required for recovery, encrypted before leaving the Worker boundary, and never emit to logs. |
| Free-text/content | Messages, notes, descriptions, content, evidence, before/after JSON, inputs/outputs | Restricted content; inspect for embedded secrets and personal data. Exclude operational logs/queues unless recovery requirements justify them. |
| Unflagged business data | No explicit field-name flag | Still requires semantic and relation review; not an automatic allow decision. |

### Initial whole-model exclusion candidates

- App `Session`, `AdminSession`, and `VerificationCode`: ephemeral authentication/session material; do not restore active sessions or outstanding verification codes.
- App `Setting`: arbitrary key/value storage cannot be safely classified without a key-by-key allowlist.
- These are proposed exclusions for review, not runtime behavior.

### Important scope boundaries

- Store and App remain separate databases and separate snapshots; there is no cross-database atomic snapshot.
- Prisma logical export does not by itself capture DDL, extensions, roles, grants, triggers, all sequences, or media object bytes. Those require separate, explicitly tested recovery mechanisms.
- Do not use the existing Node.js `pg_dump` endpoint on Cloudflare Workers. Do not pass full-access Prisma Postgres credentials to GitHub Actions.
- A Worker-mediated export remains an application-layer control over a provider credential that is full-access at the database layer. It is not database-enforced least privilege. The existing archive hard gate remains closed pending independent review and a complete restore proof.

## App model and field inventory

## App (133 models)

### Brand
- Scalar fields (21): id:String, name:String, nameEn:String?, shortName:String?, slug:String, logoUrl:String?, website:String?, country:String?, description:String?, featured:Boolean, active:Boolean, status:String, type:String?, verification:String, parentBrandId:String?, brandFamilyId:String?, manufacturer:String?, foundedYear:Int?, sortOrder:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (15): parentBrand:Brand?, childBrands:Brand[], brandFamily:BrandFamily?, priceObservations:PriceObservation[], categories:BrandCategory[], domains:BrandDomain[], media:BrandMedia[], seo:BrandSEO?, display:BrandDisplay?, models:ProductModel[], products:Product[], listings:Listing[], aliases:BrandAlias[], industries:BrandIndustry[], buyRequests:BuyRequest[]
- Review flags: description [free-text/content]

### BrandAlias
- Scalar fields (8): id:String, brandId:String, value:String, normalizedValue:String, language:String, type:String, confidence:Int, createdAt:DateTime
- Relation fields (1): brand:Brand
- Review flags: No field-name flag; semantic review still required.

### BrandFamily
- Scalar fields (11): id:String, name:String, nameEn:String?, slug:String, description:String?, logoUrl:String?, website:String?, country:String?, sortOrder:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): brands:Brand[]
- Review flags: description [free-text/content]

### BrandIndustry
- Scalar fields (3): id:String, brandId:String, industry:String
- Relation fields (1): brand:Brand
- Review flags: No field-name flag; semantic review still required.

### Industry
- Scalar fields (7): id:String, key:String, nameFa:String, nameEn:String?, sortOrder:Int, active:Boolean, createdAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### BrandCategory
- Scalar fields (3): id:String, brandId:String, categoryId:String
- Relation fields (2): brand:Brand, category:Category
- Review flags: No field-name flag; semantic review still required.

### BrandDomain
- Scalar fields (3): id:String, brandId:String, domain:String
- Relation fields (1): brand:Brand
- Review flags: No field-name flag; semantic review still required.

### BrandMedia
- Scalar fields (6): id:String, brandId:String, type:String, url:String, title:String?, sortOrder:Int
- Relation fields (1): brand:Brand
- Review flags: No field-name flag; semantic review still required.

### BrandSEO
- Scalar fields (6): id:String, brandId:String, metaTitle:String?, metaDescription:String?, keywords:String?, ogImage:String?
- Relation fields (1): brand:Brand
- Review flags: metaDescription [free-text/content]

### BrandDisplay
- Scalar fields (6): id:String, brandId:String, showOnHomepage:Boolean, showInFooter:Boolean, accentColor:String?, displayOrder:Int
- Relation fields (1): brand:Brand
- Review flags: No field-name flag; semantic review still required.

### Category
- Scalar fields (18): id:String, parentId:String?, name:String, nameEn:String?, slug:String, icon:String?, imageUrl:String?, description:String?, domain:String?, layer:String, taxPath:String?, featured:Boolean, active:Boolean, showOnHome:Boolean, sortOrder:Int, level:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (12): parent:Category?, children:Category[], listings:Listing[], attributes:CategoryAttribute[], modelAttributes:ProductModelAttribute[], brands:BrandCategory[], modelCategories:ModelCategory[], models:ProductModel[], products:Product[], appIndustries:CategoryApplicationIndustry[], priceObservations:PriceObservation[], buyRequests:BuyRequest[]
- Review flags: description [free-text/content]

### TransactionType
- Scalar fields (9): id:String, key:String, nameFa:String, nameEn:String?, description:String?, icon:String?, active:Boolean, sortOrder:Int, createdAt:DateTime
- Relation fields (1): listings:Listing[]
- Review flags: description [free-text/content]

### ServiceType
- Scalar fields (9): id:String, key:String, nameFa:String, nameEn:String?, description:String?, icon:String?, active:Boolean, sortOrder:Int, createdAt:DateTime
- Relation fields (2): listings:Listing[], buyRequests:BuyRequest[]
- Review flags: description [free-text/content]

### Service
- Scalar fields (12): id:String, key:String, nameFa:String, nameEn:String?, description:String?, icon:String?, imageUrl:String?, sortOrder:Int, active:Boolean, featured:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: description [free-text/content]

### HomeCategoryConfig
- Scalar fields (4): id:String, homeCategoryGeneration:Int, homeCategoryParentId:String?, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### ApplicationIndustry
- Scalar fields (8): id:String, key:String, nameFa:String, nameEn:String?, icon:String?, sortOrder:Int, active:Boolean, createdAt:DateTime
- Relation fields (1): categories:CategoryApplicationIndustry[]
- Review flags: No field-name flag; semantic review still required.

### CategoryApplicationIndustry
- Scalar fields (3): id:String, categoryId:String, applicationIndustryId:String
- Relation fields (2): category:Category, applicationIndustry:ApplicationIndustry
- Review flags: No field-name flag; semantic review still required.

### Country
- Scalar fields (7): id:String, name:String, nameEn:String?, code:String?, phoneCode:String?, sortOrder:Int, createdAt:DateTime
- Relation fields (4): provinces:Province[], listings:Listing[], buyRequests:BuyRequest[], geoZones:GeoZone[]
- Review flags: No field-name flag; semantic review still required.

### Province
- Scalar fields (8): id:String, countryId:String, name:String, nameEn:String?, code:String?, sourceCode:String?, sortOrder:Int, createdAt:DateTime
- Relation fields (5): country:Country, cities:City[], listings:Listing[], buyRequests:BuyRequest[], geoZones:GeoZone[]
- Review flags: No field-name flag; semantic review still required.

### City
- Scalar fields (9): id:String, provinceId:String, name:String, nameEn:String?, sourceCode:String?, latitude:Float?, longitude:Float?, sortOrder:Int, createdAt:DateTime
- Relation fields (4): province:Province, listings:Listing[], buyRequests:BuyRequest[], branches:CompanyBranch[]
- Review flags: latitude [direct identifier]; longitude [direct identifier]

### GeoZone
- Scalar fields (12): id:String, name:String, slug:String, level:String, boundaryGeoJson:String, centerLatitude:Float?, centerLongitude:Float?, countryId:String?, provinceId:String?, isActive:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): country:Country?, province:Province?
- Review flags: centerLatitude [direct identifier]; centerLongitude [direct identifier]

### AttributeDefinition
- Scalar fields (19): id:String, key:String?, name:String, nameEn:String?, labelFa:String?, labelEn:String?, type:String, unit:String?, required:Boolean, filterable:Boolean, searchable:Boolean, sortable:Boolean, visibleOnCard:Boolean, visibleOnDetail:Boolean, seoRelevant:Boolean, aiRelevant:Boolean, sortOrder:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (5): options:AttributeOption[], categories:CategoryAttribute[], modelAttributes:ProductModelAttribute[], values:ListingAttributeValue[], buyRequestValues:BuyRequestAttributeValue[]
- Review flags: No field-name flag; semantic review still required.

### AttributeOption
- Scalar fields (5): id:String, attributeId:String, value:String, label:String?, sortOrder:Int
- Relation fields (3): attribute:AttributeDefinition, buyRequestValues:BuyRequestAttributeValue[], buyRequestOptionRows:BuyRequestAttributeOption[]
- Review flags: No field-name flag; semantic review still required.

### CategoryAttribute
- Scalar fields (9): id:String, categoryId:String, attributeId:String, active:Boolean, required:Boolean, filterable:Boolean, searchable:Boolean, sortable:Boolean, displayOrder:Int
- Relation fields (2): category:Category, attribute:AttributeDefinition
- Review flags: No field-name flag; semantic review still required.

### ListingAttributeValue
- Scalar fields (16): id:String, listingId:String, attributeId:String, textValue:String?, numberValue:Float?, booleanValue:Boolean?, dateValue:DateTime?, optionId:String?, unit:String?, sourceType:String?, confidence:Float?, sourceReference:String?, verifiedAt:DateTime?, verifiedBy:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): listing:Listing, attribute:AttributeDefinition
- Review flags: No field-name flag; semantic review still required.

### ProductModel
- Scalar fields (11): id:String, brandId:String, name:String, nameEn:String?, slug:String, description:String?, categoryId:String?, status:String, sortOrder:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (8): brand:Brand, category:Category?, modelCategories:ModelCategory[], modelAttributes:ProductModelAttribute[], generations:Generation[], listings:Listing[], products:Product[], buyRequests:BuyRequest[]
- Review flags: description [free-text/content]

### ModelCategory
- Scalar fields (3): id:String, modelId:String, categoryId:String
- Relation fields (2): model:ProductModel, category:Category
- Review flags: No field-name flag; semantic review still required.

### ProductModelAttribute
- Scalar fields (11): id:String, modelId:String, categoryId:String, attributeId:String, required:Boolean, filterable:Boolean, searchable:Boolean, sortable:Boolean, displayOrder:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): model:ProductModel, category:Category, attribute:AttributeDefinition
- Review flags: No field-name flag; semantic review still required.

### Generation
- Scalar fields (12): id:String, modelId:String, name:String, nameEn:String?, slug:String, description:String?, yearFrom:Int?, yearTo:Int?, status:String, sortOrder:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): model:ProductModel
- Review flags: description [free-text/content]

### Listing
- Scalar fields (58): id:String, slug:String, title:String, description:String?, shortDesc:String?, price:BigInt?, priceType:String, listingType:String, condition:String?, province:String?, city:String?, locationLatitude:Float?, locationLongitude:Float?, locationAccuracyMeters:Float?, locationUpdatedAt:DateTime?, year:Int?, workingHours:Int?, status:String, featured:Boolean, featuredUntil:DateTime?, featuredSource:String, verified:Boolean, showInLatest:Boolean, viewCount:Int, favoriteCount:Int, publishedAt:DateTime?, expiresAt:DateTime?, soldAt:DateTime?, sellerPhone:String?, sellerName:String?, sourceUrl:String?, sourceSite:String?, adminNotes:String?, sellIn7DaysOptIn:Boolean, termsAcceptedAt:DateTime?, termsVersion:String?, rentalPeriod:String?, deposit:BigInt?, minimumRentalPeriod:Int?, operatorIncluded:Boolean, fuelIncluded:Boolean, transportIncluded:Boolean, availabilityStart:DateTime?, availabilityEnd:DateTime?, createdAt:DateTime, updatedAt:DateTime, brandId:String?, categoryId:String?, modelId:String?, modelName:String?, sellerId:String?, companyId:String?, productId:String?, transactionTypeId:String?, serviceTypeId:String?, countryId:String?, provinceId:String?, cityId:String?
- Relation fields (36): brand:Brand?, category:Category?, model:ProductModel?, seller:User?, company:Company?, product:Product?, transactionType:TransactionType?, serviceType:ServiceType?, rfq:RFQ?, country:Country?, provinceRel:Province?, cityRel:City?, sellIn7DaysApplications:SellIn7DaysApplication[], images:ListingImage[], favorites:Favorite[], leads:Lead[], offers:ListingOffer[], rejections:ListingRejection[], dealRooms:DealRoom[], inspections:Inspection[], transportRequests:TransportRequest[], auctions:Auction[], passport:MachinePassport?, attributeValues:ListingAttributeValue[], socialReels:SocialReel[], machines:Machine[], priceObservations:PriceObservation[], priceEstimates:PriceEstimate[], priceOverrides:PriceOverride[], recommendations:UserRecommendation[], comparisonItems:ComparisonItem[], payments:Payment[], conversations:Conversation[], moderationLogs:ModerationLog[], reviews:Review[], deals:Deal[]
- Review flags: description [free-text/content]; shortDesc [free-text/content]; locationLatitude [direct identifier]; locationLongitude [direct identifier]; locationAccuracyMeters [direct identifier]; locationUpdatedAt [direct identifier]; sellerPhone [direct identifier]; sellerName [direct identifier]; adminNotes [free-text/content]

### ListingImage
- Scalar fields (6): id:String, listingId:String, url:String, alt:String?, isPrimary:Boolean, sortOrder:Int
- Relation fields (1): listing:Listing
- Review flags: No field-name flag; semantic review still required.

### BuyRequest
- Scalar fields (39): id:String, title:String, description:String?, category:String?, brandPref:String?, transaction:String, budgetMin:BigInt?, budgetMax:BigInt?, city:String?, province:String?, countryId:String?, provinceId:String?, cityId:String?, locationLatitude:Float?, locationLongitude:Float?, locationAccuracyMeters:Float?, locationUpdatedAt:DateTime?, deadline:String?, status:String, verified:Boolean, viewCount:Int, requesterName:String?, requesterPhone:String?, termsAcceptedAt:DateTime?, termsVersion:String?, adminNotes:String?, publishedAt:DateTime?, expiresAt:DateTime?, createdAt:DateTime, updatedAt:DateTime, userId:String?, quantity:Int?, categoryId:String?, brandId:String?, modelId:String?, modelName:String?, serviceTypeId:String?, intent:String?, idempotencyKey:String?
- Relation fields (10): user:User?, categoryRef:Category?, brandRef:Brand?, modelRef:ProductModel?, serviceTypeRef:ServiceType?, countryRef:Country?, provinceRef:Province?, cityRef:City?, attributeValues:BuyRequestAttributeValue[], images:BuyRequestImage[]
- Review flags: description [free-text/content]; locationLatitude [direct identifier]; locationLongitude [direct identifier]; locationAccuracyMeters [direct identifier]; locationUpdatedAt [direct identifier]; requesterName [direct identifier]; requesterPhone [direct identifier]; adminNotes [free-text/content]

### BuyRequestImage
- Scalar fields (8): id:String, buyRequestId:String, assetId:String, url:String, alt:String?, isPrimary:Boolean, sortOrder:Int, createdAt:DateTime
- Relation fields (1): buyRequest:BuyRequest
- Review flags: No field-name flag; semantic review still required.

### BuyRequestAttributeValue
- Scalar fields (16): id:String, buyRequestId:String, attributeId:String, optionId:String?, textValue:String?, numberValue:Float?, booleanValue:Boolean?, dateValue:DateTime?, unit:String?, sourceType:String?, confidence:Float?, sourceReference:String?, verifiedAt:DateTime?, verifiedBy:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (4): attribute:AttributeDefinition, option:AttributeOption?, buyRequest:BuyRequest, selectedOptions:BuyRequestAttributeOption[]
- Review flags: No field-name flag; semantic review still required.

### BuyRequestAttributeOption
- Scalar fields (4): id:String, attributeValueId:String, optionId:String, createdAt:DateTime
- Relation fields (2): attributeValue:BuyRequestAttributeValue, option:AttributeOption
- Review flags: No field-name flag; semantic review still required.

### SavedSearch
- Scalar fields (17): id:String, name:String, query:String?, categorySlug:String?, brandSlug:String?, minPrice:BigInt?, maxPrice:BigInt?, condition:String?, city:String?, notifyEmail:Boolean, notifyPush:Boolean, lastNotifiedAt:DateTime?, matchCount:Int, active:Boolean, createdAt:DateTime, updatedAt:DateTime, userId:String?
- Relation fields (1): user:User?
- Review flags: No field-name flag; semantic review still required.

### Favorite
- Scalar fields (4): id:String, createdAt:DateTime, userId:String?, listingId:String
- Relation fields (2): user:User?, listing:Listing
- Review flags: No field-name flag; semantic review still required.

### Lead
- Scalar fields (17): id:String, listingId:String, leadType:String, viewerPhone:String?, viewerName:String?, note:String?, createdAt:DateTime, status:String, assignedToId:String?, score:Int?, scoreVersion:String?, scoreBreakdown:Json?, scoredAt:DateTime?, scoreOverrideById:String?, scoreOverrideReason:String?, scoreOverrideNote:String?, scoreOverrideAt:DateTime?
- Relation fields (3): listing:Listing, assignedTo:User?, scoreOverrideBy:User?
- Review flags: note [free-text/content]; scoreOverrideReason [free-text/content]

### Article
- Scalar fields (14): id:String, slug:String, title:String, excerpt:String?, content:String, category:String, tags:String?, coverImage:String?, status:String, viewCount:Int, publishedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime, authorId:String?
- Relation fields (1): author:User?
- Review flags: content [free-text/content]

### Follow
- Scalar fields (5): id:String, userId:String, followType:String, targetId:String, createdAt:DateTime
- Relation fields (1): user:User
- Review flags: No field-name flag; semantic review still required.

### HotSearch
- Scalar fields (7): id:String, term:String, link:String?, count:Int, active:Boolean, sortOrder:Int, createdAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### SiteWidget
- Scalar fields (6): id:String, key:String, title:String, content:String, active:Boolean, updatedAt:DateTime
- Relation fields (0): —
- Review flags: content [free-text/content]

### KnowledgeEntry
- Scalar fields (16): id:String, entityType:String, entityId:String, title:String, key:String, value:String, unit:String?, source:String, sourceUrl:String?, sourceRef:String?, verified:Boolean, verifiedBy:String?, verifiedAt:DateTime?, aiSuggested:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### AIGatewayLog
- Scalar fields (12): id:String, taskType:String, model:String, input:String?, output:String?, latencyMs:Int?, tokensUsed:Int?, cost:Float?, success:Boolean, error:String?, userId:String?, createdAt:DateTime
- Relation fields (0): —
- Review flags: input [free-text/content]; output [free-text/content]; error [free-text/content]

### AIBudget
- Scalar fields (10): id:String, dailyLimitUsd:Float, monthlyLimitUsd:Float, dailySpendUsd:Float, monthlySpendUsd:Float, dailyResetAt:DateTime?, monthlyResetAt:DateTime?, active:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### AITaskPolicy
- Scalar fields (13): id:String, taskType:String, allowedRoles:String, hourlyLimit:Int, dailyLimit:Int, maxInputChars:Int, maxOutputTokens:Int, model:String, timeoutMs:Int, costCeilingUsd:Float, active:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### LaunchPhase
- Scalar fields (11): id:String, phase:Int, title:String, description:String?, targetValue:Int, currentValue:Int, status:String, startDate:DateTime?, endDate:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: description [free-text/content]

### DemandSignal
- Scalar fields (9): id:String, query:String, category:String?, brand:String?, city:String?, resultCount:Int, intent:String?, convertedToRequest:Boolean, createdAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### RFQ
- Scalar fields (21): id:String, listingId:String?, title:String, description:String?, machineType:String?, brandPref:String?, quantity:Int, specJson:String?, budgetMin:BigInt?, budgetMax:BigInt?, location:String?, deadline:DateTime?, terms:String?, status:String, buyerName:String?, buyerPhone:String, buyerEmail:String?, buyerId:String?, adminNotes:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): listing:Listing?, buyer:User?, quotes:RFQQuote[]
- Review flags: description [free-text/content]; location [direct identifier]; terms [free-text/content]; buyerName [direct identifier]; buyerPhone [direct identifier]; buyerEmail [direct identifier]; adminNotes [free-text/content]

### RFQQuote
- Scalar fields (12): id:String, rfqId:String, sellerName:String, sellerPhone:String, sellerEmail:String?, sellerId:String?, unitPrice:BigInt, totalPrice:BigInt, deliveryTime:String?, notes:String?, status:String, createdAt:DateTime
- Relation fields (2): rfq:RFQ, seller:User?
- Review flags: sellerName [direct identifier]; sellerPhone [direct identifier]; sellerEmail [direct identifier]; notes [free-text/content]

### Auction
- Scalar fields (22): id:String, listingId:String, title:String, description:String?, startPrice:BigInt, reservePrice:BigInt?, minIncrement:BigInt, startDate:DateTime, endDate:DateTime, status:String, visibility:String, sealedBids:Boolean, sellerDecision:String, sellerDecisionAt:DateTime?, sellerDecisionById:String?, winnerId:String?, winnerName:String?, winningBid:BigInt?, inspectionReport:String?, adminNotes:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): listing:Listing, bids:AuctionBid[], invites:AuctionInvite[]
- Review flags: description [free-text/content]; inspectionReport [free-text/content]; adminNotes [free-text/content]

### AuctionInvite
- Scalar fields (9): id:String, auctionId:String, userId:String, companyId:String?, invitedById:String?, status:String, expiresAt:DateTime, respondedAt:DateTime?, createdAt:DateTime
- Relation fields (3): auction:Auction, user:User, company:Company?
- Review flags: No field-name flag; semantic review still required.

### AuctionBid
- Scalar fields (8): id:String, auctionId:String, bidderName:String, bidderPhone:String, bidderId:String?, amount:BigInt, isWinning:Boolean, createdAt:DateTime
- Relation fields (2): auction:Auction, bidder:User?
- Review flags: bidderPhone [direct identifier]

### IndustrialTerm
- Scalar fields (7): id:String, canonical:String, entityType:String?, entityId:String?, description:String?, active:Boolean, createdAt:DateTime
- Relation fields (1): aliases:TermAlias[]
- Review flags: description [free-text/content]

### TermAlias
- Scalar fields (4): id:String, termId:String, alias:String, aliasType:String
- Relation fields (1): term:IndustrialTerm
- Review flags: No field-name flag; semantic review still required.

### FeatureFlag
- Scalar fields (8): id:String, key:String, label:String, description:String?, enabled:Boolean, rolloutPct:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: description [free-text/content]

### CompanyClaim
- Scalar fields (12): id:String, companyId:String, userId:String?, claimantName:String, claimantPhone:String, claimantEmail:String?, claimantRole:String?, evidence:String?, status:String, adminNotes:String?, createdAt:DateTime, reviewedAt:DateTime?
- Relation fields (2): company:Company, user:User?
- Review flags: claimantName [direct identifier]; claimantPhone [direct identifier]; claimantEmail [direct identifier]; evidence [free-text/content]; adminNotes [free-text/content]

### ListingOffer
- Scalar fields (14): id:String, listingId:String, offerAmount:BigInt, message:String?, status:String, counterAmount:BigInt?, buyerName:String?, buyerPhone:String, buyerEmail:String?, buyerId:String?, sellerNote:String?, respondedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): listing:Listing, buyer:User?
- Review flags: message [free-text/content]; buyerName [direct identifier]; buyerPhone [direct identifier]; buyerEmail [direct identifier]

### ListingRejection
- Scalar fields (8): id:String, listingId:String, reason:String, reasonLabel:String?, adminNote:String, status:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): listing:Listing, messages:RejectionMessage[]
- Review flags: reason [free-text/content]

### RejectionMessage
- Scalar fields (6): id:String, rejectionId:String, senderRole:String, senderName:String?, message:String, createdAt:DateTime
- Relation fields (1): rejection:ListingRejection
- Review flags: message [free-text/content]

### Notification
- Scalar fields (9): id:String, userId:String?, type:String, title:String, body:String, link:String?, read:Boolean, data:String?, createdAt:DateTime
- Relation fields (1): user:User?
- Review flags: body [free-text/content]

### Referral
- Scalar fields (10): id:String, referrerId:String, referralCode:String, referredEmail:String?, referredMobile:String?, referredUserId:String?, status:String, reward:String?, createdAt:DateTime, completedAt:DateTime?
- Relation fields (1): referrer:User
- Review flags: referralCode [direct identifier]; referredEmail [direct identifier]; referredMobile [direct identifier]

### FoundingSeller
- Scalar fields (6): id:String, userId:String, badgeType:String, benefits:String?, active:Boolean, createdAt:DateTime
- Relation fields (1): user:User
- Review flags: No field-name flag; semantic review still required.

### ListingQuotaUsage
- Scalar fields (6): id:String, sellerId:String, listingId:String?, quotaType:String, periodStart:DateTime, createdAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### SubscriptionPlan
- Scalar fields (24): id:String, code:String, nameFa:String, nameEn:String?, description:String?, priceMonthly:BigInt, priceYearly:BigInt?, currency:String, featuredCredits:Int, monthlyOrdinaryListings:Int, analyticsAccess:Boolean, aiAssistantAccess:Boolean, priorityLeads:Boolean, companyPage:Boolean, maxListings:Int, maxImages:Int, verifiedBadge:Boolean, supportLevel:String?, sortOrder:Int, active:Boolean, popular:Boolean, featuresJson:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: description [free-text/content]

### PremiumSubscription
- Scalar fields (15): id:String, userId:String, plan:String, status:String, startedAt:DateTime, expiresAt:DateTime?, featuredCredits:Int, analyticsAccess:Boolean, aiAssistantAccess:Boolean, priorityLeads:Boolean, companyPage:Boolean, amount:BigInt?, paymentRef:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): user:User
- Review flags: paymentRef [payment-sensitive]

### MachinePassport
- Scalar fields (7): id:String, listingId:String, serialNumber:String?, inspectionDate:DateTime?, inspectionResult:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): listing:Listing, events:PassportEvent[]
- Review flags: No field-name flag; semantic review still required.

### PassportEvent
- Scalar fields (8): id:String, passportId:String, eventType:String, title:String, description:String?, date:DateTime, performedBy:String?, createdAt:DateTime
- Relation fields (1): passport:MachinePassport
- Review flags: description [free-text/content]

### Company
- Scalar fields (23): id:String, name:String, slug:String, description:String?, businessType:String?, logoUrl:String?, coverImage:String?, website:String?, phone:String?, email:String?, address:String?, city:String?, province:String?, verified:Boolean, premium:Boolean, status:String, metaTitle:String?, metaDescription:String?, viewCount:Int, createdAt:DateTime, updatedAt:DateTime, avgRating:Float?, reviewCount:Int
- Relation fields (12): users:User[], listings:Listing[], claims:CompanyClaim[], documents:CompanyDocument[], branches:CompanyBranch[], verifications:CompanyVerification[], partners:CompanyPartner[], partnerOf:CompanyPartner[], reviews:Review[], memberships:CompanyMembership[], invitations:CompanyInvitation[], auctionInvites:AuctionInvite[]
- Review flags: description [free-text/content]; phone [direct identifier]; email [direct identifier]; address [direct identifier]; metaDescription [free-text/content]

### CompanyPartner
- Scalar fields (7): id:String, companyId:String, partnerId:String, status:String, requestedAt:DateTime, acceptedAt:DateTime?, notes:String?
- Relation fields (2): company:Company, partner:Company
- Review flags: notes [free-text/content]

### CompanyDocument
- Scalar fields (8): id:String, companyId:String, type:String, url:String, status:String, verifiedBy:String?, verifiedAt:DateTime?, createdAt:DateTime
- Relation fields (1): company:Company
- Review flags: No field-name flag; semantic review still required.

### CompanyBranch
- Scalar fields (9): id:String, companyId:String, name:String, address:String?, cityId:String?, phone:String?, isHeadquarters:Boolean, active:Boolean, createdAt:DateTime
- Relation fields (2): company:Company, city:City?
- Review flags: address [direct identifier]; phone [direct identifier]

### CompanyVerification
- Scalar fields (13): id:String, companyId:String, status:String, verificationType:String, submittedAt:DateTime, reviewedAt:DateTime?, reviewedBy:String?, notes:String?, evidence:String?, expiresAt:DateTime?, revokedAt:DateTime?, revokedBy:String?, revokeReason:String?
- Relation fields (1): company:Company
- Review flags: notes [free-text/content]; evidence [free-text/content]; revokeReason [free-text/content]

### DealRoom
- Scalar fields (13): id:String, listingId:String, buyerId:String?, sellerId:String?, buyerPhone:String, sellerPhone:String?, status:String, buyerConfirmed:Boolean, sellerConfirmed:Boolean, agreedPrice:BigInt?, lastMessageAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (6): listing:Listing, buyer:User?, seller:User?, messages:DealMessage[], documents:DealDocument[], review:Review?
- Review flags: buyerPhone [direct identifier]; sellerPhone [direct identifier]

### DealMessage
- Scalar fields (7): id:String, dealRoomId:String, senderRole:String, senderName:String?, message:String, attachmentUrl:String?, createdAt:DateTime
- Relation fields (1): dealRoom:DealRoom
- Review flags: message [free-text/content]

### DealDocument
- Scalar fields (7): id:String, dealRoomId:String, type:String, url:String, uploadedBy:String?, status:String, createdAt:DateTime
- Relation fields (1): dealRoom:DealRoom
- Review flags: No field-name flag; semantic review still required.

### Inspection
- Scalar fields (16): id:String, listingId:String, dealRoomId:String?, requestedBy:String, inspectorId:String?, status:String, scheduledDate:DateTime?, completedAt:DateTime?, checklist:String?, score:Float?, reportUrl:String?, photos:String?, notes:String?, price:BigInt?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): listing:Listing
- Review flags: checklist [free-text/content]; notes [free-text/content]

### TransportRequest
- Scalar fields (22): id:String, listingId:String?, dealRoomId:String?, origin:String, destination:String, cargoType:String?, cargoWeight:Float?, cargoLength:Float?, cargoWidth:Float?, cargoHeight:Float?, vehicleType:String?, loadingDate:DateTime?, deliveryDate:DateTime?, status:String, quotedPrice:BigInt?, carrierName:String?, carrierPhone:String?, trackingCode:String?, notes:String?, requestedBy:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): listing:Listing?
- Review flags: carrierPhone [direct identifier]; trackingCode [direct identifier]; notes [free-text/content]

### HomepageLayoutSettings
- Scalar fields (9): id:String, homepageSectionPaddingTopDesktop:Float?, homepageSectionPaddingBottomDesktop:Float?, homepageSectionPaddingTopTablet:Float?, homepageSectionPaddingBottomTablet:Float?, homepageSectionPaddingTopMobile:Float?, homepageSectionPaddingBottomMobile:Float?, updatedAt:DateTime, updatedBy:String?
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### HomePageSection
- Scalar fields (10): id:String, key:String, title:String, subtitle:String?, description:String?, order:Int, active:Boolean, config:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: description [free-text/content]

### HeroConfig
- Scalar fields (48): activeTemplate:String?, cinematicConfig:String?, id:String, badge:String?, title1:String?, highlight:String?, subtitle:String?, buttonText:String?, buttonLink:String?, secondBtnText:String?, secondBtnLink:String?, slide1:String?, slide2:String?, slide3:String?, cardServicesImg:String?, cardFeaturedImg:String?, cardExclusiveImg:String?, cardServicesListingId:String?, cardFeaturedListingId:String?, cardExclusiveListingId:String?, animationType:String?, statsWidth:String?, cardHeight:String?, cardWidth:String?, titleFontSize:String?, badgeAlign:String?, titleAlign:String?, highlightAlign:String?, subtitleAlign:String?, buttonAlign:String?, statsWidthCustom:String?, statsPaddingCustom:String?, statsGapCustom:String?, cardWidthCustom:String?, cardHeightCustom:String?, cardGapCustom:String?, cardRadiusCustom:String?, titleFontSizeCustom:String?, subtitleFontSizeCustom:String?, badgeFontSizeCustom:String?, buttonPaddingYCustom:String?, buttonPaddingXCustom:String?, heroMinHeightCustom:String?, contentMaxWidthCustom:String?, contentGapCustom:String?, slideOpacityCustom:String?, slideIntervalCustom:String?, overlayColorCustom:String?
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### SiteSettings
- Scalar fields (39): id:String, about:String?, phone:String?, email:String?, address:String?, workingHours:String?, copyright:String?, newsletterEnabled:Boolean, logoUrl:String?, footerLogoUrl:String?, logoText:String?, logoHeight:Int?, footerLogoHeight:Int?, showPersianName:Boolean, logoPosition:String?, footerLogoPosition:String?, footerHeavixLogoUrl:String?, footerMekanixLogoUrl:String?, footerAriaLogoUrl:String?, sellIn7DaysPrepaymentAmount:BigInt?, sellIn7DaysCommissionRate:Float?, verifiedSectionTitle:String?, verifiedSectionSubtitle:String?, verifiedSectionLimit:Int?, verifiedSectionAnimation:String?, verifiedSectionVerifiedOnly:Boolean?, trustedBrandsTitle:String?, trustedBrandsSubtitle:String?, trustedBrandsDescription:String?, trustedBrandsLimit:Int?, trustedBrandsTickerSpeed:Int?, logoAnimationDurationMs:Int?, compareVisibleAttributeIds:String?, manualPaymentEnabled:Boolean, manualPaymentCardNumber:String?, manualPaymentCardholder:String?, zarinpalEnabled:Boolean, zarinpalMerchantIdEncrypted:String?, zarinpalConfiguredAt:DateTime?
- Relation fields (0): —
- Review flags: phone [direct identifier]; email [direct identifier]; address [direct identifier]; trustedBrandsDescription [free-text/content]; manualPaymentCardNumber [payment-sensitive]; manualPaymentCardholder [payment-sensitive]; zarinpalMerchantIdEncrypted [payment-sensitive]

### MenuItem
- Scalar fields (10): id:String, title:String, href:String?, icon:String?, order:Int, parentId:String?, openInNew:Boolean, active:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### User
- Scalar fields (19): id:String, firstName:String, lastName:String, email:String, mobile:String, passwordHash:String, userType:String, role:String, status:String, emailVerified:Boolean, mobileVerified:Boolean, companyName:String?, lastLoginAt:DateTime?, verificationDeadline:DateTime?, createdAt:DateTime, updatedAt:DateTime, companyId:String?, avgRating:Float?, reviewCount:Int
- Relation fields (37): listings:Listing[], requests:BuyRequest[], savedSearches:SavedSearch[], favorites:Favorite[], articles:Article[], follows:Follow[], offers:ListingOffer[], notifications:Notification[], referrals:Referral[], foundingStatus:FoundingSeller?, premium:PremiumSubscription?, payments:Payment[], company:Company?, dealRoomsAsBuyer:DealRoom[], dealRoomsAsSeller:DealRoom[], rfqs:RFQ[], rfqQuotes:RFQQuote[], auctionBids:AuctionBid[], auctionInvites:AuctionInvite[], companyClaims:CompanyClaim[], sessions:Session[], verificationCodes:VerificationCode[], userRoles:UserRole[], recommendations:UserRecommendation[], conversations1:Conversation[], conversations2:Conversation[], sentMessages:Message[], reviewsReceived:Review[], reviewsWritten:Review[], dealsAsBuyer:Deal[], dealsAsSeller:Deal[], assignedLeads:Lead[], scoreOverrideLeads:Lead[], commercialPersonas:UserCommercialPersona[], companyMemberships:CompanyMembership[], sentCompanyInvitations:CompanyInvitation[], acceptedCompanyInvitations:CompanyInvitation[]
- Review flags: firstName [direct identifier]; lastName [direct identifier]; email [direct identifier]; mobile [direct identifier]; passwordHash [credential/auth]

### Session
- Scalar fields (5): id:String, userId:String, token:String, expiresAt:DateTime, createdAt:DateTime
- Relation fields (1): user:User
- Review flags: token [credential/auth]

### AdminSession
- Scalar fields (5): id:String, tokenHash:String, username:String, createdAt:DateTime, expiresAt:DateTime
- Relation fields (0): —
- Review flags: tokenHash [credential/auth]

### VerificationCode
- Scalar fields (7): id:String, userId:String, code:String, type:String, expiresAt:DateTime, used:Boolean, createdAt:DateTime
- Relation fields (1): user:User
- Review flags: code [credential/auth]

### Setting
- Scalar fields (2): key:String, value:String
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### SocialReel
- Scalar fields (13): id:String, listingId:String, platform:String, videoUrl:String?, thumbnailUrl:String?, duration:Int, status:String, prompt:String?, taskId:String?, caption:String?, hashtags:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): listing:Listing
- Review flags: No field-name flag; semantic review still required.

### AuditLog
- Scalar fields (14): id:String, idempotencyKey:String?, actorId:String?, actorType:String, action:String, entityType:String, entityId:String?, beforeJson:String?, afterJson:String?, ip:String?, userAgent:String?, requestId:String?, reason:String?, createdAt:DateTime
- Relation fields (0): —
- Review flags: beforeJson [free-text/content]; afterJson [free-text/content]; ip [direct identifier]; userAgent [direct identifier]; reason [free-text/content]

### Role
- Scalar fields (6): id:String, key:String, nameFa:String, nameEn:String?, description:String?, createdAt:DateTime
- Relation fields (2): permissions:RolePermission[], users:UserRole[]
- Review flags: description [free-text/content]

### Permission
- Scalar fields (7): id:String, key:String, nameFa:String, nameEn:String?, description:String?, resource:String, createdAt:DateTime
- Relation fields (1): roles:RolePermission[]
- Review flags: description [free-text/content]

### RolePermission
- Scalar fields (3): id:String, roleId:String, permissionId:String
- Relation fields (2): role:Role, permission:Permission
- Review flags: No field-name flag; semantic review still required.

### UserRole
- Scalar fields (3): id:String, userId:String, roleId:String
- Relation fields (2): user:User, role:Role
- Review flags: No field-name flag; semantic review still required.

### Product
- Scalar fields (15): id:String, categoryId:String, brandId:String?, modelId:String?, canonicalName:String, slug:String, status:String, description:String?, source:String?, confidence:Float?, verifiedAt:DateTime?, verifiedBy:String?, sortOrder:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (7): category:Category, brand:Brand?, model:ProductModel?, listings:Listing[], machines:Machine[], parts:Part[], attachments:Attachment[]
- Review flags: description [free-text/content]

### Machine
- Scalar fields (11): id:String, productId:String?, listingId:String?, serialNumber:String?, manufactureYear:Int?, hours:Int?, condition:String?, ownershipHistory:String?, status:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): product:Product?, listing:Listing?
- Review flags: ownershipHistory [free-text/content]

### Part
- Scalar fields (8): id:String, productId:String?, partNumber:String?, oemNumber:String?, condition:String?, status:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): product:Product?
- Review flags: No field-name flag; semantic review still required.

### Attachment
- Scalar fields (8): id:String, productId:String?, attachmentType:String?, capacity:String?, condition:String?, status:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): product:Product?
- Review flags: No field-name flag; semantic review still required.

### CompatibilityEdge
- Scalar fields (12): id:String, sourceEntityType:String, sourceEntityId:String, targetEntityType:String, targetEntityId:String, relationType:String, confidence:Float?, source:String?, verified:Boolean, verifiedBy:String?, verifiedAt:DateTime?, createdAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### SearchQuery
- Scalar fields (10): id:String, query:String, normalizedQuery:String, resultCount:Int, userId:String?, ip:String?, categorySlug:String?, brandSlug:String?, hasResults:Boolean, createdAt:DateTime
- Relation fields (0): —
- Review flags: ip [direct identifier]

### AIAgent
- Scalar fields (12): id:String, key:String, nameFa:String, nameEn:String?, description:String?, taskType:String, config:String?, active:Boolean, lastRunAt:DateTime?, lastStatus:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: description [free-text/content]

### Opportunity
- Scalar fields (10): id:String, type:String, entityType:String, entityId:String?, title:String, description:String?, score:Float, metadata:String?, status:String, createdAt:DateTime
- Relation fields (0): —
- Review flags: description [free-text/content]

### SEOMetadata
- Scalar fields (17): id:String, entityType:String, entityId:String, metaTitle:String?, metaDescription:String?, keywords:String?, canonicalUrl:String?, ogImage:String?, ogTitle:String?, ogDescription:String?, structuredData:String?, robotsIndex:Boolean, robotsFollow:Boolean, sitemapPriority:Float, sitemapChangeFreq:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: metaDescription [free-text/content]; ogDescription [free-text/content]

### UserRecommendation
- Scalar fields (8): id:String, userId:String, listingId:String, reason:String, score:Float, dismissed:Boolean, clickedAt:DateTime?, createdAt:DateTime
- Relation fields (2): user:User, listing:Listing
- Review flags: reason [free-text/content]

### SiteStat
- Scalar fields (11): id:String, key:String, labelFa:String, labelEn:String?, metric:String, customValue:String?, icon:String?, sortOrder:Int, active:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### SellIn7DaysApplication
- Scalar fields (30): id:String, trackingCode:String, attributeValues:Json?, listingId:String?, mediaAssetIds:Json?, sellerName:String, sellerMobile:String, sellerEmail:String?, deviceName:String, categoryId:String?, brandId:String?, modelName:String?, year:Int?, workingHours:Int?, condition:String?, province:String?, city:String?, expectedPrice:BigInt?, description:String?, prepaymentPaid:Boolean, prepaymentAmount:BigInt?, status:String, currentStep:Int, inspectionDate:DateTime?, valuationPrice:BigInt?, salePrice:BigInt?, commissionAmount:BigInt?, soldAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): listing:Listing?, uploadGrant:SellIn7DaysUploadGrant?
- Review flags: trackingCode [direct identifier]; sellerName [direct identifier]; sellerEmail [direct identifier]; description [free-text/content]

### SellIn7DaysUploadGrant
- Scalar fields (9): id:String, tokenHash:String, expiresAt:DateTime, maxUploads:Int, uploadCount:Int, applicationId:String?, consumedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): application:SellIn7DaysApplication?
- Review flags: tokenHash [credential/auth]

### PriceObservation
- Scalar fields (22): id:String, listingId:String?, productId:String?, brandId:String?, categoryId:String?, modelId:String?, askingPrice:BigInt?, estimatedPrice:Float?, priceLower:Float?, priceUpper:Float?, currency:String, normalizedPrice:Float?, source:String, sourceType:String?, observedAt:DateTime, market:String?, quality:String, status:String, confidence:String?, comparableCount:Int?, notes:String?, createdAt:DateTime
- Relation fields (3): listing:Listing?, brand:Brand?, category:Category?
- Review flags: notes [free-text/content]

### PriceEstimate
- Scalar fields (12): id:String, listingId:String?, estimatedPrice:Float, priceLower:Float, priceUpper:Float, confidence:String, comparableCount:Int, dataFreshness:String?, mainDrivers:String?, warnings:String?, modelVersion:String, createdAt:DateTime
- Relation fields (1): listing:Listing?
- Review flags: No field-name flag; semantic review still required.

### PriceOverride
- Scalar fields (7): id:String, listingId:String, originalEstimate:Float, overridePrice:Float, reason:String, overriddenBy:String?, overriddenAt:DateTime
- Relation fields (1): listing:Listing
- Review flags: reason [free-text/content]

### ComparisonSession
- Scalar fields (10): id:String, userId:String?, name:String?, shareToken:String?, shareExpiresAt:DateTime?, status:String, aiSummary:String?, aiSummaryAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): items:ComparisonItem[]
- Review flags: shareToken [credential/auth]

### ComparisonItem
- Scalar fields (7): id:String, sessionId:String, listingId:String?, productId:String?, brandId:String?, modelId:String?, sortOrder:Int
- Relation fields (2): session:ComparisonSession, listing:Listing?
- Review flags: No field-name flag; semantic review still required.

### Conversation
- Scalar fields (9): id:String, listingId:String?, participant1Id:String, participant2Id:String, lastMessageAt:DateTime?, lastMessagePreview:String?, status:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (4): listing:Listing?, participant1:User, participant2:User, messages:Message[]
- Review flags: lastMessagePreview [free-text/content]

### Message
- Scalar fields (8): id:String, conversationId:String, senderId:String, body:String, attachmentUrl:String?, read:Boolean, readAt:DateTime?, createdAt:DateTime
- Relation fields (2): conversation:Conversation, sender:User
- Review flags: body [free-text/content]

### AnalyticsEvent
- Scalar fields (13): id:String, eventType:String, userId:String?, listingId:String?, categoryId:String?, brandId:String?, query:String?, page:String?, referrer:String?, ip:String?, userAgent:String?, metadata:String?, createdAt:DateTime
- Relation fields (0): —
- Review flags: ip [direct identifier]; userAgent [direct identifier]

### ModerationLog
- Scalar fields (8): id:String, listingId:String, action:String, reason:String?, riskScore:Float?, flaggedIssues:String?, moderatorId:String?, createdAt:DateTime
- Relation fields (1): listing:Listing
- Review flags: reason [free-text/content]

### Payment
- Scalar fields (25): id:String, userId:String, subscriptionId:String?, orderId:String?, amount:BigInt, currency:String, type:String, status:String, gateway:String?, providerReference:String?, trackingCode:String?, idempotencyKey:String?, paidAt:DateTime?, listingId:String?, planCode:String?, billingPeriod:String?, receiptUrl:String?, receiptSubmittedAt:DateTime?, reviewedAt:DateTime?, reviewedBy:String?, rejectionReason:String?, manualCardNumberSnapshot:String?, manualCardholderSnapshot:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): user:User, order:Order?, listing:Listing?
- Review flags: gateway [payment-sensitive]; trackingCode [direct identifier]; receiptUrl [payment-sensitive]; rejectionReason [free-text/content]; manualCardNumberSnapshot [payment-sensitive]; manualCardholderSnapshot [payment-sensitive]

### Review
- Scalar fields (19): id:String, authorId:String, companyId:String?, sellerId:String?, dealRoomId:String?, dealId:String?, orderId:String?, listingId:String?, rating:Int, title:String?, body:String, verifiedDeal:Boolean, sellerResponse:String?, sellerRespondedAt:DateTime?, status:String, adminNotes:String?, moderatedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (6): author:User, company:Company?, seller:User?, dealRoom:DealRoom?, deal:Deal?, listing:Listing?
- Review flags: body [free-text/content]; adminNotes [free-text/content]

### Deal
- Scalar fields (19): id:String, dealNumber:String, sourceType:String, sourceId:String, buyerId:String?, sellerId:String?, listingId:String?, agreedAmount:BigInt?, currency:String, transactionType:String, status:String, agreedAt:DateTime?, confirmedAt:DateTime?, completedAt:DateTime?, cancelledAt:DateTime?, cancelReason:String?, notes:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (6): buyer:User?, seller:User?, listing:Listing?, order:Order?, disputes:Dispute[], review:Review?
- Review flags: cancelReason [free-text/content]; notes [free-text/content]

### Order
- Scalar fields (20): id:String, orderNumber:String, dealId:String, titleSnapshot:String, priceSnapshot:BigInt, currencySnapshot:String, sellerSnapshot:String?, buyerSnapshot:String?, quantity:Int, status:String, commissionRate:Float?, commissionAmount:BigInt?, sellerAmount:BigInt?, confirmedAt:DateTime?, fulfilledAt:DateTime?, completedAt:DateTime?, cancelledAt:DateTime?, notes:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): deal:Deal, payments:Payment[], disputes:Dispute[]
- Review flags: notes [free-text/content]

### Dispute
- Scalar fields (14): id:String, dealId:String?, orderId:String?, status:String, reason:String, description:String?, evidence:String?, openedBy:String, openedAt:DateTime, resolution:String?, resolvedBy:String?, resolvedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): deal:Deal?, order:Order?, evidenceRows:DisputeEvidence[]
- Review flags: reason [free-text/content]; description [free-text/content]; evidence [free-text/content]

### DisputeEvidence
- Scalar fields (7): id:String, disputeId:String, type:String, url:String, description:String?, uploadedBy:String, createdAt:DateTime
- Relation fields (1): dispute:Dispute
- Review flags: description [free-text/content]

### AdminNavigationGroup
- Scalar fields (9): id:String, key:String, titleFa:String, titleEn:String?, icon:String?, sortOrder:Int, active:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): items:AdminNavigationItem[]
- Review flags: No field-name flag; semantic review still required.

### AdminNavigationItem
- Scalar fields (14): id:String, groupId:String?, key:String, titleFa:String, titleEn:String?, href:String, icon:String?, sortOrder:Int, permissionKey:String?, featureFlag:String?, active:Boolean, openInNewTab:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): group:AdminNavigationGroup?
- Review flags: No field-name flag; semantic review still required.

### AdminPreference
- Scalar fields (13): id:String, userId:String, theme:String, density:String, locale:String, timezone:String, sidebarCollapsed:Boolean, pinnedItems:Json?, hiddenItems:Json?, dashboardLayout:Json?, defaultPageSize:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### AdminSavedView
- Scalar fields (10): id:String, userId:String?, resourceKey:String, name:String, scope:String, config:Json, isDefault:Boolean, active:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### AdminPage
- Scalar fields (19): id:String, key:String, title:String, slug:String?, pageType:String, status:String, publishedVersionId:String?, scheduledPublishAt:DateTime?, scheduledUnpublishAt:DateTime?, seoTitle:String?, seoDescription:String?, seoCanonical:String?, seoOgImage:String?, seoRobotsIndex:Boolean, seoRobotsFollow:Boolean, createdBy:String?, updatedBy:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): versions:AdminPageVersion[]
- Review flags: seoDescription [free-text/content]

### AdminPageVersion
- Scalar fields (10): id:String, pageId:String, version:Int, status:String, layout:Json, changeLog:String?, createdBy:String?, createdAt:DateTime, publishedAt:DateTime?, publishedBy:String?
- Relation fields (1): page:AdminPage
- Review flags: No field-name flag; semantic review still required.

### AdminPageTemplate
- Scalar fields (10): id:String, key:String, name:String, description:String?, pageType:String, layout:Json, isSystem:Boolean, sortOrder:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: description [free-text/content]

### UserCommercialPersona
- Scalar fields (7): id:String, userId:String, personaKey:String, isPrimary:Boolean, status:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): user:User
- Review flags: No field-name flag; semantic review still required.

### CompanyMembership
- Scalar fields (8): id:String, companyId:String, userId:String, roleKey:String, status:String, isPrimary:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): company:Company, user:User
- Review flags: No field-name flag; semantic review still required.

### CompanyInvitation
- Scalar fields (14): id:String, companyId:String, emailNormalized:String, roleKey:String, tokenHash:String, activeKey:String?, status:String, expiresAt:DateTime, acceptedAt:DateTime?, revokedAt:DateTime?, invitedById:String?, acceptedById:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): company:Company, invitedBy:User?, acceptedBy:User?
- Review flags: emailNormalized [direct identifier]; tokenHash [credential/auth]


### SmsAbuseCounter
- Scalar fields (5): key:String, count:Int, resetAt:DateTime, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: key [restricted security pseudonym; HMAC-derived, not a raw phone/IP/account identifier]. Operational counter state is excluded from logical recovery exports.


## Store model and field inventory

## Store (34 models)

### AdminUser
- Scalar fields (9): id:String, username:String, passwordHash:String, name:String, role:String, active:Boolean, lastLoginAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): payments:Payment[], currencyRates:CurrencyRate[], reviewedReviews:Review[]
- Review flags: passwordHash [credential/auth]; name [direct identifier]

### Customer
- Scalar fields (13): id:String, phone:String, name:String, family:String, nationalCode:String?, address:String?, status:String, totalOrders:Int, totalSpentIrr:Float, walletBalanceIrr:Float, notes:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (6): orders:Order[], payments:Payment[], reviews:Review[], wishlists:Wishlist[], walletTxns:WalletTransaction[], notifications:Notification[]
- Review flags: phone [direct identifier]; name [direct identifier]; nationalCode [direct identifier]; address [direct identifier]; notes [free-text/content]

### Mechanic
- Scalar fields (15): id:String, phone:String, name:String, family:String, shopName:String?, specialty:String?, city:String?, address:String?, rating:Float, verified:Boolean, status:String, totalOrders:Int, notes:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): orders:Order[]
- Review flags: phone [direct identifier]; name [direct identifier]; address [direct identifier]; notes [free-text/content]

### CarModel
- Scalar fields (7): id:String, brand:String, model:String, yearFrom:Int, yearTo:Int, type:String, createdAt:DateTime
- Relation fields (1): parts:Part[]
- Review flags: No field-name flag; semantic review still required.

### Category
- Scalar fields (8): id:String, name:String, nameFa:String?, slug:String, icon:String?, description:String?, parentId:String?, createdAt:DateTime
- Relation fields (3): parent:Category?, children:Category[], parts:Part[]
- Review flags: description [free-text/content]

### Brand
- Scalar fields (8): id:String, name:String, nameFa:String?, slug:String, logoUrl:String?, country:String?, active:Boolean, createdAt:DateTime
- Relation fields (1): parts:Part[]
- Review flags: No field-name flag; semantic review still required.

### Part
- Scalar fields (21): id:String, name:String, nameFa:String?, sku:String, categoryId:String, brandId:String?, description:String?, priceUsd:Float, oldPriceUsd:Float?, contactForPrice:Boolean, stock:Int, lowStockThreshold:Int, images:String, compatibleCars:String, sourceUrl:String?, active:Boolean, featured:Boolean, views:Int, soldCount:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (9): category:Category, brand:Brand?, carModels:CarModel[], orderItems:OrderItem[], reviews:Review[], wishlists:Wishlist[], stockMovements:StockMovement[], inventoryBalances:InventoryBalance[], purchaseOrderItems:PurchaseOrderItem[]
- Review flags: description [free-text/content]

### Order
- Scalar fields (19): id:String, orderNumber:String, customerId:String, userId:String?, mechanicId:String?, status:String, subtotalUsd:Float, shippingUsd:Float, discountIrr:Float, totalUsd:Float, totalIrr:Float, currencyRateAtOrder:Float, marginPercentAtOrder:Float, couponCode:String?, shippingAddress:String?, notes:String?, paymentStatus:String, createdAt:DateTime, updatedAt:DateTime
- Relation fields (6): customer:Customer, mechanic:Mechanic?, items:OrderItem[], payments:Payment[], shipment:Shipment?, returns:Return[]
- Review flags: shippingAddress [direct identifier]; notes [free-text/content]

### OrderItem
- Scalar fields (9): id:String, orderId:String, partId:String, partNameSnapshot:String, quantity:Int, unitPriceUsd:Float, unitPriceIrr:Float, lineTotalUsd:Float, lineTotalIrr:Float
- Relation fields (3): order:Order, part:Part, returnItems:ReturnItem[]
- Review flags: No field-name flag; semantic review still required.

### Payment
- Scalar fields (20): id:String, orderId:String, customerId:String, amountIrr:Float, amountUsd:Float, method:String, status:String, receiptImageUrl:String?, referenceCode:String?, payerName:String?, payerCard:String?, note:String?, gateway:String?, authority:String?, refId:String?, gatewayUrl:String?, reviewedById:String?, reviewedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): order:Order, customer:Customer, reviewedBy:AdminUser?
- Review flags: receiptImageUrl [payment-sensitive]; referenceCode [payment-sensitive]; payerName [direct identifier]; payerCard [payment-sensitive]; note [free-text/content]; gateway [payment-sensitive]; authority [payment-sensitive]; refId [payment-sensitive]; gatewayUrl [payment-sensitive]

### Shipment
- Scalar fields (12): id:String, orderId:String, carrier:String, trackingCode:String?, status:String, shippedAt:DateTime?, deliveredAt:DateTime?, note:String?, pickupDate:DateTime?, proofUrl:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): order:Order, tracking:ShipmentTracking[]
- Review flags: trackingCode [direct identifier]; note [free-text/content]

### CurrencyRate
- Scalar fields (8): id:String, date:String, rate:Float, marginPercent:Float, source:String, note:String?, setById:String?, createdAt:DateTime
- Relation fields (1): setBy:AdminUser?
- Review flags: note [free-text/content]

### CurrencySetting
- Scalar fields (9): id:String, defaultRate:Float, marginPercent:Float, autoUpdateEnabled:Boolean, autoSource:String, lastAutoRate:Float?, lastAutoStatus:String?, lastAutoFetchAt:DateTime?, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### Setting
- Scalar fields (3): id:String, value:String, updatedAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### Review
- Scalar fields (9): id:String, partId:String, customerId:String, rating:Int, title:String?, comment:String?, approved:Boolean, reviewedById:String?, createdAt:DateTime
- Relation fields (3): part:Part, customer:Customer, reviewedBy:AdminUser?
- Review flags: comment [free-text/content]

### Wishlist
- Scalar fields (4): id:String, customerId:String, partId:String, createdAt:DateTime
- Relation fields (2): customer:Customer, part:Part
- Review flags: No field-name flag; semantic review still required.

### Coupon
- Scalar fields (10): id:String, code:String, type:String, value:Float, expiresAt:DateTime?, usageLimit:Int, usedCount:Int, active:Boolean, minOrderIrr:Float, createdAt:DateTime
- Relation fields (0): —
- Review flags: No field-name flag; semantic review still required.

### WalletTransaction
- Scalar fields (6): id:String, customerId:String, amount:Float, type:String, description:String?, createdAt:DateTime
- Relation fields (1): customer:Customer
- Review flags: description [free-text/content]

### Notification
- Scalar fields (7): id:String, customerId:String, type:String, title:String, message:String, read:Boolean, createdAt:DateTime
- Relation fields (1): customer:Customer
- Review flags: message [free-text/content]

### Supplier
- Scalar fields (9): id:String, name:String, nameFa:String?, phone:String?, email:String?, address:String?, active:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): procurements:ProcurementRequest[], purchaseOrders:PurchaseOrder[]
- Review flags: phone [direct identifier]; email [direct identifier]; address [direct identifier]

### StockMovement
- Scalar fields (10): id:String, partId:String, type:String, quantity:Int, balanceAfter:Int, reason:String?, reference:String?, createdBy:String?, warehouseId:String?, createdAt:DateTime
- Relation fields (2): part:Part, warehouse:Warehouse?
- Review flags: reason [free-text/content]

### Warehouse
- Scalar fields (7): id:String, name:String, code:String, address:String?, active:Boolean, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): inventoryBalances:InventoryBalance[], stockMovements:StockMovement[]
- Review flags: address [direct identifier]

### InventoryBalance
- Scalar fields (8): id:String, partId:String, warehouseId:String, quantity:Int, reserved:Int, lowStockThreshold:Int, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): part:Part, warehouse:Warehouse
- Review flags: No field-name flag; semantic review still required.

### Return
- Scalar fields (9): id:String, orderId:String, reason:String, status:String, inspection:String?, resolution:String?, createdBy:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): order:Order, items:ReturnItem[]
- Review flags: reason [free-text/content]

### ReturnItem
- Scalar fields (8): id:String, returnId:String, orderItemId:String, quantity:Int, reason:String?, condition:String?, restockable:Boolean, createdAt:DateTime
- Relation fields (2): return:Return, orderItem:OrderItem
- Review flags: reason [free-text/content]

### ProcurementRequest
- Scalar fields (11): id:String, title:String, description:String?, quantity:Int, budgetMin:Float?, budgetMax:Float?, deadline:DateTime?, status:String, supplierId:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (2): supplier:Supplier?, purchaseOrders:PurchaseOrder[]
- Review flags: description [free-text/content]

### PurchaseOrder
- Scalar fields (13): id:String, procurementId:String, supplierId:String?, status:String, totalAmount:Float?, currency:String, notes:String?, submittedBy:String?, approvedBy:String?, approvedAt:DateTime?, receivedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (3): procurement:ProcurementRequest, supplier:Supplier?, items:PurchaseOrderItem[]
- Review flags: notes [free-text/content]

### PurchaseOrderItem
- Scalar fields (7): id:String, purchaseOrderId:String, partId:String, quantity:Int, unitPrice:Float, received:Int, createdAt:DateTime
- Relation fields (2): purchaseOrder:PurchaseOrder, part:Part
- Review flags: No field-name flag; semantic review still required.

### ShipmentTracking
- Scalar fields (6): id:String, shipmentId:String, status:String, location:String?, description:String?, timestamp:DateTime
- Relation fields (1): shipment:Shipment
- Review flags: location [direct identifier]; description [free-text/content]

### RentalListing
- Scalar fields (12): id:String, partId:String?, listingId:String?, dailyRate:Float, weeklyRate:Float?, monthlyRate:Float?, deposit:Float?, available:Boolean, minDuration:Int, maxDuration:Int?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): bookings:RentalBooking[]
- Review flags: No field-name flag; semantic review still required.

### RentalBooking
- Scalar fields (12): id:String, rentalListingId:String, customerId:String, startDate:DateTime, endDate:DateTime, status:String, dailyRate:Float, totalAmount:Float, depositPaid:Boolean, notes:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): rentalListing:RentalListing
- Review flags: notes [free-text/content]

### ServiceProvider
- Scalar fields (12): id:String, name:String, nameFa:String?, type:String, phone:String?, email:String?, address:String?, active:Boolean, verified:Boolean, rating:Float, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): serviceRequests:ServiceRequest[]
- Review flags: name [direct identifier]; phone [direct identifier]; email [direct identifier]; address [direct identifier]

### ServiceRequest
- Scalar fields (12): id:String, providerId:String?, customerId:String, type:String, status:String, description:String?, scheduledDate:DateTime?, completedAt:DateTime?, price:Float?, notes:String?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (1): provider:ServiceProvider?
- Review flags: description [free-text/content]; notes [free-text/content]

### AuditOutbox
- Scalar fields (8): id:String, payloadJson:String, status:String, attempts:Int, lastError:String?, lockedAt:DateTime?, createdAt:DateTime, updatedAt:DateTime
- Relation fields (0): —
- Review flags: payloadJson [free-text/content]; lastError [free-text/content]


## Relational restore topology (schema-only)

A second schema pass extracted explicit foreign-key relations and primary keys from both Prisma datamodels:

| Schema | Models | Explicit FK relations | Cross-model dependency cycles |
|---|---:|---:|---:|
| App | 132 | 156 | 0 |
| Store | 34 | 34 | 0 |

- Every Store model and every App model except `Setting` has a single field-level `id` primary key. App `Setting` uses `key` as its primary key and remains a proposed whole-model exclusion because its arbitrary values are not classified.
- Self-referential foreign keys require a two-pass restore for their parent pointers: App `Brand.parentBrandId`, App `Category.parentId`, and Store `Category.parentId`.
- Excluding those self-references, the explicit FK dependency graph has no cycles between distinct models. A deterministic topological import order is therefore plausible: import referenced models before dependent models, initially null the three self-reference fields, then restore those parent pointers in a second pass.
- This is a schema-derived feasibility finding only. It does not prove that the current live database matches these schemas, that implicit application invariants are captured, or that a full importer works. The strategy must be tested against disposable PostgreSQL 17 fixtures, including orphan detection and constraint verification after the second pass.

## Next required review

1. Confirm which models are essential for application recovery and which are ephemeral, derived, operational, or externally stored.
2. Review every flagged field and classify it as include-restricted, redact, or exclude, with a reason.
3. Build a static, schema-drift-tested field allowlist from the approved decisions; never accept model/field names from callers.
4. Prove the allowlisted read facade against disposable PostgreSQL 17 fixtures using the pinned Prisma 6.19.3 toolchain. The existing Brand/CarModel proof is only a starting fixture.
5. Define consistent snapshot semantics, referential import order, null/enum/Decimal/Bytes/Json serialization, media handling, size/time limits, and full restore verification.
6. Only after independent review may a dedicated App-only Age PQ/B2 workflow be implemented and the hard gate reconsidered.

**No data export, database write, migration, seed, B2 upload, secret change, Worker deployment, or Production operation occurred while producing this inventory.**


## Backup workstream execution ledger — 2026-12-20

### Completed and verified
- PR #752: App (132 models) and Store (34 models) schema inventory, field classification, and contract coverage.
- PR #753: typed App Preview export manifest: 123 included models, 9 whole-model exclusions, 5 sensitive-field exclusions, deterministic import order, self-reference and `@updatedAt` metadata.
- CI #50639474823: full manifest synthetic export/restore proof passed against disposable PostgreSQL 17 (8 synthetic rows across 6 populated models); no live Preview rows or B2 objects were involved.
- Paired Preview B2 run #50629818034: completed successfully for its paired App/Store scope with ciphertext read-back and in-run disposable restore. This is not the required dedicated App-only/offline-attested backup. Its historical workflow commit used an unpinned apt Age package and exposed the Age identity to Actions; do not treat it as satisfying the new security design.
- PR #754: documentation reconciled with the actual paired run and merged to Integration (merge time 2026-12-20 15:23 UTC).
- PR #744 CI runs #50634364614 and #50634368062: both had one contract-test failure caused by stale expected job-label text; all other listed jobs, including Docker build, passed. PR #756 carries the corrected expectation and records this finding.
- App-only export endpoint work is in PR #755. First CI #50643275871 failed in verify and Docker build because the route imported a nonexistent `Prisma` export from `@/lib/db`. The import was removed, and the OIDC verification was moved before the database identity query to prevent unauthenticated DB probes. New CI #50648340387 is running against the corrected head.

### Exact security boundaries
- `.github/workflows/b2-archive.yml` remains fail-closed; do not relax its guard for full-access Prisma credentials.
- `prisma-preview-backup-to-b2.yml` is the legacy paired App/Store workflow, not the new App-only design.
- Migration Gate v2 verifies backup evidence but is not a backup producer. It must not be dispatched until the dedicated App-only backup, offline restore attestation, fresh B2 read-back, protected credentials, and independent approval all exist.
- No migration, seed, Production/Store DB operation, secret mutation, Worker deployment, or public endpoint enablement was performed by this workstream.

### Remaining gates
1. Green CI for PR #755 and PR #756, with exact head SHAs recorded.
2. Independent security review of JWT/JWKS handling, Worker runtime compatibility, DB identity pin permissions, and bounded export behavior.
3. Implement and review the dedicated App-only GitHub Actions workflow, Age v1.4.0 PQ encryption, write-only B2 upload, independent read-only B2 verification, and signed offline restore evidence.
4. Provision and verify protected environment variables/secrets without exposing their values; ensure backup job never receives DB URL or private key.
5. Perform a separately authorized Preview-only backup and independent offline restore. Only after all evidence is green may a separately approved one-migration gate be considered.


## Addendum — App-only producer implementation status (2026-12-20)

PR #755 now carries the first implementation of the dedicated App-only producer path:
- OIDC signature/JWKS and exact repository/ref/workflow/environment claim verification.
- Bounded NDJSON export over the typed 123-model App manifest, RepeatableRead/keyset pagination, a findMany-only Prisma facade, and PostgreSQL `SET TRANSACTION READ ONLY`.
- A disabled-by-default internal route; both `HEAVIX_BACKUP_EXECUTION_ENABLED` and `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` must be explicitly enabled, and live database OID/system-identifier pins must match.
- A dedicated `.github/workflows/app-preview-backup.yml`: Age v1.4.0 checksum-pinned PQ encryption; separate B2 write-only upload and read-only read-back jobs; exact manifest and ciphertext SHA-256 verification. It requires protected environment variables/secrets and only runs on the exact Integration ref.

**Not enabled or executed:** no Worker flags/bindings were changed, no protected environment secret/variable was created or read, no workflow dispatch occurred, no live App Preview export or B2 upload occurred, and no deployment/migration/seed occurred.

**Outstanding fail-closed checks before enablement:**
1. CI for current PR #755 head `a89a5ff575219ee4c9c9237a5cf0a6966b2d12ae` (run #50648811057) and PR #756 current head (run #50648678202) must finish green.
2. Independently validate whether the App Preview runtime DB role may execute `pg_control_system()`; if not, do not grant broad privileges casually—design a least-privilege identity attestation path and prove it.
3. Add a durable single-use/replay guard for OIDC run identities, or formally review and bound the residual replay/load risk before enabling the endpoint.
4. Provision the documented App-only protected vars/secrets and Cloudflare Worker bindings through approved account controls; values remain private and must not enter chat/logs.
5. Perform an independent offline restore using the private Age identity offline, verify row/FK/index/sequence/ledger invariants, sign the exact manifest-bound minisign attestation offline, and upload the attestation pair using a separate prefix-scoped credential.
6. Obtain independent security review and explicit owner approval before any Preview backup dispatch; migration gate dispatch remains a separate approval.


## Correction from paired backup run #50629818034 logs — 2026-12-20

The successful paired App/Store run did **not** use the new Post-Quantum Age format. Its immutable workflow commit installed Ubuntu package `age 1.2.1-1build1` (`sudo apt-get install age awscli`), and the logs show that the workflow passed `AGE_IDENTITY` into Actions, derived its recipient with `age-keygen -y`, encrypted, downloaded, and decrypted both dumps. Age 1.2.1 predates native PQ support (introduced in Age 1.3.0), so the identity used by that run was a legacy/non-PQ Age identity. The locally generated PQ identity is not evidence that the GitHub environment secret was updated; the run proves the opposite for the identity it consumed.

Therefore run #50629818034 is a successful paired backup/read-back/restore proof for its legacy encryption mode only. It must not be represented as PQ-encrypted, App-only, or as proof of offline key custody. This finding supersedes any earlier note that only said the Age package was unpinned without recording its observed version.


## Exact protected configuration contract — not yet provisioned

The new workflow requires these exact names. This is a setup checklist, not evidence that any value exists or was changed.

**Cloudflare Preview Worker bindings**
- Flags: `HEAVIX_BACKUP_EXECUTION_ENABLED`, `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` (both must remain unset/false until review).
- Audience: `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE` = `heavix-app-preview-export`.
- Identity pins: `HEAVIX_APP_PREVIEW_DATABASE_OID` (secret) and `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER` (protected variable/secret).

**GitHub environment `app-preview-backup`**
- Variables: `HEAVIX_APP_PREVIEW_EXPORT_URL`, `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`, `HEAVIX_APP_PREVIEW_AGE_RECIPIENT`, `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`.
- Secrets: `HEAVIX_APP_PREVIEW_DATABASE_OID`, `HEAVIX_APP_PREVIEW_B2_WRITE_KEY_ID`, `HEAVIX_APP_PREVIEW_B2_WRITE_KEY`.
- B2 write key must be restricted to object creation in `heavix-db-backups/heavix-migration-backups/app-preview/*`; no list/read/delete permissions.

**GitHub environment `app-preview-backup-readback`**
- Secrets: `HEAVIX_APP_PREVIEW_B2_READ_KEY_ID`, `HEAVIX_APP_PREVIEW_B2_READ_KEY`.
- B2 read key must be restricted to list/read only for the same App Preview prefix; no write/delete permissions.

**Existing Migration Gate environments**
- `preview-backup`: existing read-only B2 access and `HEAVIX_BACKUP_ATTESTATION_PUBLIC_KEY` verification material; the public key only.
- `heavix-preview-deploy`: the App Preview migration URL and identity pins only. No Store or Production URL.

**Offline custody only**
- Age private identity and minisign private signing key remain offline; neither appears in GitHub secrets, Actions jobs, artifacts, logs, Worker bindings, or chat.
- After offline restore, upload `restore-attestation.json` and `.minisig` using a separate offline-held prefix-scoped B2 write credential. Do not reuse the workflow's upload key for attestation custody.

Do not enable the two Worker flags until the database role's `pg_control_system()` access and the OIDC replay guard are resolved, CI is green, protected variables/secrets are independently checked, and the offline restore path has passed.


## Current security addendum — PR #755, 2026-12-20

This addendum supersedes any older forward-looking blocker text in this document where the same issue has since been implemented in PR #755. Historical run evidence above remains unchanged.

- Current PR #755 head at this addendum: `15e0aba65dbf6aed37213848911efe4cd1f87fae`; canonical Integration comparison: 60 commits ahead, 0 behind. The PR remains open; no merge is claimed.
- The export route and Migration Gate runner no longer call `pg_control_system()`. They check the live database name/OID using ordinary catalog access and compare a protected out-of-band system-identifier pin. This pin still requires owner verification against authoritative App Preview provider metadata; it is not a live SQL read.
- OIDC replay prevention is implemented with an atomic insert against the existing unique `AuditLog.idempotencyKey` constraint, scoped to one workflow run attempt. A second token/jti for the same attempt cannot claim a second export; no raw JWT or jti is stored.
- Export streaming has a 45-second deadline, request cancellation propagation, PostgreSQL statement/idle transaction timeouts, and tests.
- The App-only backup workflow pins Age v1.4.0 and uses a public PQ recipient; private Age and minisign identities remain outside Actions. GitHub Sigstore provenance is generated for both ciphertext and manifest, stored as `backup-provenance.sigstore.json`, and included in B2 read-back checks.
- Offline restore now requires a fresh Sigstore trusted-root snapshot and verifies provenance for both ciphertext and manifest before decrypting. It then restores only the migration history declared by the exact stage manifest into disposable PostgreSQL 17, checks row/model digests, constraints, indexes, sequences and migration ledger, and signs the restore attestation offline with minisign. Migration Gate v2 verifies the provenance bundle and offline minisign attestation.
- B2 object keys are unique per run, but B2 Object Lock, retention lock and bucket versioning have not been independently proven. Do not describe the objects as storage-immutable or WORM; bucket-level retention remains an open security gate.

Exact-head CI run `50674738885` is the current validation run for head `15e0aba65dbf6aed37213848911efe4cd1f87fae`; its final result must be checked before claiming CI PASS. `Preview read-only paired migration diagnostics` and `Legacy archive inventory` remain SKIPPED, not PASS.

No backup workflow dispatch, live Preview export, B2 upload, secret/variable mutation, Worker enablement/deployment, database migration/seed, Store DB, or Production operation has been performed. Real B2 read-back and independent offline restore using the exact same real ciphertext, plus owner verification of protected identity/configuration, remain required before this workstream can be marked complete.
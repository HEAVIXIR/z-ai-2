SELECT concat_ws(
  '|',
  (to_regclass('public.' || quote_ident('HeroConfig')) IS NOT NULL)::text,
  ((EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='HeroConfig' AND column_name='activeTemplate')
    AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='HeroConfig' AND column_name='cinematicConfig')))::text,
  (to_regclass('public.' || quote_ident('ProductModelAttribute')) IS NOT NULL)::text,
  (to_regclass('public.' || quote_ident('ProductModel')) IS NOT NULL)::text,
  (to_regclass('public.' || quote_ident('Category')) IS NOT NULL)::text,
  (to_regclass('public.' || quote_ident('AttributeDefinition')) IS NOT NULL)::text,
  (to_regclass('public.' || quote_ident('Company')) IS NOT NULL)::text,
  (EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='Company' AND column_name='businessType'))::text,
  (to_regclass('public.' || quote_ident('User')) IS NOT NULL)::text,
  (to_regclass('public.' || quote_ident('UserCommercialPersona')) IS NOT NULL)::text,
  (to_regclass('public.' || quote_ident('CompanyMembership')) IS NOT NULL)::text,
  (to_regclass('public.' || quote_ident('CompanyInvitation')) IS NOT NULL)::text,
  (to_regclass('public.' || quote_ident('ServiceType')) IS NOT NULL)::text,
  (to_regclass('public.' || quote_ident('RFQ')) IS NOT NULL)::text,
  (EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='Listing' AND column_name='serviceTypeId'))::text,
  (EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='RFQ' AND column_name='listingId'))::text
);

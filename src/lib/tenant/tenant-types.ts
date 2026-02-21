// src/lib/tenant/tenant-types.ts

export const TENANT_TEMPLATES = ["BARBER", "NAILS"] as const;
export type TenantTemplate = (typeof TENANT_TEMPLATES)[number];

export type TenantBranding = {
  displayName: string;

  // Colors as CSS-ready strings (e.g., "#111827" or "rgb(…)" if needed).
  primaryColor: string;
  secondaryColor?: string | null;

  // Optional media paths (Supabase Storage object paths).
  logoPath?: string | null;
  bannerPath?: string | null;

  // Contact
  contactAddress?: string | null;
  contactPhone?: string | null;
  contactWhatsapp?: string | null;
};

export type TenantPublicInfo = {
  tenantId: string; // uuid as string
  slug: string;
  template: TenantTemplate;
  timezone: string; // IANA tz, default America/Guatemala
  branding: TenantBranding;
};

export type TenantContext =
  | {
      kind: "resolved";
      /**
       * Derived from Host. Not guaranteed to exist in DB yet (that comes in module B).
       */
      slug: string;
      rootDomain: string;
      /**
       * Optional DB-backed info. In Plan A, this will typically be undefined.
       */
      tenant?: TenantPublicInfo;
    }
  | {
      kind: "unresolved";
      /**
       * Host didn't match wildcard pattern (e.g., localhost) or could not derive slug.
       * We still keep rootDomain for consistent behavior.
       */
      slug: null;
      rootDomain: string;
      tenant?: undefined;
    };

export function isTenantTemplate(value: string): value is TenantTemplate {
  return (TENANT_TEMPLATES as readonly string[]).includes(value);
}

/**
 * Minimal branding defaults used only for rendering shells when DB-backed tenant data
 * is not yet available (e.g., Plan A).
 */
export const FALLBACK_BRANDING: TenantBranding = {
  displayName: "Turnio",
  primaryColor: "#111827",
  secondaryColor: null,
  logoPath: null,
  bannerPath: null,
  contactAddress: null,
  contactPhone: null,
  contactWhatsapp: null,
};

// src/middleware.ts

import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

import { publicEnv, requireSupabasePublicEnv } from "@/lib/env";
import { resolveTenantSlugFromHost } from "@/lib/tenant/resolve-tenant-slug";

/**
 * Copy cookies set on one NextResponse into another (useful when redirecting after auth refresh).
 */
function mergeResponseCookies(from: NextResponse, to: NextResponse) {
  for (const c of from.cookies.getAll()) {
    to.cookies.set(c);
  }
}

function withTenantHeaders(req: NextRequest, slug: string | null): Headers {
  const headers = new Headers(req.headers);
  headers.set("x-root-domain", publicEnv.ROOT_DOMAIN);
  if (slug) headers.set("x-tenant-slug", slug);
  return headers;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Resolve tenant slug from host (wildcard: {slug}.{ROOT_DOMAIN})
  const host = req.headers.get("host") ?? req.headers.get("x-forwarded-host");
  const slugResult = resolveTenantSlugFromHost(host, publicEnv.ROOT_DOMAIN);
  const tenantSlug = slugResult.slug;

  // Base response (we attach tenant headers for downstream code)
  const requestHeaders = withTenantHeaders(req, tenantSlug);
  const res = NextResponse.next({ request: { headers: requestHeaders } });

  // Admin requires a tenant slug. Without it, we return 404 to avoid ambiguous behavior.
  if (pathname.startsWith("/admin") && !tenantSlug) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // If Supabase public env isn't configured yet, don't break the whole app.
  // We'll rely on runtime checks later when auth is actually used.
  const supabaseEnv = (() => {
    try {
      return requireSupabasePublicEnv();
    } catch {
      return null;
    }
  })();

  // We only need Supabase auth refresh/guards for /admin routes in Plan A.
  const isAdminRoute = pathname.startsWith("/admin");
  if (!isAdminRoute || !supabaseEnv) {
    return res;
  }

  const supabase = createServerClient(supabaseEnv.url, supabaseEnv.anonKey, {
    cookies: {
      get(name: string) {
        return req.cookies.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        res.cookies.set({ name, value, ...options });
      },
      remove(name: string, options: CookieOptions) {
        res.cookies.set({ name, value: "", ...options, maxAge: 0 });
      },
    },
  });

  // Refresh session (also validates token) — this may set cookies on `res`.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoginPage = pathname === "/admin/login";

  // Guard: any /admin route except /admin/login requires a valid session
  if (!user && !isLoginPage) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    // Optional: return path for later redirect
    url.searchParams.set("next", pathname);

    const redirectRes = NextResponse.redirect(url);
    // Preserve any auth cookie changes from refresh attempt
    mergeResponseCookies(res, redirectRes);
    return redirectRes;
  }

  // If already authenticated and tries to hit login, send them to /admin
  if (user && isLoginPage) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin";

    const redirectRes = NextResponse.redirect(url);
    mergeResponseCookies(res, redirectRes);
    return redirectRes;
  }

  return res;
}

/**
 * We run middleware on all non-static routes to keep routing consistent,
 * but we only do Supabase auth work for /admin/* (see early return above).
 */
export const config = {
  matcher: [
    // Exclude Next.js internals and common static assets
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map)$).*)",
  ],
};
    
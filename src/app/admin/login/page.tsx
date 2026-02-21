// src/app/admin/login/page.tsx

import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Iniciar sesión | Admin",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

const DEFAULT_NEXT = "/admin";

/**
 * Prevent open redirects.
 * Only allow internal admin paths.
 */
function safeNextPath(input: unknown): string {
  if (typeof input !== "string") return DEFAULT_NEXT;
  if (!input.startsWith("/admin")) return DEFAULT_NEXT;
  // Disallow protocol-relative or weird encodings
  if (input.startsWith("//")) return DEFAULT_NEXT;
  return input;
}

function safeErrorMessage(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const msg = input.trim();
  if (!msg) return null;
  // Keep it short to avoid ugly URLs
  return msg.slice(0, 120);
}

async function signInAction(formData: FormData) {
  "use server";

  const emailRaw = formData.get("email");
  const passwordRaw = formData.get("password");
  const nextRaw = formData.get("next");

  const email = typeof emailRaw === "string" ? emailRaw.trim() : "";
  const password = typeof passwordRaw === "string" ? passwordRaw : "";
  const next = safeNextPath(nextRaw);

  if (!email || !password) {
    const url = new URL("http://local/admin/login");
    url.searchParams.set("next", next);
    url.searchParams.set("error", "Email y contraseña son requeridos.");
    redirect(url.pathname + "?" + url.searchParams.toString());
  }

  const supabase = await getSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const url = new URL("http://local/admin/login");
    url.searchParams.set("next", next);

    // Avoid leaking internals; show a stable message.
    const msg =
      error.message.toLowerCase().includes("invalid") ||
      error.message.toLowerCase().includes("credentials")
        ? "Credenciales inválidas."
        : "No se pudo iniciar sesión.";

    url.searchParams.set("error", msg);
    redirect(url.pathname + "?" + url.searchParams.toString());
  }

  redirect(next);
}

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  // If already authenticated, go to admin home (middleware also enforces this).
  const user = await getCurrentUser();
  if (user) redirect(DEFAULT_NEXT);

  const next = safeNextPath(searchParams.next);
  const errorMsg = safeErrorMessage(searchParams.error);

  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-md items-center">
      <div className="w-full rounded-2xl border bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">Admin</h1>
          <p className="mt-1 text-sm text-neutral-600">
            Inicia sesión para gestionar tu agenda.
          </p>
        </div>

        {errorMsg ? (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {errorMsg}
          </div>
        ) : null}

        <form action={signInAction} className="space-y-4">
          <input type="hidden" name="next" value={next} />

          <div className="space-y-1">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none ring-neutral-200 focus:ring"
              placeholder="tu@email.com"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="text-sm font-medium">
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="w-full rounded-lg border px-3 py-2 text-sm outline-none ring-neutral-200 focus:ring"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Iniciar sesión
          </button>

          <p className="text-xs text-neutral-500">
            Si no tienes acceso, contacta al Owner/Administrador del negocio.
          </p>
        </form>
      </div>
    </div>
  );
}

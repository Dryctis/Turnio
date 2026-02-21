// src/app/admin/forbidden/page.tsx

import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Acceso denegado | Admin",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function AdminForbiddenPage() {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-lg items-center">
      <div className="w-full rounded-2xl border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Acceso denegado</h1>
        <p className="mt-2 text-sm text-neutral-600">
          No tienes permisos para ver esta sección.
        </p>

        <div className="mt-6 flex items-center gap-3">
          <Link
            href="/admin"
            className="inline-flex items-center justify-center rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Volver al admin
          </Link>

          <Link
            href="/admin/login"
            className="inline-flex items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
          >
            Cambiar sesión
          </Link>
        </div>

        <p className="mt-6 text-xs text-neutral-500">
          Si crees que esto es un error, contacta al Owner/Administrador del negocio.
        </p>
      </div>
    </div>
  );
}

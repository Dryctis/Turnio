// src/app/not-found.tsx

import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Página no encontrada | Turnio",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-lg items-center px-4">
      <div className="w-full rounded-2xl border bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-900 text-white">
            404
          </div>
          <div>
            <h1 className="text-xl font-semibold">Página no encontrada</h1>
            <p className="mt-1 text-sm text-neutral-600">
              La ruta no existe o el negocio no está disponible.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
          >
            Ir al inicio
          </Link>

          <Link
            href="/admin"
            className="inline-flex items-center justify-center rounded-lg border px-4 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
          >
            Ir al admin
          </Link>
        </div>

        <p className="mt-6 text-xs text-neutral-500">
          Si llegaste aquí desde un enlace, confirma que el subdominio del negocio es correcto.
        </p>
      </div>
    </div>
  );
}

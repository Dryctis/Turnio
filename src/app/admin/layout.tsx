// src/app/admin/layout.tsx

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin | Turnio",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-dvh bg-neutral-50 text-neutral-900">
      <header className="sticky top-0 z-10 border-b bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-neutral-900 text-sm font-semibold text-white">
              T
            </span>
            <div className="leading-tight">
              <div className="text-sm font-semibold">Turnio</div>
              <div className="text-xs text-neutral-500">Admin</div>
            </div>
          </div>

          {/* Placeholder for future: user menu / logout (implemented later, as client component). */}
          <div className="text-xs text-neutral-500">Sesión activa</div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}

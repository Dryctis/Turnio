import { redirect } from "next/navigation";

import { ForbiddenError, requireAdminIdentity } from "@/lib/auth/guards";

/**
 * Admin landing page.
 *
 * Routing policy (Starter):
 * - STAFF -> /admin/agenda (solo su agenda)
 * - MANAGER/OWNER -> /admin/solicitudes (operación diaria)
 * - SUPERADMIN -> (más adelante) /admin/platform o similar; por ahora /admin/solicitudes
 */
export default async function AdminHomePage() {
  try {
    const { role } = await requireAdminIdentity();

    switch (role) {
      case "STAFF":
        redirect("/admin/agenda");
      case "OWNER":
      case "MANAGER":
        redirect("/admin/solicitudes");
      case "SUPERADMIN":
        // Platform UI will come later; keep operational default for now.
        redirect("/admin/solicitudes");
      default:
        redirect("/admin/solicitudes");
    }
  } catch (err) {
    if (err instanceof ForbiddenError) {
      redirect("/admin/forbidden");
    }
    throw err;
  }
}







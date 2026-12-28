import { redirect } from "next/navigation";
import { getHomePathForRole, requireUser } from "@/lib/dal";

export default async function PortalIndexPage() {
  const profile = await requireUser();
  redirect(getHomePathForRole(profile.role));
}

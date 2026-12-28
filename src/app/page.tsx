import { redirect } from "next/navigation";
import { getCurrentProfile, getHomePathForRole } from "@/lib/dal";

export default async function HomePage() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  redirect(getHomePathForRole(profile.role));
}

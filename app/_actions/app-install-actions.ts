"use server";

import { revalidatePath } from "next/cache";

import { getDashboardActionSession } from "@/lib/dashboard-action-session";
import { markAppInstalled } from "@/lib/db/queries/app-install";

export type AppInstallActionState = { ok: boolean; message: string | null };

/** Records that the learner has Pleros on their Home Screen (the Welcome Pack's setup step). */
export async function markAppInstalledAction(): Promise<AppInstallActionState> {
  const session = await getDashboardActionSession();
  if (!session) return { ok: false, message: "You need to be signed in to update your setup." };
  try {
    await markAppInstalled(session.user.id);
  } catch (error) {
    console.error("App install could not be recorded:", error);
    return { ok: false, message: "We could not save that. Please try again." };
  }
  revalidatePath("/dashboard/welcomepack");
  revalidatePath("/dashboard/welcomepack/setup");
  revalidatePath("/dashboard/sogp");
  return { ok: true, message: null };
}

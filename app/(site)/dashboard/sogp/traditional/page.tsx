import { redirect } from "next/navigation";

/**
 * The old Calendar and assessments address, still in people's saved links,
 * opens History: what you completed, by level or by month (user, 10 December 2026).
 */
export default function TraditionalSogpPage() {
  redirect("/dashboard/sogp/history");
}

import { redirect } from "next/navigation";

/** The SOGP page was folded into Learning (user, 2 December 2026); old links land there. */
export default function SogpSchoolPage() {
  redirect("/dashboard/sogp");
}

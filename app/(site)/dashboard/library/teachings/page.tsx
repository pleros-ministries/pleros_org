import { redirect } from "next/navigation";

/** The Teachings Library left the app (user, 10 December 2026); old links land on Library. */
export default function TeachingsLibraryPage() {
  redirect("/dashboard/library");
}

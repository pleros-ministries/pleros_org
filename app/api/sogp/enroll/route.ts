import { relativeRedirect } from "@/lib/http/relative-redirect";

export async function POST() {
  return relativeRedirect("/api/sogp/enrol", 308);
}

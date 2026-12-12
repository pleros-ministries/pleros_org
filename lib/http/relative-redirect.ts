import { NextResponse } from "next/server";

/**
 * A redirect to a path on whatever host the visitor used.
 *
 * Behind Railway's proxy a route handler's `request.url` is the container's own
 * bind address (`https://0.0.0.0:3000/...`), so `new URL(path, request.url)`
 * sends people to a page their phone can't reach. A relative `Location` keeps
 * them on pleros.org (or ppc.pleros.org) without trusting any host header.
 */
export function relativeRedirect(path: string, status: 307 | 308 = 307) {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new Error(`relativeRedirect needs a same-site path, got ${path}`);
  }
  return new NextResponse(null, { status, headers: { Location: path } });
}

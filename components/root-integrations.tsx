"use client";

import { usePathname } from "next/navigation";
import { GoogleAnalytics } from "@/components/google-analytics";
import { MetaPixel } from "@/components/meta-pixel";
import { ServiceWorkerRegister } from "@/components/service-worker-register";

/** Synthetic demo routes never mount tracking or service-worker effects. The service worker keeps Pleros installable; it handles no push (notifications wait for the mobile app). */
export function RootIntegrations() {
  const pathname = usePathname();
  if (pathname === "/preview/pleros" || pathname.startsWith("/preview/pleros/") || pathname === "/preview/dashboard-v3" || pathname.startsWith("/preview/dashboard-v3/")) {
    return null;
  }
  return (
    <>
      <ServiceWorkerRegister />
      <GoogleAnalytics />
      <MetaPixel />
    </>
  );
}

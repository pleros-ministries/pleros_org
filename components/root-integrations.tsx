"use client";

import { usePathname } from "next/navigation";
import { GoogleAnalytics } from "@/components/google-analytics";
import { MetaPixel } from "@/components/meta-pixel";
import { ServiceWorkerRegister } from "@/components/service-worker-register";

/** Synthetic demo routes never mount tracking or service-worker effects. The service worker keeps Pleros installable; it handles no push (notifications wait for the mobile app). */
export function RootIntegrations() {
  const pathname = usePathname();
  if (["/preview/dashboard-v3", "/demo"].some((demo) => pathname === demo || pathname.startsWith(`${demo}/`))) {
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

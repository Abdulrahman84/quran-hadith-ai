"use client";

import { useEffect } from "react";

import { startWebAnalytics } from "@/lib/web-analytics";

/** Starts the website's visit counter when NEXT_PUBLIC_ANALYTICS_WEBSITE_ID is set (web build only). */
export function WebAnalytics() {
  useEffect(() => {
    startWebAnalytics();
  }, []);

  return null;
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/* re-fetch the dashboard data every 20 seconds */
export function Refresher() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 20_000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}

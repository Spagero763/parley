"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function Refresh({ every = 30_000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, every);
    return () => clearInterval(id);
  }, [router, every]);
  return null;
}

"use client";

import { useEffect } from "react";
import { startSync } from "@/lib/account";
import { loginEnabled } from "@/lib/supabase";

export default function SyncManager() {
  useEffect(() => {
    if (loginEnabled) startSync();
  }, []);
  return null;
}

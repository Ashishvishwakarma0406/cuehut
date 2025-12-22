"use client";

import { useState, useCallback } from "react";
import { Copy } from "lucide-react";

export default function CopyButton({ text }) {
  const [loading, setLoading] = useState(false);

  const handleCopy = useCallback(async () => {
    if (loading) return;

    setLoading(true);

    try {
      // Server-side auth check (source of truth)
      const res = await fetch("/api/user/me", {
        credentials: "include",
        cache: "no-store",
      });

      // Not logged in → open login popup
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent("open-login-modal"));
        return;
      }

      if (!res.ok) throw new Error("Auth check failed");

      // Copy only after auth passes
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error("Copy failed:", err);
    } finally {
      setLoading(false);
    }
  }, [text, loading]);

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={loading}
      aria-label="Copy prompt"
      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border
        border-[#3e3b4a] text-gray-300
        transition-colors duration-200
        hover:border-[#8B5CF6] hover:text-white
        disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <Copy className="w-4 h-4" />
      <span>{loading ? "Copying…" : "Copy"}</span>
    </button>
  );
}

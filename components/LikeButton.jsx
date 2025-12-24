"use client";

import { useEffect, useState, useCallback } from "react";
import { Heart } from "lucide-react";

export default function LikeButton({ promptId, initialCount = 0 }) {
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(false);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);

  // ----------------------------------
  // Initial load: get like count safely
  // ----------------------------------
  useEffect(() => {
  if (!promptId) return;

  let cancelled = false;

  (async () => {
    try {
      const res = await fetch(`/api/prompts/${promptId}/like`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      // Not logged in → still show count
      if (res.status === 401) {
        if (!cancelled) setReady(true);
        return;
      }

      // Prompt not found (hard-deleted)
      if (res.status === 404) {
        if (!cancelled) setReady(true);
        return;
      }

      if (!res.ok) throw new Error("Failed to load likes");

      const data = await res.json();

      if (!cancelled) {
        setCount(Number(data.likes ?? initialCount));
        setLiked(Boolean(data.liked));
        setReady(true);
      }
    } catch (err) {
      console.error("LikeButton init failed:", err);
      if (!cancelled) setReady(true);
    }
  })();

  return () => {
    cancelled = true;
  };
}, [promptId, initialCount]);


  // ----------------------------------
  // Click handler (single source of truth)
  // ----------------------------------
  const toggleLike = useCallback(async () => {
    if (!promptId) return;
    if (loading) return;

    setLoading(true);

    try {
      const res = await fetch(`/api/prompts/${promptId}/like`, {
        method: "POST",
        credentials: "include",
      });

      // Not logged in → open login popup
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent("open-login-modal"));
        return;
      }

      if (!res.ok) throw new Error("Like failed");

      const data = await res.json();
      setLiked(Boolean(data.liked));
      setCount(Number(data.likes ?? 0));
    } catch (err) {
      console.error("Like toggle failed:", err);
    } finally {
      setLoading(false);
    }
  }, [promptId, loading]);

  // ----------------------------------
  // Skeleton
  // ----------------------------------
  if (!ready) {
    return (
      <button
        disabled
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg
                   border border-[#3e3b4a] text-gray-400 opacity-60"
        aria-hidden
      >
        <Heart className="w-4 h-4" />
        <span>{count}</span>
      </button>
    );
  }

  // ----------------------------------
  // Render
  // ----------------------------------
  return (
    <button
      type="button"
      onClick={toggleLike}
      disabled={loading}
      aria-pressed={liked}
      aria-label={liked ? "Unlike prompt" : "Like prompt"}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border
        transition-colors duration-200
        ${liked
          ? "border-pink-600 text-pink-600"
          : "border-[#3e3b4a] text-gray-300"
        }
        hover:border-[#8B5CF6] 
        disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
      <span>{count}</span>
    </button>
  );
}

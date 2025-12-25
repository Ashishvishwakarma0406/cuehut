"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Heart } from "lucide-react";

export default function LikeButton({ promptId, initialCount = 0, visibility = "public", isOwner = false }) {
  const [count, setCount] = useState(initialCount);
  const [liked, setLiked] = useState(false);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState(null); // For user feedback

  const hasInteracted = useRef(false);

  // Clear toast after 3s
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // ----------------------------------
  // Initial load: get like count safely
  // CRITICAL: This must NEVER run after user interaction
  // ----------------------------------
  useEffect(() => {
    if (!promptId) return;

    // HARD GUARD: Once user interacts, initial fetch is permanently disabled
    if (hasInteracted.current) return;

    // AbortController to prevent duplicate requests (React StrictMode)
    const controller = new AbortController();
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(`/api/prompts/${promptId}/like`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (res.status === 401) {
          if (!cancelled && !hasInteracted.current) setReady(true);
          return;
        }

        if (res.status === 404) {
          if (!cancelled && !hasInteracted.current) setReady(true);
          return;
        }

        if (!res.ok) throw new Error("Failed to load likes");

        const { data } = await res.json();

        // Triple guard: cancelled, data exists, AND no user interaction
        if (!cancelled && data && !hasInteracted.current) {
          const safeCount = Number.isFinite(data.likes) ? data.likes : initialCount;
          setCount(safeCount);
          setLiked(Boolean(data.liked));
          setReady(true);
        }
      } catch (err) {
        // Ignore AbortError (expected when component unmounts)
        if (err.name === 'AbortError') return;
        // Silent fail for other errors
        if (!cancelled && !hasInteracted.current) setReady(true);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort(); // Cancel in-flight request
    };
  }, [promptId, initialCount]);


  // ----------------------------------
  // Click handler: Trust server response exclusively
  // ----------------------------------
  const toggleLike = useCallback(async () => {
    if (!promptId) return;
    if (loading) return;

    // GUARD: Private Prompt Owner
    if (visibility === "private" && isOwner) {
      setToastMessage("You can't like a private prompt. Make it public to enable likes.");
      return;
    }

    setLoading(true);

    // Mark that user has interacted - permanently disables initial fetch
    hasInteracted.current = true;

    // Save previous state for rollback on network/server errors ONLY
    const previousLiked = liked;
    const previousCount = count;

    // Optimistic UI update
    const nextLiked = !previousLiked;
    const nextCount = nextLiked ? previousCount + 1 : Math.max(0, previousCount - 1);

    setLiked(nextLiked);
    setCount(nextCount);

    try {
      const res = await fetch(`/api/prompts/${promptId}/like`, {
        method: "POST",
        credentials: "include",
      });

      // Auth required - rollback and show login
      if (res.status === 401) {
        setLiked(previousLiked);
        setCount(previousCount);
        window.dispatchEvent(new CustomEvent("open-login-modal"));
        return;
      }

      // Private prompt rejection - rollback and show message
      if (res.status === 403) {
        const errData = await res.json();
        if (errData.error?.code === "PRIVATE_PROMPT") {
          setToastMessage(errData.error.message || "Cannot like private prompts");
          setLiked(previousLiked);
          setCount(previousCount);
          return;
        }
      }

      // Server error - rollback
      if (!res.ok) {
        console.warn(`Like failed: ${res.status}`);
        throw new Error(`Like failed: ${res.status}`);
      }

      // SUCCESS: Trust server response as SINGLE SOURCE OF TRUTH
      const response = await res.json();
      const data = response.data;

      if (data) {
        // No fallbacks, no calculations - only server values
        setLiked(Boolean(data.liked));
        const serverCount = Number(data.likes);
        // Defensive: prevent NaN from ever appearing
        setCount(Number.isFinite(serverCount) ? serverCount : 0);
      }

    } catch (err) {
      // Network error or server error - rollback to previous state
      console.error("Like toggle failed:", err);
      setLiked(previousLiked);
      setCount(previousCount);
    } finally {
      setLoading(false);
    }
  }, [promptId, loading, liked, count, visibility, isOwner]);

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
    <div className="relative inline-block">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[200px] 
                            bg-gray-900 text-white text-xs px-3 py-2 rounded shadow-lg border border-gray-700 z-50 animate-in fade-in slide-in-from-bottom-1">
          {toastMessage}
          {/* little arrow */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
        </div>
      )}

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
        <span>{isNaN(count) ? 0 : count}</span>
      </button>
    </div>
  );
}

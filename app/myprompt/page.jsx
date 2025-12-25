// app/myprompt/page.jsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import PromptCard from "@/components/PromptCard";
import PromptDetailModal from "@/components/PromptDetailModel";
import { Loader2, RefreshCw } from "lucide-react";
import {
  fetchAuthStatus,
  fetchMyPrompts,
  deletePrompt,
  invalidateMyPromptsCaches
} from "@/lib/cachedApi";

export default function MyPromptsPage() {
  const [prompts, setPrompts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeView, setActiveView] = useState("all");
  const [userId, setUserId] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const router = useRouter();

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("view");
  const [selected, setSelected] = useState(null);

  // AUTH-CHECK with caching (optimized)
  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      try {
        // Use cached auth check
        const isAuthenticated = await fetchAuthStatus();

        if (!cancelled) {
          if (isAuthenticated === false) {
            router.replace("/user/login");
            return;
          }

          // If authenticated, fetch user details
          const r = await fetch("/api/user/me", {
            credentials: "include",
            cache: "no-store",
          });

          if (!r.ok) {
            router.replace("/user/login");
            return;
          }

          const data = await r.json();
          setUserId(data?.user?.id || null);
        }
      } catch (err) {
        console.error("Auth check failed:", err);
        if (!cancelled) router.replace("/user/login");
      }
    };

    verify();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // Fetch prompts when tab/user changes (with caching)
  // Fetch prompts when tab/user changes (with caching)
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    const load = async () => {
      try {
        setLoading(true);
        setError("");

        // Reset list on view change/refresh
        setPrompts([]);
        setNextCursor(null);
        setHasMore(false);

        // Use cached fetch function
        const result = await fetchMyPrompts({
          view: activeView,
          userId: userId,
          forceRefresh: isRefreshing,
          cursor: null,
          limit: 20
        });

        if (!cancelled) {
          if (result.needsAuth) {
            router.replace("/user/login");
            return;
          }

          setPrompts(result.prompts || []);
          setNextCursor(result.nextCursor);
          setHasMore(result.hasMore);
        }
      } catch (err) {
        console.error("Failed to fetch prompts:", err);
        if (!cancelled) {
          setError("Failed to fetch prompts");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [activeView, userId, router, isRefreshing]);

  const handleLoadMore = async () => {
    if (!nextCursor || isLoadingMore) return;

    setIsLoadingMore(true);
    try {
      const result = await fetchMyPrompts({
        view: activeView,
        userId: userId,
        cursor: nextCursor,
        limit: 20
      });

      if (result.needsAuth) {
        router.replace("/user/login");
        return;
      }

      setPrompts(prev => [...prev, ...result.prompts]);
      setNextCursor(result.nextCursor);
      setHasMore(result.hasMore);

    } catch (err) {
      console.error("Load more failed", err);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // HARD DELETE prompt (with cache invalidation)
  const handleDelete = async (id) => {
    if (!id) return;
    if (!confirm("This will permanently delete this prompt. Continue?")) return;

    const prev = prompts;
    // Optimistic update
    setPrompts((curr) => curr.filter((p) => p.id !== id));

    try {
      await deletePrompt(id, true);
      // Cache is automatically invalidated in deletePrompt function
    } catch (e) {
      alert(e.message || "Failed to delete");
      // Rollback on error
      setPrompts(prev);
    }
  };

  // Manual refresh function
  const handleRefresh = () => {
    setIsRefreshing(true);
    invalidateMyPromptsCaches();
  };

  // MODAL HELPERS
  const openDetailsFor = (p) => {
    setSelected(p);
    setModalMode("view");
    setModalOpen(true);
  };

  const openEditFor = (p) => {
    setSelected(p);
    setModalMode("edit");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelected(null);
  };

  const applySaved = (updated) => {
    setPrompts((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
    setSelected(updated);
    // Invalidate cache since data changed
    invalidateMyPromptsCaches();
  };

  // UI fallback - initial loading (only on first load)
  if (loading && !userId) {
    return (
      <div className="min-h-screen bg-[#121021] flex justify-center items-center p-6">
        <div className="flex items-center gap-3 text-blue-500">
          <Loader2 className="w-8 h-8 animate-spin" />
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  // UI fallback - error
  if (error && prompts.length === 0) {
    return (
      <div className="min-h-screen bg-[#121021] text-white flex flex-col gap-4 justify-center items-center p-6">
        <p className="text-red-400">{error}</p>
        <button
          onClick={() => router.push("/user/login")}
          className="px-4 py-2 bg-[#8B5CF6] hover:bg-[#7D49E0] rounded-lg"
        >
          Go to Login
        </button>
      </div>
    );
  }

  const filterButtons = [
    { key: "all", label: "My Prompts" },
    { key: "public", label: "Public Prompts" },
    { key: "private", label: "Private Prompts" },
    { key: "liked", label: "Liked Prompts" },
  ];

  return (
    <div className="min-h-screen bg-[#121021] text-white py-8 px-4 sm:px-8 lg:px-20">
      <div className="max-w-7xl mx-auto">
        {/* Header + tabs */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-4">
            <h1 className="text-3xl sm:text-4xl font-extrabold">
              {activeView === "public"
                ? "My Public Prompts"
                : activeView === "private"
                  ? "My Private Prompts"
                  : activeView === "liked"
                    ? "Liked Prompts"
                    : "My Prompts"}
            </h1>

            {/* Refresh button */}
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1e1b2a] border border-[#2a273b] text-gray-300 hover:bg-[#2a273b] disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Refresh prompts"
              title="Refresh to get latest data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="text-sm hidden sm:inline">Refresh</span>
            </button>
          </div>

          {/* Horizontally scrollable tab bar on small screens */}
          <div
            className="flex gap-3 mb-3 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Prompt views"
          >
            {filterButtons.map((btn) => (
              <button
                key={btn.key}
                onClick={() => {
                  setActiveView(btn.key);
                  setLoading(true); // Show loading indicator during transition
                }}
                role="tab"
                aria-selected={activeView === btn.key}
                className={`flex-shrink-0 px-4 py-2 rounded-lg transition
                  ${activeView === btn.key ? "bg-[#8B5CF6] text-white" : "bg-[#1F1B2E] text-gray-300 hover:bg-[#2A2438]"}`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <p className="text-gray-400 text-sm">
              {loading && activeView ? (
                <span className="flex items-center gap-2">
                  <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-blue-300 border-t-transparent" />
                  Loading...
                </span>
              ) : prompts.length ? (
                `${prompts.length} prompt${prompts.length === 1 ? "" : "s"}`
              ) : (
                "No prompts found"
              )}
            </p>
          </div>
        </div>

        {/* Empty state */}
        {!loading && prompts.length === 0 ? (
          <div className="text-center py-12 sm:py-16">
            <p className="text-gray-400 mb-6">
              {activeView === "liked"
                ? "You haven't liked any prompts yet."
                : "Start creating prompts!"}
            </p>

            {activeView !== "liked" && (
              <div className="flex justify-center">
                <a
                  href="/create-prompt/submitprompt"
                  className="inline-flex items-center justify-center px-6 py-3 bg-[#8B5CF6] hover:bg-[#7D49E0] rounded-lg text-sm sm:text-base"
                >
                  Create Your First Prompt
                </a>
              </div>
            )}
          </div>
        ) : (
          /* Grid: 1 / 2 / 3 / 4 columns depending on screen width */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {prompts.map((p) => {
              const isOwn = userId && p.ownerId === userId;

              return (
                <PromptCard
                  key={p.id}
                  id={p.id}
                  href={`/myprompt/${p.id}`}
                  title={p.title}
                  category={p.category}
                  visibility={p.visibility}
                  promptSnippet={p.promptContent?.slice(0, 100) || ""}
                  imageUrl={p.media?.[0] || null}
                  authorName={p.owner?.username || p.owner?.name}
                  likes={p.likesCount}
                  showLikeCount={isOwn}
                  onDetails={() => openDetailsFor(p)}
                  onUpdate={isOwn ? () => openEditFor(p) : undefined}
                  onDelete={isOwn ? () => handleDelete(p.id) : undefined}
                />
              );
            })}
          </div>
        )}

        {/* Load More Button */}
        {!loading && hasMore && (
          <div className="flex justify-center mt-12 pb-8">
            <button
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="px-6 py-3 bg-[#1e1b2a] border border-[#2a273b] hover:border-[#8B5CF6] text-white rounded-lg transition-colors flex items-center gap-2"
            >
              {isLoadingMore ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Load More
            </button>
          </div>
        )}
      </div>

      {/* Shared Modal */}
      <PromptDetailModal
        open={modalOpen}
        initialMode={modalMode}
        prompt={selected}
        onClose={closeModal}
        onSaved={applySaved}
        isOwner={userId && selected && selected.ownerId === userId}
      />
    </div>
  );
}
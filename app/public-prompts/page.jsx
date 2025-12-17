// app/public-prompts/page.jsx
"use client";

import { useEffect, useMemo, useState } from "react";
import PromptCard from "@/components/PromptCard";
import PromptDetailModal from "@/components/PromptDetailModel";
import { Loader2, Search, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { 
  fetchAuthStatus, 
  fetchCategories, 
  fetchPrompts,
  invalidatePromptCaches 
} from "@/lib/cachedApi";

export default function PublicPromptsPage() {
  const router = useRouter();
  const [prompts, setPrompts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("recent");
  const [cursor, setCursor] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [perPage, setPerPage] = useState(20);
  const [sampledFirstPage, setSampledFirstPage] = useState(false);
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("view");
  const [selectedPrompt, setSelectedPrompt] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // PROTECTION: redirect to login if not authenticated (with caching)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const isAuthenticated = await fetchAuthStatus();
        if (!cancelled && isAuthenticated === false) {
          // user not authenticated -> redirect to login
          router.push("/user/login");
        }
      } catch (err) {
        console.error("Auth check failed:", err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  // Load categories (with caching)
  useEffect(() => {
    (async () => {
      try {
        setCatLoading(true);
        const cats = await fetchCategories();
        setCategories(cats);
      } catch (error) {
        console.error("Failed to load categories:", error);
        setCategories([]);
      } finally {
        setCatLoading(false);
      }
    })();
  }, []);

  // Memoize search parameters
  const searchParams = useMemo(() => ({
    query: q.trim(),
    category,
    sort,
    limit: perPage,
    cursor,
  }), [q, category, sort, cursor, perPage]);

  // Load prompts (with caching)
  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        // Use sample for initial load
        if (!sampledFirstPage && !q && !category && cursor === 0) {
          const data = await fetchPrompts({
            sample: true,
            limit: 20,
          });

          if (!cancelled) {
            setPrompts(data.prompts);
            setHasMore(data.hasMore);
            setSampledFirstPage(true);
          }
          return;
        }

        // Regular search
        const data = await fetchPrompts({
          ...searchParams,
          forceRefresh: isRefreshing,
        });

        if (!cancelled) {
          if (cursor === 0) {
            setPrompts(data.prompts);
          } else {
            setPrompts((prev) => [...prev, ...data.prompts]);
          }
          setHasMore(data.hasMore);
        }
      } catch (error) {
        console.error("Failed to load prompts:", error);
        if (!cancelled) {
          if (cursor === 0) setPrompts([]);
          setHasMore(false);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setIsRefreshing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, cursor, sampledFirstPage, isRefreshing]);

  const newSearch = (e) => {
    e.preventDefault();
    setSampledFirstPage(true);
    setCursor(0);
  };

  const onPerPageChange = (e) => {
    const v = parseInt(e.target.value, 10);
    setPerPage(v);
    setSampledFirstPage(true);
    setCursor(0);
  };

  const loadNext = () => {
    setCursor((c) => c + perPage);
  };

  const openDetails = (prompt) => {
    setSelectedPrompt(prompt);
    setModalMode("view");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedPrompt(null);
  };

  const onSaved = (updated) => {
    setPrompts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setSelectedPrompt(updated);
    // Invalidate cache since data changed
    invalidatePromptCaches();
  };

  // Manual refresh function
  const handleRefresh = () => {
    setIsRefreshing(true);
    invalidatePromptCaches();
    setCursor(0);
  };

  return (
    <div className="min-h-screen bg-[#0f0f17] text-white py-8 px-4 sm:px-8 lg:px-16">
      <div className="max-w-7xl mx-auto">
        <header className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Public Prompts</h1>
            <p className="text-gray-400 mt-1 max-w-2xl">
              Browse, search, sort, like, and share prompts from the community.
            </p>
          </div>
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
        </header>

        {/* SEARCH + FILTERS */}
        <form
          onSubmit={newSearch}
          className="mb-6"
          aria-label="Search and filters"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Search box (flexible) */}
            <div className="flex gap-3 items-center w-full">
              <div className="relative flex-1 min-w-0">
                <input
                  type="text"
                  aria-label="Search prompts by title"
                  className="w-full min-w-0 rounded-lg bg-[#111017] border border-[#23212a] px-10 py-3 text-gray-200 placeholder:text-gray-500 outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                  placeholder="Search by title…"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              </div>

              {/* mobile-only controls */}
              <div className="flex gap-2 sm:hidden">
                <button
                  type="button"
                  onClick={() => setShowFilters((s) => !s)}
                  className="px-3 py-2 rounded-lg bg-[#1e1b2a] border border-[#2a273b] text-gray-200"
                  aria-expanded={showFilters}
                  aria-controls="mobile-filters"
                >
                  Filters
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Desktop filters (shrink-to-fit) */}
            <div className="hidden sm:flex items-center gap-3 flex-shrink-0">
              <select
                id="perPage"
                className="rounded-lg bg-[#111017] border border-[#23212a] px-2 py-2 text-gray-300 focus:ring-2 focus:ring-[#8B5CF6] max-w-[170px]"
                value={perPage}
                onChange={onPerPageChange}
                aria-label="Items per page"
              >
                <option value={20}>20 prompts / page</option>
                <option value={30}>30 prompts / page</option>
                <option value={50}>50 prompts / page</option>
              </select>

              <select
                id="category"
                className="rounded-lg bg-[#111017] border border-[#23212a] px-2 py-2 text-gray-300 focus:ring-2 focus:ring-[#8B5CF6] max-w-[220px]"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setSampledFirstPage(true);
                  setCursor(0);
                }}
                disabled={catLoading}
                aria-label="Filter by category"
              >
                <option value="">
                  {catLoading ? "Loading categories…" : "All categories"}
                </option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                id="sort"
                className="rounded-lg bg-[#111017] border border-[#23212a] px-2 py-2 text-gray-300 focus:ring-2 focus:ring-[#8B5CF6] max-w-[160px]"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setSampledFirstPage(true);
                  setCursor(0);
                }}
                aria-label="Sort prompts"
              >
                <option value="recent">Most Recent</option>
                <option value="likes">Most Liked</option>
              </select>

              <button
                type="submit"
                className="rounded-lg px-4 py-2 bg-blue-600 hover:bg-blue-700"
                aria-label="Apply filters"
              >
                Apply
              </button>
            </div>
          </div>

          {/* Mobile filters panel (collapsible) */}
          {showFilters && (
            <div id="mobile-filters" className="mt-4 grid grid-cols-1 gap-3 sm:hidden">
              <select
                id="mobile-perPage"
                className="rounded-lg bg-[#111017] border border-[#23212a] px-3 py-2 text-gray-300 focus:ring-2 focus:ring-[#8B5CF6]"
                value={perPage}
                onChange={onPerPageChange}
                aria-label="Items per page"
              >
                <option value={20}>20 prompts / page</option>
                <option value={30}>30 prompts / page</option>
                <option value={50}>50 prompts / page</option>
              </select>

              <select
                id="mobile-category"
                className="rounded-lg bg-[#111017] border border-[#23212a] px-3 py-2 text-gray-300 focus:ring-2 focus:ring-[#8B5CF6]"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setSampledFirstPage(true);
                  setCursor(0);
                }}
                disabled={catLoading}
                aria-label="Filter by category"
              >
                <option value="">
                  {catLoading ? "Loading categories…" : "All categories"}
                </option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                id="mobile-sort"
                className="rounded-lg bg-[#111017] border border-[#23212a] px-3 py-2 text-gray-300 focus:ring-2 focus:ring-[#8B5CF6]"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setSampledFirstPage(true);
                  setCursor(0);
                }}
                aria-label="Sort prompts"
              >
                <option value="recent">Most Recent</option>
                <option value="likes">Most Liked</option>
              </select>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded-lg px-4 py-2 bg-blue-600 hover:bg-blue-700"
                  aria-label="Apply filters"
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="px-4 py-2 rounded-lg border border-[#23212a] text-gray-300"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </form>

        {/* CONTENT */}
        {loading && cursor === 0 ? (
          <div className="flex items-center gap-3 text-blue-500">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-blue-300 border-t-transparent" />
            <span className="text-sm">Loading…</span>
          </div>
        ) : prompts.length === 0 ? (
          <div className="text-sm text-slate-300 bg-slate-900/30 border border-slate-700/40 rounded-lg px-3 py-6">
            No public prompts found.
          </div>
        ) : (
          <>
            <section
              aria-label="Prompts"
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {prompts.map((p) => (
                <PromptCard
                  key={p.id}
                  id={p.id}
                  title={p.title}
                  category={p.category}
                  visibility={p.visibility}
                  promptSnippet={p.promptContent?.substring(0, 100) || ""}
                  fullPrompt={p.promptContent}
                  imageUrl={p.media?.[0] || p.imageUrl}
                  authorName={p.owner?.name || p.owner?.username || "Unknown"}
                  authorImageUrl={p.owner?.imageUrl}
                  likes={p.likesCount ?? 0}
                  showLikeCount={false}
                  onDetails={() => openDetails(p)}
                />
              ))}
            </section>

            <div className="mt-8 flex justify-center">
              {hasMore ? (
                <button
                  onClick={loadNext}
                  className="px-4 py-2 rounded-lg bg-[#1F1B2E] hover:bg-[#2A2438] border border-[#2a273b] text-gray-200"
                  aria-label="Load next page"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Next"
                  )}
                </button>
              ) : (
                <span className="text-sm text-gray-400">No more results.</span>
              )}
            </div>
          </>
        )}
      </div>

      <PromptDetailModal
        open={modalOpen}
        initialMode={modalMode}
        prompt={selectedPrompt}
        onClose={closeModal}
        onSaved={onSaved}
        isOwner={false}
      />
    </div>
  );
}
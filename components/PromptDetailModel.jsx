// components/PromptDetailModal.jsx
"use client";
import { useEffect, useRef, useState } from "react";
import { X, Save, Pencil, Copy as CopyIcon } from "lucide-react";
import { getOptimizedMediaUrl, getModalUrl } from "@/lib/cloudinary-url";

export default function PromptDetailModal({
  open,
  initialMode = "view", // "view" | "edit"
  prompt, // full prompt doc
  onClose,
  onSaved, // (updatedDoc) => void
  isOwner = false,
}) {
  const [editMode, setEditMode] = useState(initialMode === "edit");
  const [form, setForm] = useState({
    title: "",
    category: "",
    visibility: "private",
    prompt: "",
  });
  const [saving, setSaving] = useState(false);
  const [newFiles, setNewFiles] = useState([]);

  // categories
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);

  // open-with state
  const [openWith, setOpenWith] = useState("chatgpt");
  const [isMobile, setIsMobile] = useState(false);

  // focus management
  const modalRef = useRef(null);
  const previouslyFocused = useRef(null);

  // hydrate on prompt change / open
  useEffect(() => {
    if (!prompt) return;
    setForm({
      title: prompt.title || "",
      category: prompt.category || "",
      visibility: prompt.visibility || "private",
      prompt: prompt.promptContent || "",
    });
    setNewFiles([]);
    setEditMode(initialMode === "edit");
  }, [prompt, initialMode]);

  // detect mobile
  useEffect(() => {
    const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
    setIsMobile(/Mobi|Android|iPhone|iPad|iPod/i.test(ua));
  }, []);

  // load categories when modal opens
  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        setCatLoading(true);
        const r = await fetch("/api/categories", { cache: "no-store" });
        const data = await r.json();
        setCategories(data?.categories || []);
      } catch {
        setCategories([]);
      } finally {
        setCatLoading(false);
      }
    })();
  }, [open]);

  // simple focus trap & ESC close
  useEffect(() => {
    if (!open) return;

    previouslyFocused.current = document.activeElement;
    // focus the modal container (so screen readers announce it)
    requestAnimationFrame(() => {
      modalRef.current?.focus?.();
    });

    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose?.();
      } else if (e.key === "Tab") {
        // basic focus trap: keep focus inside modalRef
        const focusable = modalRef.current?.querySelectorAll?.(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      try {
        previouslyFocused.current?.focus?.();
      } catch { }
    };
  }, [open, onClose]);

  const handleFormChange = (e) => {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(form.prompt || prompt?.promptContent || "");
      // optional: small visual feedback could be added
    } catch {
      // ignore
    }
  };

  // ---- SAVE: upload -> send urls + publicIds -> PATCH ----
  const handleSave = async () => {
    // Use Prisma/SQL id field (not Mongo-style _id)
    if (!prompt?.id) return;
    setSaving(true);
    try {
      let media = undefined;
      let mediaPublicIds = undefined;

      if (newFiles.length) {
        const fd = new FormData();
        newFiles.forEach((f) => fd.append("files", f));
        const up = await fetch("/api/upload", { method: "POST", body: fd, credentials: "include" });
        const data = await up.json();
        if (!up.ok) {
          throw new Error(data?.error || "Upload failed");
        }
        media = data.urls;
        mediaPublicIds = data.publicIds;
      }

      const payload = {
        title: form.title,
        category: form.category,
        visibility: form.visibility,
        prompt: form.prompt,
        ...(media ? { media } : {}),
        ...(mediaPublicIds ? { mediaPublicIds } : {}),
      };

      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || "Failed to update");
      }

      const updated = await res.json();
      onSaved?.(updated);
      setEditMode(false);
      setNewFiles([]);
    } catch (e) {
      alert(e?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  // Build "open with" URL for selected platform and prompt text
  function buildOpenUrl(platformKey, text) {
    const q = encodeURIComponent(text || "");
    switch (platformKey) {
      case "chatgpt":
        return `https://chat.openai.com/?q=${q}`;
      case "perplexity":
        return `https://www.perplexity.ai/search/?q=${q}`;
      case "google":
        return `https://www.google.com/search?q=${q}`;
      case "grok":
        return `https://www.google.com/search?q=${q}+site:x.ai`;
      default:
        return `https://www.google.com/search?q=${q}`;
    }
  }

  // open 'Open with' target in new tab/window (populate-only behavior handled elsewhere)
  const handleOpenWith = () => {
    if (!prompt) return;
    const text = form.prompt || prompt.promptContent || "";
    if (!text) {
      alert("No prompt content to open with.");
      return;
    }
    const url = buildOpenUrl(openWith, text);
    try {
      window.open(url, "_blank", "noopener noreferrer");
    } catch {
      window.location.href = url;
    }
  };

  if (!open || !prompt) return null;

  return (
    // overlay + container
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      aria-modal="true"
      role="dialog"
      aria-labelledby="prompt-detail-title"
    >
      {/* overlay */}
      <div
        className="absolute inset-0 bg-black/60"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* panel */}
      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative z-50 w-full h-full sm:h-auto sm:max-h-[90vh] overflow-y-auto
                   sm:max-w-3xl md:max-w-4xl lg:max-w-5xl bg-[#1a1828] border border-[#2a273b]
                   rounded-t-2xl sm:rounded-2xl shadow-2xl"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {/* Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3 sm:px-5 sm:py-4 border-b border-[#2a273b] bg-[#1a1828]">
          <h2 id="prompt-detail-title" className="text-lg sm:text-xl font-bold text-white">
            Prompt Details
          </h2>
          <div className="flex items-center gap-2">
            {isOwner && !editMode && (
              <button
                onClick={() => setEditMode(true)}
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#8B5CF6] hover:bg-[#7D49E0] text-white"
              >
                <Pencil className="w-4 h-4" />
                Update
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-md border border-[#3e3b4a] text-gray-300 hover:text-white hover:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-6">
          {/* Media preview - responsive heights */}
          {(Array.isArray(prompt.media) && prompt.media.length > 0) ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {prompt.media.map((url) => (
                <div key={url} className="overflow-hidden rounded-xl border border-[#2a273b]">
                  {/\.(mp4|webm|mov|m4v|ogv)$/i.test(url) ? (
                    <video src={getOptimizedMediaUrl(url)} controls loading="lazy" decoding="async" className="w-full h-40 sm:h-56 object-cover" />
                  ) : (
                    <img src={getModalUrl(url)} loading="lazy" decoding="async" alt="" className="w-full h-40 sm:h-56 object-cover" />
                  )}
                </div>
              ))}
            </div>
          ) : prompt.imageUrl ? (
            <div className="overflow-hidden rounded-xl border border-[#2a273b]">
              <img src={getModalUrl(prompt.imageUrl)} loading="lazy" decoding="async" alt="" className="w-full h-40 sm:h-56 object-cover" />
            </div>
          ) : null}

          {/* VIEW MODE */}
          {!editMode && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label="Title">{prompt.title || "-"}</Field>
                <Field label="Category">{prompt.category || "-"}</Field>
                <Field label="Visibility" valueClass={prompt.visibility === "public" ? "text-blue-300" : "text-gray-300"}>
                  {prompt.visibility || "-"}
                </Field>
              </div>

              <div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-2">
                  <label className="block text-sm text-gray-300">Prompt Content</label>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                    <div className="flex gap-2">
                      <button
                        onClick={copyPrompt}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-[#3e3b4a] text-gray-300 hover:text-white hover:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                        title="Copy prompt"
                      >
                        <CopyIcon className="w-4 h-4" />
                        <span className="hidden sm:inline">Copy</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <label htmlFor="openWith" className="sr-only">Open with</label>
                      <select
                        id="openWith"
                        value={openWith}
                        onChange={(e) => setOpenWith(e.target.value)}
                        className="rounded-lg bg-[#24223A] border border-[#3e3b4a] px-2 py-2 text-sm text-gray-200 outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                        title={isMobile ? "Open in mobile app (if supported) or web" : "Open in web app"}
                      >
                        <option value="chatgpt">ChatGPT</option>
                        <option value="perplexity">Perplexity</option>
                        <option value="google">Gemini</option>
                        <option value="grok">Grok</option>
                      </select>
                      <button
                        onClick={handleOpenWith}
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-[#8B5CF6] text-white hover:bg-[#7D49E0] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                        title="Open prompt in selected app / site"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-[#24223A] border border-[#3e3b4a] p-4 text-gray-200 whitespace-pre-wrap break-words">
                  {prompt.promptContent || "-"}
                </div>
              </div>
            </div>
          )}

          {/* EDIT MODE */}
          {editMode && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="title" className="block text-sm text-gray-300 mb-1">Title</label>
                <input
                  id="title"
                  value={form.title}
                  onChange={handleFormChange}
                  className="w-full rounded-lg bg-[#24223A] border border-[#3e3b4a] px-3 py-2 text-white outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                  placeholder="Title"
                />
              </div>

              <div>
                <label htmlFor="category" className="block text-sm text-gray-300 mb-1">Category</label>
                <select
                  id="category"
                  value={form.category}
                  onChange={handleFormChange}
                  className="w-full rounded-lg bg-[#24223A] border border-[#3e3b4a] px-3 py-2 text-gray-300 outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                  disabled={catLoading || categories.length === 0}
                >
                  <option value="">{catLoading ? "Loading..." : "Select a category"}</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="visibility" className="block text-sm text-gray-300 mb-1">Visibility</label>
                <select
                  id="visibility"
                  value={form.visibility}
                  onChange={handleFormChange}
                  className="w-full rounded-lg bg-[#24223A] border border-[#3e3b4a] px-3 py-2 text-gray-300 outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                >
                  <option value="private">Private</option>
                  <option value="public">Public</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="prompt" className="block text-sm text-gray-300 mb-1">Prompt Content</label>
                <textarea
                  id="prompt"
                  rows={6}
                  value={form.prompt}
                  onChange={handleFormChange}
                  className="w-full rounded-lg bg-[#24223A] border border-[#3e3b4a] px-3 py-2 text-gray-200 outline-none focus:ring-2 focus:ring-[#8B5CF6] resize-y"
                  placeholder="Write the full prompt here"
                />
              </div>

              {/* Replace media (optional) */}
              <div className="sm:col-span-2">
                <label className="block text-sm text-gray-300 mb-1">Replace Media (optional)</label>
                <label
                  htmlFor="detail-upload"
                  className="flex flex-col items-center justify-center border-2 border-dashed border-[#3e3b4a] rounded-lg p-6 text-center cursor-pointer hover:border-[#8B5CF6] transition-colors duration-200"
                >
                  <svg className="w-10 h-10 text-gray-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  <p className="text-gray-400 mb-1">
                    Drag & drop files or <span className="text-[#8B5CF6] font-semibold">Browse</span>
                  </p>
                  <p className="text-xs text-gray-500">JPG, PNG, GIF, MP4 (Max 10MB each)</p>
                  <input
                    id="detail-upload"
                    type="file"
                    className="hidden"
                    multiple
                    accept="image/*,video/*"
                    onChange={(e) => setNewFiles(Array.from(e.target.files))}
                  />
                </label>
                {!!newFiles.length && (
                  <p className="mt-2 text-xs text-gray-400">{newFiles.length} file(s) selected</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer actions - responsive: stacked on mobile, inline on larger */}
        <div className="sticky bottom-0 z-10 px-4 sm:px-5 py-3 sm:py-4 border-t border-[#2a273b] bg-gradient-to-t from-[#1a1828] to-transparent">
          {!editMode ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2 rounded-lg border border-[#3e3b4a] text-gray-300 hover:text-white hover:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              >
                Close
              </button>

              {/* Show update on small screens too if owner */}
              {isOwner && (
                <button
                  onClick={() => setEditMode(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7D49E0] text-white"
                >
                  <Pencil className="w-4 h-4" />
                  Update
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={() => {
                  setForm({
                    title: prompt.title || "",
                    category: prompt.category || "",
                    visibility: prompt.visibility || "private",
                    prompt: prompt.promptContent || "",
                  });
                  setNewFiles([]);
                  setEditMode(false);
                }}
                className="w-full sm:w-auto px-4 py-2 rounded-lg border border-[#3e3b4a] text-gray-300 hover:text-white hover:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7D49E0] disabled:opacity-60 disabled:cursor-not-allowed text-white"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children, valueClass = "text-gray-200" }) {
  return (
    <div className="rounded-lg bg-[#24223A] border border-[#3e3b4a] p-3">
      <div className="text-xs uppercase tracking-wide text-gray-400 mb-1">{label}</div>
      <div className={`text-sm ${valueClass}`}>{children}</div>
    </div>
  );
}

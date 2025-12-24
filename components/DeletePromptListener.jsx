// components/DeletePromptListener.jsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Trash2, X } from "lucide-react";

export default function DeletePromptListener() {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [promptId, setPromptId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Listen for global delete event
  useEffect(() => {
    const handler = (e) => {
      setPromptId(e.detail);
      setError("");
      setOpen(true);
    };

    window.addEventListener("delete-prompt", handler);
    return () => window.removeEventListener("delete-prompt", handler);
  }, []);

  if (!open || !promptId) return null;

  const close = () => {
    if (loading) return;
    setOpen(false);
    setPromptId(null);
    setError("");
  };

  const handleDelete = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/prompts/${promptId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const r = await res.json().catch(() => ({}));
        throw new Error(r.error || "Delete failed");
      }



    } catch (err) {
      setError(err.message || "Failed to delete prompt");
      setLoading(false);
    }
  };


  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center px-4">
      <div className="bg-[#121021] w-full max-w-md rounded-xl border border-[#2a273b] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a273b]">
          <div className="flex items-center gap-2 text-red-400">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="font-semibold text-base">Delete Prompt</h2>
          </div>
          <button
            onClick={close}
            disabled={loading}
            className="text-gray-400 hover:text-white"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 text-sm text-gray-300">
          <p>
            This prompt will be permanently deleted.
            <br />
            <span className="text-red-400 font-medium">
              This action cannot be undone.
            </span>
          </p>

          {error && (
            <p className="mt-3 text-red-400 text-sm">{error}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 px-5 py-4 border-t border-[#2a273b]">
          <button
            onClick={close}
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-[#1f1b30] text-gray-300 hover:bg-[#2a253f]"
          >
            Cancel
          </button>

          <button
            onClick={handleDelete}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white disabled:opacity-60"
          >
            <Trash2 className="w-4 h-4" />
            {loading ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

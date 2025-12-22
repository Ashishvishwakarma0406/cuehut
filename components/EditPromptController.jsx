// components/EditPromptController.jsx
"use client";

import { useEffect, useState } from "react";
import EditPromptModal from "./EditPromptModal";
import { fetchCategories } from "@/lib/cachedApi";

export default function EditPromptController() {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState(null);
  const [categories, setCategories] = useState([]); // ✅ DEFAULT ARRAY
  const [catLoading, setCatLoading] = useState(true);

  useEffect(() => {
    const handler = (e) => {
      setPrompt(e.detail);
      setOpen(true);
    };

    window.addEventListener("open-edit-prompt", handler);
    return () => window.removeEventListener("open-edit-prompt", handler);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setCatLoading(true);
        const data = await fetchCategories();
        if (!cancelled) setCategories(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setCategories([]);
      } finally {
        if (!cancelled) setCatLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!open || !prompt) return null;

  return (
    <EditPromptModal
      open={open}
      onClose={() => setOpen(false)}
      prompt={prompt}
      categories={categories}
      catLoading={catLoading}
    />
  );
}

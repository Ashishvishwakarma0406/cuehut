"use client";

import { useEffect, useRef } from "react";

export default function ProtectedPromptContent({ content }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const block = (e) => e.preventDefault();

    el.addEventListener("copy", block);
    el.addEventListener("cut", block);
    el.addEventListener("paste", block);
    el.addEventListener("contextmenu", block);
    el.addEventListener("dragstart", block);

    return () => {
      el.removeEventListener("copy", block);
      el.removeEventListener("cut", block);
      el.removeEventListener("paste", block);
      el.removeEventListener("contextmenu", block);
      el.removeEventListener("dragstart", block);
    };
  }, []);

  return (
    <article
      ref={ref}
      className="bg-[#1a1828] border border-[#2a273b] rounded-2xl p-6
        text-gray-200 whitespace-pre-wrap leading-relaxed
        select-none"
    >
      {content}
    </article>
  );
}

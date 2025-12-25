"use client";

import LikeButton from "./LikeButton";
import CopyButton from "./CopyButton";
import ShareMenu from "./ShareMenu";
import { useRouter } from "next/navigation";

export default function PromptActions({ prompt, isOwner }) {
  const router = useRouter();

  const handleDelete = async () => {
    const confirmed = window.confirm(
      "This will permanently delete this prompt and all associated media. This action cannot be undone. Continue?"
    );

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Delete failed");
      }

      // Redirect after successful delete
      router.push("/myprompt");
      router.refresh();
    } catch (err) {
      alert(err.message || "Failed to delete prompt");
    }
  };

  return (
    <nav className="flex flex-wrap gap-3 mt-6">
      <LikeButton
        promptId={prompt.id}
        initialCount={prompt.likesCount}
        visibility={prompt.visibility}
        isOwner={isOwner}
      />

      <CopyButton text={prompt.promptContent} />

      <ShareMenu title={prompt.title} />

      {isOwner && (
        <>
          <button
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("open-edit-prompt", { detail: prompt })
              )
            }
            className="px-3 py-1.5 rounded-lg bg-blue-600"
          >
            Edit
          </button>

          <button
            onClick={handleDelete}
            className="px-3 py-1.5 rounded-lg bg-red-600"
          >
            Delete
          </button>
        </>
      )}
    </nav>
  );
}

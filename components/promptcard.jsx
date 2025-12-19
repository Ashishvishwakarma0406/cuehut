// components/PromptCard.jsx
"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  Globe,
  Lock,
  User,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import LikeButton from "@/components/LikeButton";
import ShareMenu from "@/components/ShareMenu";

/**
 * PromptCard
 *
 * Props:
 *  - id, title, category, visibility, promptSnippet, fullPrompt, imageUrl
 *  - authorName, authorImageUrl
 *  - likes, showLikeCount
 *  - onUpdate (optional) -> function to call when owner wants to edit
 *  - onDelete (optional) -> function to call when owner wants to delete
 *  - onDetails (optional)
 *  - isOwner (optional boolean) - whether the current user owns this prompt
 */
const PromptCard = ({
  id,
  title,
  category,
  visibility = "private",
  promptSnippet,
  fullPrompt,
  imageUrl,
  authorName,
  authorImageUrl,
  likes = 0,
  onUpdate,
  onDelete,
  onDetails,
  isOwner = false,
}) => {
  const VisibilityIcon = visibility === "public" ? Globe : Lock;
  const fallbackImage = "/images/preview.png";

  // Normalize the incoming image so empty strings/arrays still show the placeholder
  const resolvedImage = (() => {
    if (!imageUrl) return fallbackImage;
  
    const url = Array.isArray(imageUrl) ? imageUrl[0] : imageUrl;
  
    if (
      typeof url !== "string" ||
      url.trim() === "" ||
      url.includes("placehold.co")
    ) {
      return fallbackImage;
    }
  
    return url;
  })();
  

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullPrompt || promptSnippet || "");
    } catch {
      // ignore
    }
  };

  // dropdown menu
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    const onDocClick = (e) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // construct share url (best-effort; window may be undefined in SSR)
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/public-prompts?prompt=${encodeURIComponent(id)}`
      : "";

  // Show kebab if the card belongs to the user OR if handlers were provided.
  const shouldShowKebab = Boolean(isOwner || onUpdate || onDelete);

  return (
    <article className="flex flex-col bg-[#1a1828] rounded-2xl border border-[#2a273b] overflow-hidden transition-all duration-300 ease-in-out hover:shadow-2xl hover:shadow-[#8B5CF6]/10 hover:-translate-y-1">
      {/* Image */}
      <div className="relative">
        <img
          src={resolvedImage || fallbackImage}
          alt={`${title || "Prompt"} preview`}
          className="w-full h-56 object-cover"
        />
        <span
          className={`absolute top-4 left-4 inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${visibility === "public" ? "bg-blue-600/90 text-white" : "bg-[#24223A]/90 text-gray-300"
            }`}
        >
          <VisibilityIcon className="w-3.5 h-3.5 mr-1.5" />
          {visibility === "public" ? "Public" : "Private"}
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-grow p-5">
        {/* Category*/}
        <div className="flex justify-between items-center mb-2">
          <span className="inline-block bg-[#24223A] text-[#8B5CF6] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            {category || "General"}
          </span>
        </div>

        {/* Title */}
        <h3
          className="text-xl font-bold text-white mb-2 truncate hover:text-[#8B5CF6] transition-colors cursor-pointer"
          title={title}
        >
          {title || "Untitled Prompt"}
        </h3>

        {/* Snippet */}
        <p className="text-gray-400 text-sm mb-4 line-clamp-2 h-[40px] flex-grow">
          {promptSnippet || "No prompt content provided."}
        </p>

        {/* Author + actions (kebab) */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center">
            {authorImageUrl ? (
              <img
                src={authorImageUrl}
                alt={authorName}
                className="w-8 h-8 rounded-full mr-3 border-2 border-[#3e3b4a]"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "";
                }}
              />
            ) : (
              <span className="flex items-center justify-center w-8 h-8 rounded-full mr-3 bg-[#24223A] border-2 border-[#3e3b4a]">
                <User className="w-4 h-4 text-[#8B5CF6]" />
              </span>
            )}
            <span className="text-sm font-medium text-gray-300">
              {authorName || "Anonymous"}
            </span>
          </div>

          <div className="relative" ref={menuRef}>
            {shouldShowKebab ? (
              <>
                <button
                  type="button"
                  onClick={() => setOpen((v) => !v)}
                  className="p-2 rounded-lg border border-[#3e3b4a] text-gray-300 hover:text-white hover:border-[#8B5CF6] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-label="More actions"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {open && (
                  <div className="absolute right-0 mt-2 w-44 rounded-xl border border-[#3e3b4a] bg-[#1f1b30] shadow-lg z-20">
                    {/* Update action: shown for owners; disabled when no handler */}
                    <button
                      role="menuitem"
                      onClick={() => {
                        if (!onUpdate) return;
                        setOpen(false);
                        onUpdate();
                      }}
                      disabled={!onUpdate}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg ${onUpdate ? "text-gray-200 hover:bg-[#2a253f]" : "text-gray-500 cursor-not-allowed bg-transparent"}`}
                      aria-disabled={!onUpdate}
                      title={onUpdate ? "Update prompt" : "Update unavailable"}
                    >
                      <Pencil className={`w-4 h-4 ${onUpdate ? "text-[#8B5CF6]" : "text-gray-400"}`} />
                      Update
                    </button>

                    {/* Delete action: shown for owners; disabled when no handler */}
                    <button
                      role="menuitem"
                      onClick={() => {
                        if (!onDelete) return;
                        setOpen(false);
                        onDelete();
                      }}
                      disabled={!onDelete}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg ${onDelete ? "text-red-300 hover:bg-[#2a253f]" : "text-gray-500 cursor-not-allowed bg-transparent"}`}
                      aria-disabled={!onDelete}
                      title={onDelete ? "Delete prompt" : "Delete unavailable"}
                    >
                      <Trash2 className={`w-4 h-4 ${onDelete ? "text-red-400" : "text-gray-400"}`} />
                      Delete
                    </button>
                  </div>
                )}
              </>
            ) : null}
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center space-x-3 pt-4 border-t border-[#2a273b] mt-auto">
          {visibility === "public" ? (
            <>
              <div className="flex-1">
                <ShareMenu title={title || "Prompt"} url={shareUrl} />
              </div>

              <button
                onClick={() => typeof onDetails === "function" && onDetails()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-300 bg-transparent border border-[#3e3b4a] rounded-lg hover:border-[#8B5CF6] hover:text-[#8B5CF6] transition-colors focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                title="Details"
              >
                <ExternalLink className="w-4 h-4" />
                Details
              </button>

              <div className="flex-1 flex justify-end">
                <LikeButton promptId={id} initialCount={likes ?? 0} />
              </div>
            </>
          ) : (
            <div className="w-full">
              <button
                onClick={() => typeof onDetails === "function" && onDetails()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-300 bg-transparent border border-[#3e3b4a] rounded-lg hover:border-[#8B5CF6] hover:text-[#8B5CF6] transition-colors focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
                title="Details"
              >
                <ExternalLink className="w-4 h-4" />
                Details
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default PromptCard;

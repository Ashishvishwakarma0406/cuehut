// components/PromptCard.jsx
"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Globe,
  Lock,
  User,
  Heart,
} from "lucide-react";
import { getMediaUrl } from "@/lib/media-url";


const PromptCard = ({
  id,
  href,
  title,
  category,
  visibility = "private",
  promptSnippet,
  fullPrompt,
  imageUrl,
  authorName,
  likes = 0,
  onUpdate,
  onDelete,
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

    // Get direct GCS URL (images are pre-optimized at upload time)
    return getMediaUrl(url);
  })();



  return (
    <Link href={href}>
      <article className="flex flex-col bg-[#1a1828] rounded-2xl border border-[#2a273b] overflow-hidden transition-all duration-300 ease-in-out hover:shadow-2xl hover:shadow-[#8B5CF6]/10 hover:-translate-y-1 active:scale-95 active:shadow-inner active:translate-y-0.5">
        {/* Image - with caching hints for mobile bfcache */}
        <div className="relative">
          <img
            src={resolvedImage || fallbackImage}
            alt={`${title || "Prompt"} preview`}
            className="w-full h-56 object-cover"
            loading="lazy"
            decoding="async"
            fetchPriority="low"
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

          {/* Author */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center">
              <span className="flex items-center justify-center w-8 h-8 rounded-full mr-3 bg-[#24223A] border-2 border-[#3e3b4a]">
                <User className="w-4 h-4 text-[#8B5CF6]" />
              </span>
              <span className="text-sm font-medium text-gray-300">
                {authorName || "Anonymous"}
              </span>
            </div>
            <div className="flex items-center">
              <span className="flex items-center gap-1 text-sm font-medium text-gray-300">
                {likes} <Heart className="w-4 h-4 text-pink-600" />
              </span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default PromptCard;

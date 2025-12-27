// app/prompt/[slug]/page.jsx
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import LikeButton from "@/components/LikeButton";
import ShareMenu from "@/components/ShareMenu";
import CopyButton from "@/components/CopyButton";
import ProtectedPromptContent from "@/components/ProtectedPromptContent";
import { getOptimizedMediaUrl } from "@/lib/media-url";
import { extractShortId } from "@/lib/slug";





/* -----------------------------
   SEO Metadata
------------------------------ */
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const shortId = extractShortId(slug);

  if (!shortId) return {};

  const prompt = await prisma.prompt.findFirst({
    where: {
      shortId,
      visibility: "public",
      isDeleted: false,
    },
    select: {
      title: true,
      promptContent: true,
      media: true,
    },
  });

  if (!prompt) return {};

  return {
    title: `${prompt.title} | Cuehut AI Prompt`,
    description: prompt.promptContent.slice(0, 160),
    openGraph: {
      title: prompt.title,
      description: prompt.promptContent.slice(0, 160),
      images: Array.isArray(prompt.media) && prompt.media.length
        ? [{ url: prompt.media[0] }]
        : undefined,
      type: "article",
    },
  };
}

/* -----------------------------
   Page
------------------------------ */
export default async function PromptPage({ params }) {
  const { slug } = await params;
  const shortId = extractShortId(slug);

  console.log("[PromptPage] slug:", slug);
  console.log("[PromptPage] extracted shortId:", shortId);

  if (!shortId) notFound();

  const prompt = await prisma.prompt.findFirst({
    where: {
      shortId,
      visibility: "public",
      isDeleted: false,
    },
    include: {
      owner: { select: { name: true, username: true } },
    },
  });

  console.log("[PromptPage] prompt found:", prompt ? "YES" : "NO");
  if (!prompt) {
    // Try to find without visibility filter to debug
    const anyPrompt = await prisma.prompt.findFirst({
      where: { shortId },
      select: { id: true, visibility: true, isDeleted: true },
    });
    console.log("[PromptPage] prompt with shortId exists?", anyPrompt);
  }

  if (!prompt) notFound();

  const shareUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/prompt/${slug}`;



  return (
    <div className="min-h-screen bg-[#0f0f17] text-white py-8 px-4 sm:px-8 lg:px-16">
      <main className="max-w-3xl mx-auto px-4 py-10">
        {/* Title */}
        <h1 className="text-3xl font-bold text-white mb-4">
          {prompt.title}
        </h1>

        {/* Meta */}
        <div className="text-sm text-gray-400 mb-6">
          {prompt.category} · by {prompt.owner?.username || "Anonymous"}
        </div>

        {/* Media */}
        {Array.isArray(prompt.media) && prompt.media.length > 0 && (
          <div className="space-y-4 mb-6">
            {prompt.media.map((url) => (
              <img
                key={url}
                src={getOptimizedMediaUrl(url, { width: 1200 })}
                alt={prompt.title}
                loading="lazy"
                decoding="async"
                className="rounded-xl border border-[#2a273b]"
              />
            ))}
          </div>
        )}

        {/* Prompt Content */}
        <ProtectedPromptContent content={prompt.promptContent} />



        {/* Actions */}
        <nav className="flex flex-wrap items-center gap-3 mt-6">
          <LikeButton
            promptId={prompt.id}
            initialCount={prompt.likesCount}
            requireAuth
          />

          <CopyButton text={prompt.promptContent} />

          <ShareMenu title={prompt.title} />
        </nav>

      </main>
    </div>
  );
}

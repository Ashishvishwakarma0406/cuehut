// app/myprompt/[id]/page.jsx
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import PromptActions from "@/components/PromptActions";
import ProtectedPromptContent from "@/components/ProtectedPromptContent";
import { getOptimizedMediaUrl } from "@/lib/cloudinary-url";

export default async function MyPromptDetailPage({ params }) {
  const { id } = await params;


  // Auth check
  const { getUserIdFromRequest } = await import("@/lib/apiHelpers");
  const userId = await getUserIdFromRequest();

  if (!userId) {
    redirect("/user/login");
  }

  // Fetch prompt
  const prompt = await prisma.prompt.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, username: true } },
    },
  });

  if (!prompt) notFound();


  // Visibility enforcement
  if (prompt.visibility === "private" && prompt.ownerId !== userId) {
    notFound();
  }

  const isOwner = prompt.ownerId === userId;

  return (
    <div className="min-h-screen bg-[#0f0f17] text-white py-8 px-4">
      <main className="max-w-3xl mx-auto py-10">

        {/* Title */}
        <h1 className="text-3xl font-bold mb-2">{prompt.title}</h1>

        {/* Meta */}
        <div className="text-sm text-gray-400 mb-6">
          {prompt.category} · by {prompt.owner.username}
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
        <PromptActions
          prompt={prompt}
          isOwner={isOwner}
        />
      </main>
    </div>
  );
}

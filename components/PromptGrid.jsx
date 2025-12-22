// app/components/PromptGrid.jsx
import PromptCard from "./PromptCard";

export default function PromptGrid({ items = [], onEdit, onDelete, currentUserId }) {
  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((p) => {
        const ownerId = p.owner?.id ?? p.owner?._id ?? p.owner;
        const isOwner = Boolean(currentUserId && ownerId && String(ownerId) === String(currentUserId));

        return (
          <PromptCard
            key={p.id}
            shortId={p.shortId}
            id={p.id}
            title={p.title}
            category={p.category}
            visibility={p.visibility}
            promptSnippet={p.promptContent?.slice(0, 100)}
            imageUrl={p.media?.[0] || null}
            authorName={p.owner?.username || p.owner?.name}
            likes={p.likesCount}
            showLikeCount={false}
            onUpdate={onEdit ? () => onEdit(p) : undefined}
            onDelete={onDelete ? () => onDelete(p.id) : undefined}
            isOwner={isOwner}
          />
        );
      })}
    </section>
  );
}

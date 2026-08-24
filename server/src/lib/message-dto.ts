import type { Message, Reaction } from '@prisma/client';

export type MessageWithReactions = Message & { reactions: Reaction[] };

export function toMessageDto(m: MessageWithReactions, viewerId: string | null) {
  const counts: Record<string, number> = {};
  let myReaction: string | null = null;
  for (const r of m.reactions) {
    counts[r.emoji] = (counts[r.emoji] ?? 0) + 1;
    if (viewerId && r.userId === viewerId) myReaction = r.emoji;
  }
  return {
    id: m.id,
    starId: m.starId,
    author: m.author,
    content: m.content,
    isPublic: m.isPublic,
    reactionCounts: counts,
    myReaction,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

const API_BASE = import.meta.env.VITE_API_URL || '';

export interface Article {
  _id: string;
  title: string;
  quickSummary: string | null;
  detailedSummary: string | null;
  whyItMatters: string | null;
  authorName: string | null;
  publisherName: string;
  publisherLogo: string | null;
  coverImage: string | null;
  datePosted: string;
  category: string;
  sourceUrl: string;
  originalContent: string | null;
}

export async function fetchArticles(): Promise<Article[]> {
  const res = await fetch(`${API_BASE}/articles?limit=20`);
  if (!res.ok) throw new Error('Failed to fetch articles');
  const data = await res.json();
  return data.articles;
}

export async function fetchArticle(id: string): Promise<Article> {
  const res = await fetch(`${API_BASE}/articles/${id}`);
  if (!res.ok) throw new Error('Failed to fetch article');
  return res.json();
}

export async function getOrCreateChat(
  sessionId: string,
  articleId: string,
  articleTitle: string
) {
  const params = new URLSearchParams({ articleId, articleTitle });
  const res = await fetch(`${API_BASE}/chats/${sessionId}?${params}`);
  if (!res.ok) throw new Error('Failed to create chat session');
  return res.json();
}

export async function sendChatMessage(
  sessionId: string,
  text: string
): Promise<{ aiReply: string }> {
  const res = await fetch(`${API_BASE}/chats/${sessionId}/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error('Failed to send message');
  return res.json();
}

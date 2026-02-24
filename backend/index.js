import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import axios from 'axios';
import { GoogleGenAI } from '@google/genai';
import Article from './models/Article.js';
import Chat    from './models/Chat.js';

const app = express();
app.use(cors());
app.use(express.json());

const NEWS_API_KEY = process.env.NEWS_API_KEY;
const NEWS_API_BASE = 'https://newsapi.org/v2';
const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// ─── MongoDB Connection ────────────────────────────────────────────────────────
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch((err) => console.error('❌ MongoDB connection error:', err.message));

mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'));

// ─── Health Check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// NEWS API ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// GET /news/everything?q=Apple&sortBy=popularity&from=2026-02-23
app.get('/news/everything', async (req, res) => {
  try {
    const { q = 'Apple', sortBy = 'popularity', from, to, sources, language = 'en', pageSize = 10, page = 1 } = req.query;
    const today = new Date().toISOString().split('T')[0];
    const params = { apiKey: NEWS_API_KEY, q, sortBy, from: from || today, language, pageSize, page };
    if (to) params.to = to;
    if (sources) params.sources = sources;

    const response = await axios.get(`${NEWS_API_BASE}/everything`, { params });
    res.json({ endpoint: '/everything', query: q, sortBy, totalResults: response.data.totalResults, articles: response.data.articles });
  } catch (err) {
    res.status(err.response?.status || 500).json({ error: err.response?.data?.message || err.message });
  }
});

// GET /news/top-headlines?country=us&category=technology  OR  ?sources=bbc-news
app.get('/news/top-headlines', async (req, res) => {
  try {
    const { country = 'us', category, sources, q, pageSize = 10, page = 1 } = req.query;
    const params = { apiKey: NEWS_API_KEY, pageSize, page };
    if (sources) { params.sources = sources; } else { params.country = country; if (category) params.category = category; }
    if (q) params.q = q;

    const response = await axios.get(`${NEWS_API_BASE}/top-headlines`, { params });
    res.json({ endpoint: '/top-headlines', totalResults: response.data.totalResults, articles: response.data.articles });
  } catch (err) {
    res.status(err.response?.status || 500).json({ error: err.response?.data?.message || err.message });
  }
});

// GET /news/sources?category=technology&country=us
app.get('/news/sources', async (req, res) => {
  try {
    const { category, language, country } = req.query;
    const params = { apiKey: NEWS_API_KEY };
    if (category) params.category = category;
    if (language) params.language = language;
    if (country)  params.country  = country;

    const response = await axios.get(`${NEWS_API_BASE}/top-headlines/sources`, { params });
    res.json({ sources: response.data.sources });
  } catch (err) {
    res.status(err.response?.status || 500).json({ error: err.response?.data?.message || err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// FETCH & PROCESS NEWS (News API → Gemini AI → MongoDB)
// ═══════════════════════════════════════════════════════════════════════════════

const TECH_SOURCES = [
  'techcrunch', 'the-verge', 'wired', 'ars-technica',
  'engadget', 'the-next-web', 'hacker-news', 'techradar',
].join(',');

app.post('/fetch-and-process-news', async (req, res) => {
  try {
    const newsResponse = await axios.get(`${NEWS_API_BASE}/everything`, {
      params: {
        apiKey: NEWS_API_KEY,
        sources: TECH_SOURCES,
        sortBy: 'publishedAt',
        pageSize: 50,
        language: 'en',
      },
    });

    const rawArticles = (newsResponse.data.articles || []).filter(
      (a) => a.title && a.title !== '[Removed]' && a.url
    );

    if (rawArticles.length === 0) {
      return res.status(404).json({ error: 'No articles returned from News API' });
    }

    const articleList = rawArticles
      .map(
        (a, i) =>
          `[${i}] Title: ${a.title}\nSource: ${a.source.name}\nDescription: ${a.description || 'N/A'}\nContent snippet: ${(a.content || '').substring(0, 300)}`
      )
      .join('\n\n');

    const selectionPrompt = `You are a senior tech news editor curating content for an AI & technology news platform.

From the following ${rawArticles.length} articles from top tech publishers, select exactly 10 that are the most important, newsworthy, and relevant for an audience interested in AI and technology.

For each selected article, provide:
1. "index": The [number] from the article list (integer)
2. "quickSummary": A compelling 1-2 sentence summary for a news card (max 150 characters)
3. "detailedSummary": A comprehensive 2-3 paragraph summary that thoroughly explains the article. Write it as if you're a journalist summarizing the story for readers who won't read the original. Include key facts, quotes if relevant, and context.
4. "whyItMatters": A concise explanation of why this news is significant (1-2 sentences)
5. "category": Exactly one of: "AI", "Technology", "Startups", "Funding", "Machine Learning"

Selection priorities:
- AI and machine learning breakthroughs
- Major tech company product launches or announcements
- Significant industry trends or shifts
- Important funding rounds or acquisitions
- Regulatory or policy developments in tech

Return ONLY a valid JSON array of exactly 10 objects. No markdown formatting, no code fences, no explanation — just the raw JSON array.

ARTICLES:
${articleList}`;

    const aiResult = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: selectionPrompt,
    });

    let responseText = aiResult.text.trim();
    if (responseText.startsWith('```')) {
      responseText = responseText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    const selectedArticles = JSON.parse(responseText);

    const savedArticles = [];
    for (const selected of selectedArticles) {
      const raw = rawArticles[selected.index];
      if (!raw) continue;

      const domain = (() => {
        try { return new URL(raw.url).hostname; }
        catch { return 'news.com'; }
      })();

      const articleData = {
        title: raw.title,
        coverImage: raw.urlToImage || null,
        publisherName: raw.source.name,
        publisherLogo: `https://www.google.com/s2/favicons?domain=${domain}&sz=48`,
        authorName: raw.author || null,
        datePosted: new Date(raw.publishedAt),
        quickSummary: selected.quickSummary,
        detailedSummary: selected.detailedSummary,
        whyItMatters: selected.whyItMatters,
        sourceUrl: raw.url,
        originalContent: [raw.title, raw.description, raw.content].filter(Boolean).join('\n\n'),
        category: selected.category,
      };

      try {
        const saved = await Article.create(articleData);
        savedArticles.push(saved);
      } catch (err) {
        if (err.code === 11000) {
          console.log(`⏭ Skipping duplicate: ${raw.title}`);
          continue;
        }
        console.error(`❌ Error saving "${raw.title}":`, err.message);
      }
    }

    res.json({
      message: `Fetched ${rawArticles.length} articles, selected ${selectedArticles.length}, saved ${savedArticles.length} new articles`,
      articles: savedArticles,
    });
  } catch (err) {
    console.error('Fetch-and-process error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// ARTICLES COLLECTION ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// GET /articles?category=AI&page=1&limit=20
app.get('/articles', async (req, res) => {
  try {
    const { category, page = 1, limit = 20 } = req.query;
    const filter = category ? { category } : {};
    const articles = await Article.find(filter)
      .sort({ datePosted: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Article.countDocuments(filter);
    res.json({ total, page: Number(page), limit: Number(limit), articles });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /articles/:id
app.get('/articles/:id', async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ error: 'Article not found' });
    res.json(article);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /articles
app.post('/articles', async (req, res) => {
  try {
    const article = await Article.create(req.body);
    res.status(201).json({ message: 'Article saved', article });
  } catch (err) {
    const status = err.code === 11000 ? 409 : 400;
    res.status(status).json({ error: err.message });
  }
});

// PUT /articles/:id  — update AI fields (quickSummary, detailedSummary, whyItMatters)
app.put('/articles/:id', async (req, res) => {
  try {
    const article = await Article.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!article) return res.status(404).json({ error: 'Article not found' });
    res.json(article);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /articles/:id
app.delete('/articles/:id', async (req, res) => {
  try {
    const article = await Article.findByIdAndDelete(req.params.id);
    if (!article) return res.status(404).json({ error: 'Article not found' });
    res.json({ message: 'Article deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// CHAT COLLECTION ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// GET /chats/:sessionId  — get or create a chat session
app.get('/chats/:sessionId', async (req, res) => {
  try {
    const { articleId, articleTitle } = req.query;
    const chat = await Chat.findOrCreateSession(req.params.sessionId, articleId || null, articleTitle || null);
    res.json(chat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /chats/:sessionId/message  — add a message and get AI reply
app.post('/chats/:sessionId/message', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'text is required' });

    const chat = await Chat.findOne({ sessionId: req.params.sessionId }).sort({ createdAt: -1 });
    if (!chat) return res.status(404).json({ error: 'Session not found. GET /chats/:sessionId first.' });

    await chat.addMessage({ id: `user-${Date.now()}`, text, isUser: true });

    // Auto-load article context from database
    let articleContext = '';
    if (chat.articleId) {
      const article = await Article.findById(chat.articleId);
      if (article) {
        articleContext = [
          `Title: ${article.title}`,
          `Publisher: ${article.publisherName}`,
          article.detailedSummary && `Summary: ${article.detailedSummary}`,
          article.originalContent && `Original Content: ${article.originalContent}`,
          article.whyItMatters && `Why It Matters: ${article.whyItMatters}`,
        ].filter(Boolean).join('\n');
      }
    }

    const recentMessages = chat.messages
      .slice(-10)
      .map((m) => `${m.isUser ? 'User' : 'Assistant'}: ${m.text}`)
      .join('\n');

    const prompt = articleContext
      ? `You are an AI news assistant helping a reader deeply explore a specific article. Use the article context to give informed, insightful answers. Keep responses concise but thorough.

ARTICLE CONTEXT:
${articleContext}

CONVERSATION HISTORY:
${recentMessages}

User's latest question: ${text}`
      : `You are a helpful news assistant.\n\nUser question: ${text}`;

    const result = await genAI.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
    const aiReply = result.text;

    await chat.addMessage({ id: `ai-${Date.now()}`, text: aiReply, isUser: false });

    res.json({ userMessage: text, aiReply, sessionId: req.params.sessionId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /chats/:sessionId/history  — full message history
app.get('/chats/:sessionId/history', async (req, res) => {
  try {
    const history = await Chat.getSessionHistory(req.params.sessionId);
    res.json({ sessionId: req.params.sessionId, sessions: history.length, history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// AI ROUTES
// ═══════════════════════════════════════════════════════════════════════════════

// POST /ai/summarize  body: { text: "..." }
app.post('/ai/summarize', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'text is required' });

    const result = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Summarize the following news article in 3 concise bullet points:\n\n${text}`,
    });
    res.json({ summary: result.text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /ai/chat  body: { message: "..." }
app.post('/ai/chat', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'message is required' });

    const result = await genAI.models.generateContent({ model: 'gemini-2.5-flash', contents: message });
    res.json({ response: result.text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 Server running at http://localhost:${PORT}\n`);
  console.log('  NEWS API');
  console.log('  GET  /news/everything          ?q=Apple&sortBy=popularity');
  console.log('  GET  /news/top-headlines        ?country=us  or  ?sources=bbc-news');
  console.log('  GET  /news/sources              ?category=technology');
  console.log('\n  ARTICLES (MongoDB)');
  console.log('  GET  /articles                  ?category=AI&page=1&limit=20');
  console.log('  GET  /articles/:id');
  console.log('  POST /articles');
  console.log('  PUT  /articles/:id');
  console.log('  DEL  /articles/:id');
  console.log('\n  CHATS (MongoDB)');
  console.log('  GET  /chats/:sessionId           create or resume session');
  console.log('  POST /chats/:sessionId/message   send message, get AI reply');
  console.log('  GET  /chats/:sessionId/history   full conversation history');
  console.log('\n  AI (Gemini 2.5 Flash)');
  console.log('  POST /ai/summarize');
  console.log('  POST /ai/chat');
  console.log('  GET  /health\n');
});

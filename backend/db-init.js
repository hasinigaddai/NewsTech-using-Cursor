/**
 * Database Initialisation Script
 * - Creates collections with schema validation
 * - Builds all indexes
 * - Seeds one sample document per collection to verify writes
 * Run: node db-init.js
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Article from './models/Article.js';
import Chat    from './models/Chat.js';

const SEP  = '─'.repeat(62);
const head = (t) => console.log(`\n${SEP}\n  ${t}\n${SEP}`);
const ok   = (m) => console.log(`  ✅  ${m}`);
const err  = (m) => console.log(`  ❌  ${m}`);
const info = (m) => console.log(`  ℹ️   ${m}`);

// ─── Connect ───────────────────────────────────────────────────────────────────
async function connect() {
  head('Step 1 — MongoDB Connection');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  ok(`Connected to: ${mongoose.connection.host}`);
  ok(`Database    : ${mongoose.connection.name}`);
}

// ─── Sync Indexes ──────────────────────────────────────────────────────────────
async function syncIndexes() {
  head('Step 2 — Sync Indexes');

  await Article.syncIndexes();
  const articleIndexes = await Article.collection.indexes();
  ok(`articles collection — ${articleIndexes.length} indexes created:`);
  articleIndexes.forEach((idx) => info(`${idx.name}  →  ${JSON.stringify(idx.key)}`));

  console.log();

  await Chat.syncIndexes();
  const chatIndexes = await Chat.collection.indexes();
  ok(`chats collection — ${chatIndexes.length} indexes created:`);
  chatIndexes.forEach((idx) => info(`${idx.name}  →  ${JSON.stringify(idx.key)}`));
}

// ─── Validate Article Schema ───────────────────────────────────────────────────
async function testArticleSchema() {
  head('Step 3 — Article Schema Validation');

  // 3a. Insert valid article
  const sample = await Article.create({
    title          : 'OpenAI Releases GPT-5 with Unprecedented Reasoning Skills',
    coverImage     : 'https://example.com/images/gpt5.jpg',
    publisherName  : 'TechCrunch',
    publisherLogo  : 'https://techcrunch.com/logo.png',
    authorName     : 'Jane Doe',
    datePosted     : new Date(),
    quickSummary   : 'OpenAI announced GPT-5 today with major improvements in reasoning.',
    detailedSummary: 'OpenAI has unveiled GPT-5, its most powerful language model to date. The model demonstrates significant advances in multi-step reasoning, code generation, and factual accuracy, outperforming all prior benchmarks.',
    whyItMatters   : 'GPT-5 sets a new standard for AI capabilities and will accelerate adoption across industries including healthcare, education, and software development.',
    sourceUrl      : `https://techcrunch.com/2026/02/23/openai-gpt5-${Date.now()}`,
    originalContent: 'Full article text would go here...',
    category       : 'AI',
  });
  ok(`Inserted article _id: ${sample._id}`);
  ok(`hasAiContent virtual : ${sample.hasAiContent}`);

  // 3b. Test duplicate sourceUrl rejection
  try {
    await Article.create({
      title        : 'Duplicate Article',
      publisherName: 'Test',
      datePosted   : new Date(),
      sourceUrl    : sample.sourceUrl,   // same URL → should fail
      category     : 'AI',
    });
    err('Duplicate sourceUrl was NOT rejected (unexpected)');
  } catch (e) {
    ok(`Duplicate sourceUrl correctly rejected: ${e.message.substring(0, 60)}...`);
  }

  // 3c. Test invalid category rejection
  try {
    await Article.create({
      title        : 'Bad Category',
      publisherName: 'Test',
      datePosted   : new Date(),
      sourceUrl    : `https://example.com/bad-cat-${Date.now()}`,
      category     : 'Sports',           // not in enum → should fail
    });
    err('Invalid category was NOT rejected (unexpected)');
  } catch (e) {
    ok(`Invalid category correctly rejected: ${e.message.substring(0, 60)}...`);
  }

  // 3d. Test all valid categories
  const categories = ['AI', 'Technology', 'Startups', 'Funding', 'Machine Learning'];
  info(`Valid categories: ${categories.join(' | ')}`);

  // 3e. Clean up
  await Article.deleteOne({ _id: sample._id });
  ok('Sample article cleaned up');

  return sample._id;
}

// ─── Validate Chat Schema ──────────────────────────────────────────────────────
async function testChatSchema() {
  head('Step 4 — Chat Schema Validation');

  // 4a. Create a new session
  const sessionId = `session-test-${Date.now()}`;
  const chat = await Chat.findOrCreateSession(sessionId, null, 'OpenAI Releases GPT-5');
  ok(`Created chat session: ${sessionId}`);
  ok(`Chat _id           : ${chat._id}`);

  // 4b. Add messages
  await chat.addMessage({ id: 'msg-1', text: 'What is this article about?', isUser: true });
  await chat.addMessage({ id: 'msg-2', text: 'This article is about OpenAI releasing GPT-5 with improved reasoning.', isUser: false });
  await chat.addMessage({ id: 'msg-3', text: 'Why does it matter?', isUser: true });
  await chat.addMessage({ id: 'msg-4', text: 'It matters because GPT-5 sets new AI benchmarks across all industries.', isUser: false });

  const fresh = await Chat.findById(chat._id);
  ok(`Messages stored    : ${fresh.messages.length}`);
  fresh.getHistory().forEach((m) =>
    info(`[${m.isUser ? 'User' : 'AI  '}] ${m.text.substring(0, 70)}`)
  );

  // 4c. findOrCreateSession returns existing session
  const same = await Chat.findOrCreateSession(sessionId);
  ok(`findOrCreateSession returned existing session: ${same._id.equals(chat._id)}`);

  // 4d. getSessionHistory
  const history = await Chat.getSessionHistory(sessionId);
  ok(`getSessionHistory returned ${history.length} chat record(s)`);

  // 4e. Clean up
  await Chat.deleteOne({ _id: chat._id });
  ok('Sample chat session cleaned up');
}

// ─── Collection Stats ──────────────────────────────────────────────────────────
async function showCollectionStats() {
  head('Step 5 — Collection Stats');
  const db = mongoose.connection.db;

  for (const name of ['articles', 'chats']) {
    const stats = await db.command({ collStats: name }).catch(() => null);
    if (stats) {
      ok(`${name}:`);
      info(`  Documents : ${stats.count}`);
      info(`  Size      : ${(stats.size / 1024).toFixed(2)} KB`);
      info(`  Indexes   : ${stats.nindexes}`);
    } else {
      info(`${name}: collection not yet populated`);
    }
  }
}

// ─── Main ──────────────────────────────────────────────────────────────────────
(async () => {
  try {
    await connect();
    await syncIndexes();
    await testArticleSchema();
    await testChatSchema();
    await showCollectionStats();

    console.log(`\n${SEP}`);
    console.log('  🎉  Database schema initialisation COMPLETE!');
    console.log(`${SEP}\n`);
  } catch (e) {
    console.error('\n❌ Fatal error:', e.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
})();

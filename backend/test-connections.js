/**
 * Connection & API Test Script
 * Run: node test-connections.js
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import axios from 'axios';
import { GoogleGenAI } from '@google/genai';

const NEWS_API_KEY = process.env.NEWS_API_KEY;
const NEWS_API_BASE = 'https://newsapi.org/v2';
const SEPARATOR = '─'.repeat(60);

function header(title) {
  console.log(`\n${SEPARATOR}`);
  console.log(`  ${title}`);
  console.log(SEPARATOR);
}

// ─── 1. MongoDB ────────────────────────────────────────────────────────────────
async function testMongoDB() {
  header('TEST 1: MongoDB Connection');
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    console.log('✅ MongoDB connected!');
    console.log(`   Host    : ${mongoose.connection.host}`);
    console.log(`   DB Name : ${mongoose.connection.name}`);

    // write + read test
    const TestModel = mongoose.model('ConnectionTest', new mongoose.Schema({ ping: String, ts: Date }));
    const doc = await TestModel.create({ ping: 'pong', ts: new Date() });
    console.log(`   Write   : inserted _id = ${doc._id}`);
    const found = await TestModel.findById(doc._id);
    console.log(`   Read    : found ping = "${found.ping}" ✅`);
    await TestModel.deleteOne({ _id: doc._id });
    console.log(`   Delete  : cleaned up ✅`);

    await mongoose.disconnect();
    console.log('   Disconnected cleanly.');
  } catch (err) {
    console.error('❌ MongoDB FAILED:', err.message);
  }
}

// ─── 2. News API /everything ───────────────────────────────────────────────────
async function testNewsEverything() {
  header('TEST 2: News API — /everything (Apple articles, today, sorted by popularity)');
  try {
    const today = new Date().toISOString().split('T')[0];
    const { data } = await axios.get(`${NEWS_API_BASE}/everything`, {
      params: {
        apiKey: NEWS_API_KEY,
        q: 'Apple',
        sortBy: 'popularity',
        from: today,
        language: 'en',
        pageSize: 3,
      },
    });
    console.log(`✅ Status  : ${data.status}`);
    console.log(`   Total   : ${data.totalResults} results`);
    data.articles.forEach((a, i) => {
      console.log(`\n   [${i + 1}] ${a.title}`);
      console.log(`       Source : ${a.source.name}`);
      console.log(`       Date   : ${a.publishedAt}`);
    });
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    console.error('❌ News /everything FAILED:', msg);
  }
}

// ─── 3. News API /top-headlines (US) ──────────────────────────────────────────
async function testTopHeadlinesUS() {
  header('TEST 3: News API — /top-headlines (US, live)');
  try {
    const { data } = await axios.get(`${NEWS_API_BASE}/top-headlines`, {
      params: { apiKey: NEWS_API_KEY, country: 'us', pageSize: 3 },
    });
    console.log(`✅ Status  : ${data.status}`);
    console.log(`   Total   : ${data.totalResults} results`);
    data.articles.forEach((a, i) => {
      console.log(`\n   [${i + 1}] ${a.title}`);
      console.log(`       Source : ${a.source.name}`);
    });
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    console.error('❌ News /top-headlines (US) FAILED:', msg);
  }
}

// ─── 4. News API /top-headlines (BBC News) ────────────────────────────────────
async function testTopHeadlinesBBC() {
  header('TEST 4: News API — /top-headlines (source: bbc-news)');
  try {
    const { data } = await axios.get(`${NEWS_API_BASE}/top-headlines`, {
      params: { apiKey: NEWS_API_KEY, sources: 'bbc-news', pageSize: 3 },
    });
    console.log(`✅ Status  : ${data.status}`);
    console.log(`   Total   : ${data.totalResults} results`);
    data.articles.forEach((a, i) => {
      console.log(`\n   [${i + 1}] ${a.title}`);
      console.log(`       Date   : ${a.publishedAt}`);
    });
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    console.error('❌ News /top-headlines (BBC) FAILED:', msg);
  }
}

// ─── 5. News API /sources ─────────────────────────────────────────────────────
async function testNewsSources() {
  header('TEST 5: News API — /sources (technology, US)');
  try {
    const { data } = await axios.get(`${NEWS_API_BASE}/top-headlines/sources`, {
      params: { apiKey: NEWS_API_KEY, category: 'technology', country: 'us' },
    });
    console.log(`✅ Status  : ${data.status}`);
    console.log(`   Sources : ${data.sources.length} found`);
    data.sources.slice(0, 5).forEach((s) => {
      console.log(`   - ${s.id}  (${s.name})`);
    });
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    console.error('❌ News /sources FAILED:', msg);
  }
}

// ─── 6. Gemini AI ─────────────────────────────────────────────────────────────
async function testGemini() {
  header('TEST 6: Gemini AI (gemini-2.5-flash)');
  try {
    const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const result = await genAI.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'In one sentence, what is the most important tech news topic today?',
    });
    console.log('✅ Gemini responded:');
    console.log(`   "${result.text.trim()}"`);
  } catch (err) {
    console.error('❌ Gemini FAILED:', err.message);
  }
}

// ─── Run All Tests ─────────────────────────────────────────────────────────────
(async () => {
  console.log('\n🔍 Running all connection & API tests...\n');
  await testMongoDB();
  await testNewsEverything();
  await testTopHeadlinesUS();
  await testTopHeadlinesBBC();
  await testNewsSources();
  await testGemini();
  console.log(`\n${SEPARATOR}`);
  console.log('  All tests complete!');
  console.log(SEPARATOR + '\n');
  process.exit(0);
})();

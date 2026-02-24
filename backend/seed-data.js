/**
 * Seed permanent sample data into MongoDB
 * Run: node seed-data.js
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Article from './models/Article.js';
import Chat    from './models/Chat.js';

const SEP  = '─'.repeat(62);
const head = (t) => console.log(`\n${SEP}\n  ${t}\n${SEP}`);
const ok   = (m) => console.log(`  ✅  ${m}`);

await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
console.log('✅ Connected to MongoDB');

// ─── Sample Articles ───────────────────────────────────────────────────────────
head('Seeding Articles');

const articles = [
  {
    title: 'OpenAI Releases GPT-5 with Unprecedented Reasoning Skills',
    coverImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800',
    publisherName: 'TechCrunch',
    publisherLogo: 'https://techcrunch.com/wp-content/uploads/2015/02/cropped-cropped-favicon-gradient.png',
    authorName: 'Sarah Mitchell',
    datePosted: new Date('2026-02-23'),
    quickSummary: 'OpenAI announced GPT-5 today with major improvements in multi-step reasoning, code generation, and factual accuracy.',
    detailedSummary: 'OpenAI has unveiled GPT-5, its most powerful language model to date. The model demonstrates significant advances in multi-step reasoning, code generation, and factual accuracy, outperforming all prior benchmarks. GPT-5 features a 2-million-token context window, native tool use, and real-time web browsing. Enterprise pricing starts at $0.01 per 1K tokens.',
    whyItMatters: 'GPT-5 sets a new standard for AI capabilities and will accelerate adoption across industries including healthcare, education, and software development. Its improved reasoning could make AI assistants genuinely useful for complex professional tasks.',
    sourceUrl: 'https://techcrunch.com/2026/02/23/openai-gpt5-release',
    originalContent: 'OpenAI today announced GPT-5, the latest iteration of its flagship AI model...',
    category: 'AI',
  },
  {
    title: 'Google DeepMind Achieves Breakthrough in Protein Folding Prediction',
    coverImage: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800',
    publisherName: 'The Verge',
    publisherLogo: 'https://cdn.vox-cdn.com/uploads/chorus_asset/file/7395367/favicon-64x64.0.png',
    authorName: 'James Chen',
    datePosted: new Date('2026-02-22'),
    quickSummary: 'DeepMind\'s AlphaFold 4 can now predict protein interactions with 99.2% accuracy.',
    detailedSummary: 'Google DeepMind has released AlphaFold 4, which achieves near-perfect accuracy in predicting how proteins interact with each other, drugs, and other molecules. This represents a quantum leap from AlphaFold 3 and could revolutionize drug discovery timelines from years to months.',
    whyItMatters: 'Drug discovery is a $200B industry. AlphaFold 4 could cut the cost and time of developing new medications by orders of magnitude, directly impacting millions of patients worldwide.',
    sourceUrl: 'https://theverge.com/2026/02/22/deepmind-alphafold4',
    originalContent: 'Google DeepMind today announced AlphaFold 4...',
    category: 'Machine Learning',
  },
  {
    title: 'Stripe Acquires AI Startup for $1.1 Billion',
    coverImage: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800',
    publisherName: 'Bloomberg',
    publisherLogo: 'https://assets.bwbx.io/s3/javelin/public/hub/images/BLK-Logo.svg',
    authorName: 'Rachel Adams',
    datePosted: new Date('2026-02-21'),
    quickSummary: 'Stripe acquires AI fraud detection startup DefenseAI for $1.1B to bolster its payment security.',
    detailedSummary: 'Stripe has acquired DefenseAI, a two-year-old startup specializing in AI-powered fraud detection, for $1.1 billion. The acquisition will integrate DefenseAI\'s real-time transaction analysis into Stripe\'s payment infrastructure, serving millions of businesses globally. DefenseAI\'s 50-person team will join Stripe\'s San Francisco office.',
    whyItMatters: 'Payment fraud costs businesses $40B annually. This acquisition signals that AI-native security is becoming table stakes for fintech, and that well-funded startups can reach billion-dollar exits in under three years.',
    sourceUrl: 'https://bloomberg.com/2026/02/21/stripe-acquires-defenseai',
    originalContent: 'Stripe Inc. has agreed to acquire DefenseAI...',
    category: 'Funding',
  },
  {
    title: 'Apple Vision Pro 2 Launches with Eye-Tracking AI Features',
    coverImage: 'https://images.unsplash.com/photo-1617802690992-15d93263d3a9?w=800',
    publisherName: 'Engadget',
    publisherLogo: 'https://s.yimg.com/os/creatr-uploaded-images/2022-11/64b3a4d0-6c2b-11ed-bf7f-2d6e6f0df3a5',
    authorName: 'Mike Torres',
    datePosted: new Date('2026-02-20'),
    quickSummary: 'Apple launches Vision Pro 2 with 50% lighter design and AI-powered eye-tracking for seamless AR interactions.',
    detailedSummary: 'Apple has unveiled the Vision Pro 2, its second-generation spatial computing headset. The device is 50% lighter than its predecessor, features a new R2 chip, and includes advanced AI-powered eye-tracking that enables hands-free navigation. Priced at $2,499, it undercuts the original by $1,000. Developer SDK includes new spatial AI APIs.',
    whyItMatters: 'The price reduction and weight improvement address the two biggest criticisms of the original. With eye-tracking AI, Apple is betting that gaze-based interaction is the future of computing interfaces.',
    sourceUrl: 'https://engadget.com/2026/02/20/apple-vision-pro-2',
    originalContent: 'Apple today announced the Vision Pro 2...',
    category: 'Technology',
  },
  {
    title: 'Y Combinator Winter 2026: Top 10 AI Startups to Watch',
    coverImage: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=800',
    publisherName: 'Wired',
    publisherLogo: 'https://www.wired.com/verso/static/wired/assets/favicon.ico',
    authorName: 'Lisa Park',
    datePosted: new Date('2026-02-19'),
    quickSummary: 'YC Winter 2026 batch features 10 standout AI startups tackling healthcare, legal tech, and autonomous coding.',
    detailedSummary: 'Y Combinator\'s Winter 2026 batch showcases a strong focus on applied AI. Highlights include MedAssist (AI-powered clinical decision support), LegalMind (contract analysis automation), CodePilot (autonomous software engineering), and AgriSense (precision agriculture using satellite imagery and ML). Combined, the 10 featured startups have raised $47M in pre-seed and seed funding.',
    whyItMatters: 'YC batches often predict industry trends 2-3 years ahead. The heavy AI focus signals that we\'re entering the applied AI era, where startups are solving specific vertical problems rather than building general-purpose models.',
    sourceUrl: 'https://wired.com/2026/02/19/yc-winter-2026-top-ai-startups',
    originalContent: 'Y Combinator kicked off Demo Day for its Winter 2026 batch...',
    category: 'Startups',
  },
];

let insertedCount = 0;
const insertedIds = [];

for (const data of articles) {
  try {
    const doc = await Article.create(data);
    ok(`${doc.category.padEnd(18)} | ${doc.title.substring(0, 55)}...  (_id: ${doc._id})`);
    insertedIds.push(doc._id);
    insertedCount++;
  } catch (e) {
    if (e.code === 11000) {
      ok(`(already exists)   | ${data.title.substring(0, 55)}...`);
      const existing = await Article.findOne({ sourceUrl: data.sourceUrl });
      if (existing) insertedIds.push(existing._id);
    } else {
      console.log(`  ❌ ${data.title.substring(0, 40)}: ${e.message.substring(0, 80)}`);
    }
  }
}
console.log(`\n  Total articles seeded: ${insertedCount}`);

// ─── Sample Chats ──────────────────────────────────────────────────────────────
head('Seeding Chat Sessions');

const chats = [
  {
    sessionId: 'session-gpt5-demo',
    articleId: insertedIds[0],
    articleTitle: articles[0].title,
    messages: [
      { id: 'msg-1', text: 'What is GPT-5 and how is it different from GPT-4?', isUser: true, timestamp: new Date('2026-02-23T10:00:00Z') },
      { id: 'msg-2', text: 'GPT-5 is OpenAI\'s latest language model featuring a 2-million-token context window, native tool use, and significantly improved multi-step reasoning. Compared to GPT-4, it shows major gains in code generation accuracy and factual reliability.', isUser: false, timestamp: new Date('2026-02-23T10:00:05Z') },
      { id: 'msg-3', text: 'What industries will benefit the most?', isUser: true, timestamp: new Date('2026-02-23T10:01:00Z') },
      { id: 'msg-4', text: 'Healthcare, education, and software development are expected to see the biggest impact. In healthcare, GPT-5 could assist with diagnostic reasoning. In education, it enables more personalized tutoring. In software, it can autonomously write and debug complex codebases.', isUser: false, timestamp: new Date('2026-02-23T10:01:08Z') },
    ],
  },
  {
    sessionId: 'session-alphafold-demo',
    articleId: insertedIds[1],
    articleTitle: articles[1].title,
    messages: [
      { id: 'msg-1', text: 'How accurate is AlphaFold 4?', isUser: true, timestamp: new Date('2026-02-22T14:00:00Z') },
      { id: 'msg-2', text: 'AlphaFold 4 achieves 99.2% accuracy in predicting protein-protein interactions, a significant improvement over AlphaFold 3. This near-perfect accuracy makes it reliable enough for pharmaceutical applications.', isUser: false, timestamp: new Date('2026-02-22T14:00:06Z') },
      { id: 'msg-3', text: 'Can this actually speed up drug discovery?', isUser: true, timestamp: new Date('2026-02-22T14:01:00Z') },
      { id: 'msg-4', text: 'Yes, dramatically. Traditional drug discovery takes 10-15 years. AlphaFold 4 could compress the early-stage molecular screening from years to weeks by accurately predicting which drug candidates will bind to target proteins.', isUser: false, timestamp: new Date('2026-02-22T14:01:10Z') },
    ],
  },
  {
    sessionId: 'session-general-news',
    articleId: null,
    articleTitle: null,
    messages: [
      { id: 'msg-1', text: 'What are the biggest tech stories this week?', isUser: true, timestamp: new Date('2026-02-23T09:00:00Z') },
      { id: 'msg-2', text: 'The top tech stories this week include: 1) OpenAI\'s GPT-5 release, 2) DeepMind\'s AlphaFold 4 breakthrough, 3) Stripe\'s $1.1B acquisition of DefenseAI, 4) Apple Vision Pro 2 launch, and 5) Y Combinator\'s top AI startups from the Winter 2026 batch.', isUser: false, timestamp: new Date('2026-02-23T09:00:07Z') },
      { id: 'msg-3', text: 'Which one has the most real-world impact?', isUser: true, timestamp: new Date('2026-02-23T09:01:00Z') },
      { id: 'msg-4', text: 'AlphaFold 4 arguably has the most real-world impact. While GPT-5 is impressive, AlphaFold 4\'s protein folding predictions could directly accelerate life-saving drug discovery and transform the $200B pharmaceutical industry.', isUser: false, timestamp: new Date('2026-02-23T09:01:12Z') },
    ],
  },
];

let chatCount = 0;
for (const data of chats) {
  try {
    const existing = await Chat.findOne({ sessionId: data.sessionId });
    if (existing) {
      ok(`(already exists) | session: ${data.sessionId}`);
    } else {
      const doc = await Chat.create(data);
      ok(`Inserted session: ${doc.sessionId}  |  ${doc.messages.length} messages  (_id: ${doc._id})`);
      chatCount++;
    }
  } catch (e) {
    console.log(`  ❌ ${data.sessionId}: ${e.message.substring(0, 80)}`);
  }
}
console.log(`\n  Total chat sessions seeded: ${chatCount}`);

// ─── Final Counts ──────────────────────────────────────────────────────────────
head('Final Database State');
const articleCount = await Article.countDocuments();
const totalChats   = await Chat.countDocuments();
ok(`articles collection : ${articleCount} documents`);
ok(`chats collection    : ${totalChats} documents`);

await mongoose.disconnect();
console.log(`\n${SEP}\n  🎉  Seeding complete!\n${SEP}\n`);

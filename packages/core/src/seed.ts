import type { LexoraRepositories } from "@lexora/database";
import { LexoraService } from "./index";

const SEED_KEY = "lexora_seeded_v1";

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

/**
 * Seeds a compact, tasteful starter library on first launch only so new users
 * immediately experience how words, collections, sources, and contexts connect.
 */
export async function seedStarterDataIfNeeded(
  repos: LexoraRepositories,
  service: LexoraService,
): Promise<boolean> {
  const alreadySeeded = await repos.metadata.get<boolean>(SEED_KEY);
  if (alreadySeeded) return false;

  const existingWords = await repos.words.getAll();
  const existingCollections = await repos.collections.getAll();
  if (existingWords.length > 0 || existingCollections.length > 0) {
    await repos.metadata.set(SEED_KEY, true);
    return false;
  }

  await service.saveProfile({
    displayName: "Learner",
    bio: "Collecting English words from books, articles, and podcasts — keeping every sentence in context.",
  });

  const colBooks = await service.createCollection({
    title: "Atomic Habits",
    description: "Memorable vocabulary from reading about habits and compounding progress.",
    sourceType: "book",
    color: "#4F46E5",
    tags: ["non-fiction", "habits"],
  });

  const colArticles = await service.createCollection({
    title: "Daily Essays",
    description: "Sharp phrases and verbs discovered in online essays and newsletters.",
    sourceType: "article",
    color: "#0D9488",
    tags: ["reading", "writing"],
  });

  const colPodcasts = await service.createCollection({
    title: "Podcast Gems",
    description: "Conversational idioms and expressions heard while listening.",
    sourceType: "podcast",
    color: "#D97706",
    tags: ["listening", "idioms"],
  });

  const srcBook = await service.createSource({
    title: "Atomic Habits",
    type: "book",
    author: "James Clear",
    description: "Tiny Changes, Remarkable Results",
  });

  const srcEssay = await service.createSource({
    title: "On Doing Great Work",
    type: "article",
    author: "Paul Graham",
    url: "https://paulgraham.com/greatwork.html",
  });

  const srcPodcast = await service.createSource({
    title: "Deep Questions",
    type: "podcast",
    author: "Cal Newport",
  });

  const seedWords = [
    {
      term: "compounding",
      translation: "انباشتی، ترکیبی",
      definition: "Growing progressively by building on previous gains or effects.",
      pronunciation: "/kəmˈpaʊn.dɪŋ/",
      exampleSentence: "The compounding effect of reading ten pages a day is remarkable.",
      learningStatus: "known" as const,
      tags: ["growth", "adjective"],
      collectionIds: [colBooks.id],
      sourceId: srcBook.id,
      originalSentence: "Habits are the compound interest of self-improvement; small gains become compounding advantages over years.",
      pageNumber: 16,
      daysAgo: 5,
    },
    {
      term: "trajectory",
      translation: "مسیر، روند حرکت",
      definition: "The path followed by an object, career, or effort over time.",
      pronunciation: "/trəˈdʒek.tər.i/",
      exampleSentence: "A tiny change in daily routine can alter your long-term trajectory.",
      learningStatus: "learning" as const,
      tags: ["noun", "formal"],
      collectionIds: [colBooks.id, colArticles.id],
      sourceId: srcBook.id,
      originalSentence: "Time magnifies the margin between success and failure because it shapes your trajectory.",
      pageNumber: 27,
      daysAgo: 4,
    },
    {
      term: "resilient",
      translation: "تاب‌آور، مقاوم",
      definition: "Able to withstand or recover quickly from difficult conditions.",
      pronunciation: "/rɪˈzɪl.jənt/",
      exampleSentence: "She remained resilient despite several unexpected setbacks.",
      learningStatus: "known" as const,
      tags: ["adjective", "mindset"],
      collectionIds: [colBooks.id],
      sourceId: srcBook.id,
      originalSentence: "A resilient identity survives missed days without collapsing into guilt.",
      pageNumber: 141,
      daysAgo: 2,
    },
    {
      term: "serendipity",
      translation: "کشف خوشایند و اتفاقی",
      definition: "The occurrence of finding valuable or agreeable things by chance.",
      pronunciation: "/ˌser.ənˈdɪp.ɪ.ti/",
      exampleSentence: "Meeting my co-founder at a tiny bookshop was pure serendipity.",
      learningStatus: "new" as const,
      tags: ["noun", "literary"],
      collectionIds: [colArticles.id],
      sourceId: srcEssay.id,
      originalSentence: "Curiosity invites serendipity by keeping your attention open to unexpected connections.",
      daysAgo: 1,
    },
    {
      term: "ubiquitous",
      translation: "همه‌جاگیر، فراگیر",
      definition: "Present, appearing, or found everywhere.",
      pronunciation: "/juːˈbɪk.wɪ.təs/",
      exampleSentence: "Wireless earbuds have become ubiquitous on morning commutes.",
      learningStatus: "learning" as const,
      tags: ["adjective", "academic"],
      collectionIds: [colArticles.id],
      sourceId: srcEssay.id,
      originalSentence: "Distraction is now ubiquitous, which makes sustained focus a rare skill.",
      daysAgo: 0,
    },
    {
      term: "rule of thumb",
      translation: "قاعده سرانگشتی",
      definition: "A broadly accurate guide or principle based on experience rather than theory.",
      pronunciation: "/ˌruːl əv ˈθʌm/",
      exampleSentence: "A good rule of thumb is to review new words right before sleep.",
      learningStatus: "learning" as const,
      tags: ["idiom", "speaking"],
      collectionIds: [colPodcasts.id],
      sourceId: srcPodcast.id,
      originalSentence: "As a rule of thumb, capture the sentence immediately or you will forget why the word mattered.",
      daysAgo: 0,
    },
  ];

  for (const item of seedWords) {
    const res = await service.quickAddWord({
      term: item.term,
      translation: item.translation,
      definition: item.definition,
      pronunciation: item.pronunciation,
      exampleSentence: item.exampleSentence,
      learningStatus: item.learningStatus,
      tags: item.tags,
      collectionIds: item.collectionIds,
      sourceId: item.sourceId,
      originalSentence: item.originalSentence,
      pageNumber: item.pageNumber,
    });
    const ts = daysAgoIso(item.daysAgo);
    await repos.words.update(res.word.id, { createdAt: ts, updatedAt: ts });
  }

  await service.createDocument({
    title: "The Quiet Power of Context",
    type: "excerpt",
    sourceId: srcEssay.id,
    content:
      "<h2>The Quiet Power of Context</h2><p>Learning a word from a sterile list rarely sticks. When you discover an unfamiliar expression inside a compelling paragraph, your memory anchors it to an image, a tone, and a feeling.</p><p>Try highlighting any word in this paragraph — such as <strong>compelling</strong>, <strong>anchoring</strong>, or <strong>unfamiliar</strong> — and click <em>Save selected word</em> to keep the entire sentence automatically.</p><blockquote>Discover a word. Save it quickly. Preserve its context.</blockquote>",
  });

  await repos.metadata.set(SEED_KEY, true);
  return true;
}

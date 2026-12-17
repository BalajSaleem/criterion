import type { InferSelectModel } from "drizzle-orm";
import { sql } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  index,
  integer,
  json,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  vector,
} from "drizzle-orm/pg-core";
import type { AppUsage } from "../usage";

export const user = pgTable("User", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  email: varchar("email", { length: 64 }).notNull(),
  password: varchar("password", { length: 64 }),
});

export type User = InferSelectModel<typeof user>;

export const chat = pgTable("Chat", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  createdAt: timestamp("createdAt").notNull(),
  title: text("title").notNull(),
  userId: uuid("userId")
    .notNull()
    .references(() => user.id),
  visibility: varchar("visibility", { enum: ["public", "private"] })
    .notNull()
    .default("private"),
  lastContext: jsonb("lastContext").$type<AppUsage | null>(),
});

export type Chat = InferSelectModel<typeof chat>;

// DEPRECATED: The following schema is deprecated and will be removed in the future.
// Read the migration guide at https://chat-sdk.dev/docs/migration-guides/message-parts
export const messageDeprecated = pgTable("Message", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  chatId: uuid("chatId")
    .notNull()
    .references(() => chat.id),
  role: varchar("role").notNull(),
  content: json("content").notNull(),
  createdAt: timestamp("createdAt").notNull(),
});

export type MessageDeprecated = InferSelectModel<typeof messageDeprecated>;

export const message = pgTable("Message_v2", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  chatId: uuid("chatId")
    .notNull()
    .references(() => chat.id),
  role: varchar("role").notNull(),
  parts: json("parts").notNull(),
  attachments: json("attachments").notNull(),
  createdAt: timestamp("createdAt").notNull(),
});

export type DBMessage = InferSelectModel<typeof message>;

// DEPRECATED: The following schema is deprecated and will be removed in the future.
// Read the migration guide at https://chat-sdk.dev/docs/migration-guides/message-parts
export const voteDeprecated = pgTable(
  "Vote",
  {
    chatId: uuid("chatId")
      .notNull()
      .references(() => chat.id),
    messageId: uuid("messageId")
      .notNull()
      .references(() => messageDeprecated.id),
    isUpvoted: boolean("isUpvoted").notNull(),
  },
  (table) => {
    return {
      pk: primaryKey({ columns: [table.chatId, table.messageId] }),
    };
  }
);

export type VoteDeprecated = InferSelectModel<typeof voteDeprecated>;

/**
 * A source (Quran verse or Hadith narration) that the rated answer cited.
 * Extracted server-side from the message's tool call outputs so that
 * "which sources produce bad answers" is directly queryable.
 */
export type FeedbackSource =
  | { type: "quran"; ref: string }
  | { type: "hadith"; collection: string; ref: string };

export const FEEDBACK_SCOPES = ["message", "conversation"] as const;

export const FEEDBACK_REASONS = [
  "inaccurate-citation",
  "not-authentic",
  "unhelpful",
  "wrong-tone",
  "other",
] as const;
export type FeedbackReason = (typeof FEEDBACK_REASONS)[number];

/**
 * Carries both per-message feedback (thumbs, plus an optional reason and
 * comment) and conversation-level feedback (a 1-5 rating plus an optional
 * comment). Conversation rows anchor to the last assistant message so the
 * messageId foreign key still holds; `scope` tells the two apart.
 *
 * The surrogate `id` replaced the old (chatId, messageId) composite primary
 * key: a user may both downvote the final answer and rate the conversation,
 * which would collide. The partial unique indexes below preserve the original
 * one-vote-per-message guarantee and add one-rating-per-chat.
 */
export const vote = pgTable(
  "Vote_v2",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    chatId: uuid("chatId")
      .notNull()
      .references(() => chat.id),
    messageId: uuid("messageId")
      .notNull()
      .references(() => message.id),
    // Null for conversation-scope rows, which carry a rating instead.
    isUpvoted: boolean("isUpvoted"),
    scope: varchar("scope", { enum: FEEDBACK_SCOPES })
      .notNull()
      .default("message"),
    // 1-5, conversation scope only.
    rating: smallint("rating"),
    reason: varchar("reason", { enum: FEEDBACK_REASONS }),
    comment: text("comment"),
    sources: jsonb("sources").$type<FeedbackSource[] | null>(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
    updatedAt: timestamp("updatedAt").notNull().defaultNow(),
  },
  (table) => {
    return {
      messageScopeIdx: uniqueIndex("Vote_v2_message_scope_idx")
        .on(table.chatId, table.messageId)
        .where(sql`${table.scope} = 'message'`),
      conversationScopeIdx: uniqueIndex("Vote_v2_conversation_scope_idx")
        .on(table.chatId)
        .where(sql`${table.scope} = 'conversation'`),
      createdAtIdx: index("Vote_v2_createdAt_idx").on(table.createdAt),
    };
  }
);

export type Vote = InferSelectModel<typeof vote>;

export const document = pgTable(
  "Document",
  {
    id: uuid("id").notNull().defaultRandom(),
    createdAt: timestamp("createdAt").notNull(),
    title: text("title").notNull(),
    content: text("content"),
    kind: varchar("text", { enum: ["text", "code", "image", "sheet"] })
      .notNull()
      .default("text"),
    userId: uuid("userId")
      .notNull()
      .references(() => user.id),
  },
  (table) => {
    return {
      pk: primaryKey({ columns: [table.id, table.createdAt] }),
    };
  }
);

export type Document = InferSelectModel<typeof document>;

export const suggestion = pgTable(
  "Suggestion",
  {
    id: uuid("id").notNull().defaultRandom(),
    documentId: uuid("documentId").notNull(),
    documentCreatedAt: timestamp("documentCreatedAt").notNull(),
    originalText: text("originalText").notNull(),
    suggestedText: text("suggestedText").notNull(),
    description: text("description"),
    isResolved: boolean("isResolved").notNull().default(false),
    userId: uuid("userId")
      .notNull()
      .references(() => user.id),
    createdAt: timestamp("createdAt").notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.id] }),
    documentRef: foreignKey({
      columns: [table.documentId, table.documentCreatedAt],
      foreignColumns: [document.id, document.createdAt],
    }),
  })
);

export type Suggestion = InferSelectModel<typeof suggestion>;

export const stream = pgTable(
  "Stream",
  {
    id: uuid("id").notNull().defaultRandom(),
    chatId: uuid("chatId").notNull(),
    createdAt: timestamp("createdAt").notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.id] }),
    chatRef: foreignKey({
      columns: [table.chatId],
      foreignColumns: [chat.id],
    }),
  })
);

export type Stream = InferSelectModel<typeof stream>;

// Quran verses table
export const quranVerse = pgTable(
  "QuranVerse",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    surahNumber: integer("surahNumber").notNull(),
    ayahNumber: integer("ayahNumber").notNull(),
    surahNameEnglish: varchar("surahNameEnglish", { length: 100 }).notNull(),
    surahNameArabic: varchar("surahNameArabic", { length: 100 }).notNull(),
    textArabic: text("textArabic").notNull(),
    textEnglish: text("textEnglish").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => ({
    // Composite index for fast context queries (±N verses)
    surahAyahIdx: index("idx_quran_surah_ayah").on(
      table.surahNumber,
      table.ayahNumber
    ),
  })
);

export type QuranVerse = InferSelectModel<typeof quranVerse>;

// Embeddings table for vector similarity search
export const quranEmbedding = pgTable(
  "QuranEmbedding",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    verseId: uuid("verseId")
      .notNull()
      .references(() => quranVerse.id, { onDelete: "cascade" }),
    embedding: vector("embedding", { dimensions: 768 }).notNull(), // Gemini Embedding 2 (768-dim)
    content: text("content").notNull(), // English text for search
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => ({
    // HNSW index for fast similarity search
    embeddingIdx: index("embedding_hnsw_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops")
    ),
  })
);

export type QuranEmbedding = InferSelectModel<typeof quranEmbedding>;

// Quran translations table for additional languages
export const quranTranslation = pgTable(
  "QuranTranslation",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    verseId: uuid("verseId")
      .notNull()
      .references(() => quranVerse.id, { onDelete: "cascade" }),
    language: varchar("language", { length: 10 }).notNull(), // 'sk', 'fr', 'ur' (NOT 'en')
    text: text("text").notNull(),
    surahNameTransliterated: varchar("surahNameTransliterated", {
      length: 100,
    }), // "Al-Fátiha"
    surahNameTranslated: varchar("surahNameTranslated", { length: 200 }), // "Úvodná kapitola"
    translatorName: varchar("translatorName", { length: 200 }),
    translatorSlug: varchar("translatorSlug", { length: 100 }),
    edition: varchar("edition", { length: 50 }),
    publishedYear: integer("publishedYear"),
    sourceInfo: text("sourceInfo"),
    isDefault: boolean("isDefault").default(true),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => ({
    verseLanguageIdx: index("idx_translation_verse_lang").on(
      table.verseId,
      table.language
    ),
    languageDefaultIdx: index("idx_translation_lang_default").on(
      table.language,
      table.isDefault
    ),
  })
);

export type QuranTranslation = InferSelectModel<typeof quranTranslation>;

// Hadith text table
export const hadithText = pgTable(
  "HadithText",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    collection: varchar("collection", { length: 50 }).notNull(), // 'bukhari', 'muslim', etc.
    collectionName: varchar("collectionName", { length: 100 }).notNull(), // 'Sahih Bukhari'
    hadithNumber: integer("hadithNumber").notNull(),
    reference: varchar("reference", { length: 200 }).notNull(), // 'Sahih al-Bukhari 1'
    englishText: text("englishText").notNull(),
    arabicText: text("arabicText").notNull(),
    bookNumber: integer("bookNumber"),
    bookName: varchar("bookName", { length: 200 }),
    chapterNumber: integer("chapterNumber"),
    chapterName: text("chapterName"),
    grade: varchar("grade", { length: 100 }), // 'Sahih', 'Hasan', 'Da'if' (some have commentary appended)
    narratorChain: text("narratorChain"),
    sourceUrl: varchar("sourceUrl", { length: 500 }),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => ({
    // Indexes for filtering
    collectionIdx: index("hadith_collection_idx").on(table.collection),
    gradeIdx: index("hadith_grade_idx").on(table.grade),
    // Composite index for fast individual hadith lookups by collection + number
    collectionNumberIdx: index("idx_hadith_collection_number").on(
      table.collection,
      table.hadithNumber
    ),
    // GIN index for full-text search (created via migration, searchVector is a generated column)
    searchIdx: index("hadith_search_idx").using("gin", sql`"searchVector"`),
  })
);

export type HadithText = InferSelectModel<typeof hadithText>;

// Hadith embeddings for vector similarity search
export const hadithEmbedding = pgTable(
  "HadithEmbedding",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    hadithId: uuid("hadithId")
      .notNull()
      .references(() => hadithText.id, { onDelete: "cascade" }),
    embedding: vector("embedding", { dimensions: 768 }).notNull(), // Gemini Embedding 2 (768-dim)
    content: text("content").notNull(), // English text for search
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => ({
    // HNSW index for fast similarity search
    embeddingIdx: index("hadith_embedding_hnsw_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops")
    ),
  })
);

export type HadithEmbedding = InferSelectModel<typeof hadithEmbedding>;

// Tafsir passages, looked up by verse (no embeddings)
export type TafsirBlock = {
  t: "h" | "v" | "ar" | "p"; // heading | verse translation | Arabic quote | commentary
  x: string;
};

export const tafsirEntry = pgTable(
  "TafsirEntry",
  {
    id: uuid("id").primaryKey().notNull().defaultRandom(),
    source: varchar("source", { length: 50 }).notNull(), // 'ibn-kathir-en'
    surahNumber: integer("surahNumber").notNull(),
    fromAyah: integer("fromAyah").notNull(),
    toAyah: integer("toAyah").notNull(),
    blocks: jsonb("blocks").$type<TafsirBlock[]>().notNull(),
    wordCount: integer("wordCount").notNull(),
    createdAt: timestamp("createdAt").notNull().defaultNow(),
  },
  (table) => ({
    passageIdx: uniqueIndex("idx_tafsir_source_passage").on(
      table.source,
      table.surahNumber,
      table.fromAyah
    ),
  })
);

export type TafsirEntry = InferSelectModel<typeof tafsirEntry>;

// Voice session tracking
export const voiceSession = pgTable("VoiceSession", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  userId: uuid("userId")
    .notNull()
    .references(() => user.id),
  startedAt: timestamp("startedAt").notNull().defaultNow(),
  endedAt: timestamp("endedAt"),
  duration: integer("duration"), // seconds
  messageCount: integer("messageCount").default(0),
  toolCallCount: integer("toolCallCount").default(0),
  status: varchar("status", { enum: ["active", "completed", "error"] })
    .notNull()
    .default("active"),
}, (table) => ({
  userIdx: index("idx_voice_session_user").on(table.userId),
}));

export type VoiceSession = InferSelectModel<typeof voiceSession>;

export const voiceMessage = pgTable("VoiceMessage", {
  id: uuid("id").primaryKey().notNull().defaultRandom(),
  sessionId: uuid("sessionId")
    .notNull()
    .references(() => voiceSession.id, { onDelete: "cascade" }),
  role: varchar("role", { enum: ["user", "assistant"] }).notNull(),
  transcript: text("transcript"),
  toolCalls: jsonb("toolCalls").$type<Array<{
    tool: string;
    args: Record<string, any>;
    result: any;
  }>>(),
  createdAt: timestamp("createdAt").notNull().defaultNow(),
}, (table) => ({
  sessionIdx: index("idx_voice_message_session").on(table.sessionId),
}));

export type VoiceMessage = InferSelectModel<typeof voiceMessage>;

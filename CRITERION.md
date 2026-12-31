# Criterion - System Documentation

**AI-powered Islamic knowledge assistant (Da'i) with Quran + Hadith RAG, plus Tafsir Ibn Kathir by verse**

---

## 1. Purpose

Help people understand Islam through authentic sources using natural language queries. This project uses a chat interface to answer the user's queries about islam. It utilises quran and ahadith to provide authentic, grounded answers. The goal is to guide user's to islam with wisdom, compassion, empathy and truth.

**What makes us different:**

- **Dual-source tool based rag RAG**: 6,236 Quran verses + 33,339 Hadiths with vector search
- **Contextual**: Top Quran results include ±2 surrounding verses
- **Authentic**: Defaults to Sahih (most reliable) hadiths
- **Tafsir (third source)**: Tafsir Ibn Kathir looked up by verse when an answer needs depth
- **Accurate**: Every response cites real sources with hyperlinks
- **Voice-enabled**: Natural conversation via OpenAI Realtime API at `/speak`

---

## 2. How It Works

### Chat Interface

```
User asks question
  → Vercel AI SDK streamText with tools
  → LLM autonomously calls queryQuran or queryHadith
  → Vector RAG search
  → LLM generates grounded answer
  → Stream response + citations to UI
```

### Voice Interface (`/speak`)

```
User speaks question
  → WebRTC audio stream to OpenAI Realtime API
  → Speech-to-text transcription (Whisper)
  → gpt-4o-realtime calls queryQuran tool
  → Quran RAG search (same as chat)
  → Text-to-speech response (alloy voice)
  → Audio streams back to user
```

**Architecture:**

- **Vercel AI SDK**: `streamText` with tool calling, multi-step reasoning (`stepCountIs(2)`)
- **RAG Pattern**: Tool-based retrieval → LLM grounds response in retrieved context
- **Streaming**: Real-time SSE via `createUIMessageStream` + `JsonToSseTransformStream`
- **Autonomy**: LLM decides when/which tools to call based on system prompt

**Search Flow:**

- **Quran (RAG)**: Vector search → top 7 → add ±2 context verses for top 3
- **Quran (Search UI)**: Vector search → top 20 → add ±2 context verses for top 3
- **Hadith**: Vector search → top 3 (with grade filtering)

---

## 3. Tech Stack

- **Framework**: Next.js 15, React 19, TypeScript
- **AI SDK**: Vercel AI SDK (streamText, tool calling, multi-step agents)
- **LLM**: Meta Muse Ember 1.1 via AI Gateway (`meta/muse-ember-1.1`) for chat, reasoning and titles
- **Voice**: OpenAI Realtime API (gpt-4o-realtime-preview-2024-12-17, WebRTC)
- **Embeddings**: Gemini Embedding 2 via AI Gateway (768-dim, query/document text prefixes; chosen with `pnpm eval:embeddings`)
- **Database**: PostgreSQL + pgvector (HNSW index), Drizzle ORM
- **Streaming**: Server-Sent Events (SSE) with `JsonToSseTransformStream`

---

## 4. Core Files & Architecture

### API & Streaming Pipeline

**Chat:**

```
app/(chat)/api/chat/route.ts     # Main chat endpoint (POST/DELETE)
  └─ streamText()                # Vercel AI SDK streaming
      ├─ Tools: queryQuran, queryHadith, getQuranByReference, getHadithByReference, getTafsir
      ├─ Multi-step: stepCountIs(2)
      └─ Output: JsonToSseTransformStream → SSE to client

app/search/api/route.ts          # Quran search API (GET)
  └─ findRelevantVerses()        # Returns up to 20 results

app/hadith/search/api/route.ts   # Hadith search API (GET)
  └─ findRelevantHadiths()       # Returns up to 15 results with filters
```

**Voice:**

```
app/speak/page.tsx               # Voice interface page
app/speak/speak-interface.tsx    # Main voice UI component
app/speak/api/session/route.ts   # Creates voice session + ephemeral token
app/speak/api/tools/route.ts     # Handles queryQuran tool execution

hooks/use-voice-session.ts       # WebRTC session management
  ├─ Microphone capture + volume visualization
  ├─ OpenAI Realtime API connection (WebRTC)
  ├─ Speech-to-text transcription handling
  ├─ Tool execution (queryQuran)
  └─ Text-to-speech audio playback

components/speak/
  ├─ voice-visualizer.tsx        # Waveform audio visualization (12 bars)
  ├─ voice-controls.tsx          # Start/stop controls
  └─ voice-transcript.tsx        # Conversation display (collapsible)

lib/db/schema.ts                 # VoiceSession + VoiceMessage tables
lib/ai/voice-system-prompt.ts    # Voice-optimized system prompt
```

### RAG Implementation

```
lib/ai/embeddings.ts             # Core RAG logic
  ├─ generateEmbedding()         # Gemini Embedding 2 query embeddings
  ├─ findRelevantVerses()        # Quran vector search + context
  └─ findRelevantHadiths()       # Vector search + grade/collection filters

lib/ai/tools/
  ├─ query-quran.ts              # Quran tool definition (Zod schema)
  ├─ query-hadith.ts             # Hadith tool definition (with grade filter)
  ├─ get-quran-by-reference.ts   # Exact verse lookup ({references: string[], contextVerses})
  └─ get-tafsir.ts               # Tafsir Ibn Kathir by verse ({references: string[]}, 1-3 refs)

lib/quran-reference-parser.ts    # Forgiving parser: "2:255", "2.255", "Al-Baqarah 2:255", "Surah 2, verse 255", "2:255-257"
lib/tafsir.ts                    # Excerpt rule: ≤1,000 words to the model (start + end of long passages)
```

### Key Functions

**Embedding & Search:**

- `generateEmbedding(text)` → Creates 768-dim query vector (Gemini Embedding 2)
- `findRelevantVerses(query, limit?)` → Vector search + ±2 context verses (default: 7, search UI: 20)
- `findRelevantHadiths(query, opts)` → Vector search with grade/collection filters
- `reciprocalRankFusion(resultSets, k=60)` → Merges ranked lists

**Tool Definitions:**

- `queryQuran` → Top 7 verses for RAG, top 3 with ±2 context (400-600 tokens)
- `queryHadith` → Top 3 hadiths, with grade/collection filters
- `getQuranByReference` → Exact verses; flat, required params so models call it reliably
- `getHadithByReference` → Exact hadiths by `collection:number`, so the model checks a remembered hadith before citing it
- `getTafsir` → Ibn Kathir passages covering the verses (≤3 passages). The model gets an English excerpt capped at 1,000 words via `toModelOutput` (Arabic quotes and verse text dropped, long passages keep start + end); the UI card shows the full passage and links to quran.com

**Search API:**

- `/search/api?q=query` → Returns 20 verses (vs 7 for RAG), same ±2 context for top 3
- `/hadith/search/api?q=query&collections=bukhari,muslim&grade=sahih-only` → Returns 15 hadiths with filters
  - Collections: bukhari, muslim, tirmidhi, abudawud, nasai, ibnmajah, adab, shamail, nawawi40, riyadussalihin (optional, defaults to all)
  - Grade: sahih-only (default), sahih-and-hasan, all

**Shareable URLs:**

- `/quran/search?q=patience` → Server-rendered search results with instant loading & dynamic SEO metadata
- `/hadith/search?q=charity&collections=bukhari,muslim&grade=sahih-only` → Server-rendered hadith search with filters
- `/topics/patience` → Pre-computed topic landing pages (20 topics covering 300K+ monthly searches)
- `/quran/2/255` → Individual verse with ±5 context verses (toggle via `?context=false`)
  - Previous/Next navigation, links to full Surah and Quran.com
  - Rich metadata (Open Graph, Twitter cards, breadcrumbs, Schema.org)
  - 404s for invalid verse references

### Database Functions

- `getVersesBySurah({ surahNumber, language? })` → All verses in a Surah (English or translation)
- `getVerseWithContext({ surahNumber, ayahNumber, contextWindow?, language? })` → Target verse + ±5 context
- `getVerseBySurahAndAyah({ surahNumber, ayahNumber, language? })` → Single verse lookup
- **Language handling**: English = direct query (fast), translations = single JOIN to `QuranTranslation`

### UI Components

**Chat Components:**

- `QuranVerses` - Displays verses with ±2 context, links to Quran.com
- `HadithNarrations` - Displays hadiths with grade badges, collapsible narrator chains, links to Sunnah.com
- `TafsirCommentary` - Displays full tafsir passages with headings, links to quran.com
- `RamadanReflection` - One-line daily reflection on the homepage during Ramadan (English only), linking to its verse. Entries and dates live in `lib/ramadan.ts`; confirm the dates after the moon sighting. Outside production, `/?ramadan=2` previews day 2. Check with `pnpm test:ramadan`

**Quran Page Components:** (Shared between Surah and Verse pages)

```
components/quran/
├── layout/
│   ├── quran-page-layout.tsx       # Page wrapper with header/footer
│   ├── quran-page-header.tsx       # Header with nav links
│   └── quran-breadcrumbs.tsx       # Dynamic breadcrumb navigation
├── verse/
│   ├── verse-card.tsx              # Single verse display (default|highlighted|context)
│   ├── verse-header.tsx            # Surah/verse title section
│   └── context-toggle.tsx          # Show/hide context link
├── navigation/
│   └── page-navigation.tsx         # Prev/Next buttons (generic)
├── language-selector.tsx           # Language dropdown with translator info
└── shared/
    └── chat-cta.tsx                # CTA to chat section
```

**Topic Pages:** (SEO landing pages)

```
app/topics/
├── [slug]/page.tsx              # Dynamic topic page (20 topics)
├── page.tsx                     # Topics index/browse
└── components/
    ├── topic-header.tsx         # Topic title & description
    ├── verse-results-section.tsx # Quran verses section
    └── hadith-results-section.tsx # Hadith narrations section

lib/topics.ts                    # Topic definitions & queries
```

**Component Benefits:**

- ~40% code reduction in page files
- Single source of truth for styling
- Shared components between search & topics
- Page files focus on data fetching + composition

**Voice Components:**

- **VoiceVisualizer**: Canvas-based waveform (Web Audio API, 12 bars, 60fps)
- **VoiceControls**: Start/Stop button with connection status
- **VoiceTranscript**: Collapsible conversation history (hidden by default)
- **useVoiceSession**: WebRTC hook managing full voice session lifecycle

---

## 5. Data

**Quran:** 6,236 verses (Arabic + English master, Slovak translation)  
**Tafsir:** Ibn Kathir (abridged, English) from QUL, 1,902 passages covering all 6,236 verses, in `TafsirEntry` (no embeddings; lookup by surah + ayah range)
**Hadith:** 33,339 narrations from Bukhari (7,558), Muslim (2,920), Tirmidhi (3,951), Abu Dawud (5,274), an-Nasa'i (5,766), Ibn Majah (4,345), Al-Adab al-Mufrad (1,185), Shama'il (402), Nawawi40 (42), Riyadussalihin (1,896)

**Multilingual Support:**

- English (master): Stored in `QuranVerse` table (fast, no JOINs)
- Slovak: Stored in `QuranTranslation` table (single JOIN, <200ms)
- UI: Language selector with translator attribution in dropdown

```bash
pnpm ingest:quran          # English master (~10 min)
pnpm ingest:quran:slovak   # Slovak translation (~5 min)
pnpm ingest:hadith         # ~20 min
pnpm ingest:tafsir         # <1 min, re-runnable (replaces rows); `pnpm build` runs it with --if-missing
```

---

## 6. Commands

```bash
# Development
pnpm dev              # Start dev server
pnpm db:migrate       # Run migrations
pnpm db:studio        # Database GUI

# Data
pnpm clear:quran         # Clear Quran data
pnpm ingest:quran        # Load English Quran + embeddings
pnpm ingest:quran:slovak # Load Slovak translation
pnpm test:quran          # Test search
pnpm eval:embeddings     # Retrieval eval (Recall/nDCG/MRR) of embedding models on labeled queries
pnpm test:multilingual   # Test language queries

pnpm clear:hadith     # Clear Hadith data
pnpm ingest:hadith    # Load Hadith + embeddings
python3 scripts/convert-tafsir.py <qul.db>  # QUL SQLite → data/tafsir-ibn-kathir-en.json
pnpm ingest:tafsir    # Load tafsir passages (replaces existing rows)
pnpm test:tafsir      # Parser + excerpt checks
pnpm reembed prepare  # Re-embed all into staging tables (after a model change)
pnpm reembed apply    # Swap staging vectors in (run as the new code goes live)
```

---

## 7. Configuration

### Vercel AI SDK Settings

```typescript
// app/(chat)/api/chat/route.ts
streamText({
  model: myProvider.languageModel(selectedChatModel),
  system: systemPrompt(requestHints),
  messages: convertToModelMessages(uiMessages),
  stopWhen: stepCountIs(5), // Multi-step: max 5 tool calls
  experimental_activeTools: [
    // Available tools for both chat and reasoning models
    "requestSuggestions",
    "queryQuran",
    "queryHadith",
    "getQuranByReference",
    "getHadithByReference",
    "getTafsir",
  ],
  tools: { queryQuran, queryHadith, getQuranByReference, getHadithByReference, getTafsir },
});
```

### RAG Configuration

```typescript
// lib/ai/embeddings.ts
const embeddingModel = gateway.embeddingModel("google/gemini-embedding-2");
const context_window = 2;              // ±2 verses for Quran context
const similarityThreshold = 0.3;       // 30% minimum similarity

// 768 dims; queries prefixed "task: search result | query: ",
// documents "title: none | text: " (Gemini Embedding 2 ignores taskType)

// Search limits:
// - Quran RAG: top 7 results, top 3 with ±2 context (~400-600 tokens)
// - Quran Search UI: top 20 results, top 3 with ±2 context
// - Hadith: vector search with grade/collection filters → top 3
```

### Environment Variables

```bash
# .env.local
POSTGRES_URL=postgresql://...
XAI_API_KEY=xai-...
AI_GATEWAY_API_KEY=...
```

---

## 8. Vercel AI SDK & RAG Agent Pattern

### Core Concepts

**Tool-Based RAG Architecture:**

- LLM acts as an autonomous agent that decides when to retrieve information
- Tools (`queryQuran`, `queryHadith`) expose retrieval functions to the model
- Model calls tools based on user query, not hardcoded retrieval logic
- Retrieved context is automatically injected into the conversation

**Multi-Step Reasoning:**

```typescript
stopWhen: stepCountIs(2); // Allows: Query → Tool Call → Response
```

- Step 1: Model analyzes query, calls appropriate tool(s)
- Step 2: Model receives tool results, generates final answer
- Prevents infinite loops while enabling follow-up reasoning

**Streaming Protocol:**

```typescript
createUIMessageStream({
  execute: ({ writer }) => {
    const result = streamText({ ... });
    writer.merge(result.toUIMessageStream());
  }
})
.pipeThrough(new JsonToSseTransformStream())
```

- Real-time Server-Sent Events (SSE) for token-by-token streaming
- `createUIMessageStream` handles message state + tool execution
- `JsonToSseTransformStream` converts to browser-compatible SSE format

### Tool Definition Pattern

**Why Tools Over Direct RAG?**

- ✅ Model autonomy: LLM decides if retrieval is needed
- ✅ Selective retrieval: Only searches when relevant
- ✅ Multi-source: Can call multiple tools (Quran + Hadith)
- ✅ Conversation-aware: Maintains context across tool calls

### RAG Search Strategy

```typescript
const similarity = sql`1 - (${cosineDistance(embedding, queryEmbedding)})`;
```

- Vector search only (pgvector HNSW, cosine), for both Quran and Hadith
- Hadith adds collection and grade filters; `searchVector` (tsvector) exists but is unused
- Measure retrieval changes with `pnpm eval:embeddings` (labeled queries in `scripts/eval/`)

---

## 9. OpenAI Realtime API & Voice Interface

### Architecture

**WebRTC-Based Voice Pipeline:**

```typescript
// hooks/use-voice-session.ts
User microphone → MediaStream → RTCPeerConnection
  ↓
OpenAI Realtime API (WebRTC)
  ├─ Speech-to-text: Whisper transcription
  ├─ LLM reasoning: gpt-4o-realtime-preview-2024-12-17
  ├─ Tool calling: queryQuran (reuses chat RAG)
  └─ Text-to-speech: alloy voice
  ↓
Audio stream → Browser audio element (autoplay)
```

**Session Flow:**

1. **Session Creation** (`/speak/api/session`)
   - Creates `VoiceSession` in database
   - Fetches ephemeral token from OpenAI
   - Returns token to client

2. **WebRTC Connection** (`use-voice-session.ts`)
   - Captures user microphone (Web Audio API)
   - Establishes RTCPeerConnection with OpenAI
   - Configures data channel with session settings

3. **Voice Interaction**
   - User speech → Whisper transcription
   - Transcription triggers tool call (queryQuran)
   - Tool execution via `/speak/api/tools` endpoint
   - Results sent back to OpenAI via data channel
   - OpenAI generates voice response

4. **Audio Visualization**
   - Real-time volume monitoring (Web Audio API)
   - Canvas-based waveform (12 bars, 60fps)
   - Amplitude-based animation with smooth transitions

### Key Features

**Minimal UI:**
- Waveform visualizer (responds to user voice, not assistant)
- Start/Stop button with connection status
- Collapsible transcript (hidden by default, mobile-first)

**Tool Integration:**
- Same `findRelevantVerses()` function as chat
- Server-side tool execution for security
- Formatted response optimized for voice output

**Session Management:**
- Database tracking: `VoiceSession` + `VoiceMessage` tables
- Proper cleanup on disconnect
- Auth-protected routes

### Voice-Specific Optimizations

**System Prompt:**
- Conversational, empathetic tone
- Concise responses (voice-optimized)
- Natural speech patterns
- Citation handling for audio (e.g., "As mentioned in Surah Al-Baqarah, verse 255...")

**Focused Scope:**
- Quran-only (no Hadith for voice yet)
- Simpler UX for voice interaction
- Faster tool execution (<200ms)

**Volume Monitoring:**
```typescript
// Real-time audio analysis
analyser.getByteTimeDomainData(dataArray);
volume = sqrt(sum((sample - 128)² / 128²) / samples);
// Updates every 100ms for smooth visualization
```

---

## 10. Key Decisions

**Why ±2 context verses?** Balance between context quality and token usage (600 tokens vs 1,500)  
**Why default Sahih-only?** Islamic scholarship prioritizes authenticity  
**Why server-side rendering for search?** Instant results, SEO-friendly, shareable URLs with proper previews  
**Why topic pages?** Target high-volume keywords (300K+ searches/month) with zero content writing  
**Why OpenAI Realtime API?** Native WebRTC, built-in speech-to-text/text-to-speech, tool calling support  
**Why queryQuran-only for voice?** Focused experience, faster responses, less complexity for voice UX  
**Why hide transcript by default?** Mobile-first, minimal UI, focus on voice interaction

---

## 11. SEO & Discoverability

**Sitemap**: only the strongest pages (static, questions, topics, surahs, `FAMOUS_VERSES`, 40 Hadith Nawawi), so Google crawls them first. Other verse and hadith pages stay indexable but aren't listed  
**Verse sharing**: `ShareVerse` shares a verse, its reference and its page link, never the chat. Each verse page has its own preview card (`opengraph-image.tsx`)  
**Server-Side Rendering**: Search pages pre-render results for instant loading + SEO  
**Dynamic Metadata**: Unique titles/descriptions per search query  
**Public Access**: All content pages accessible without authentication  
**Structured Data**: Organization, WebSite, Breadcrumbs, FAQ schemas  
**Voice Interface**: `/speak` route for natural conversation (requires authentication)

**Topic Pages** (20 pre-computed landing pages):
- Cover 5 pillars, core beliefs, moral topics, common questions
- Reuse existing RAG infrastructure (zero manual content creation)

**Question Pages** (`/questions/[slug]`, content in `lib/questions.ts`):
- Written answers to what seekers search for (becoming Muslim, forgiveness, anxiety, Jesus, losing faith)
- Quotes are stored as references and loaded from our own Quran and hadith text; run `pnpm test:questions` after editing

---

## 12. Performance

| Operation                | Time      | Notes                              |
| ------------------------ | --------- | ---------------------------------- |
| Quran search + context   | 100-150ms | English (no JOIN)                  |
| Quran search (Slovak)    | 150-200ms | Single JOIN to translations        |
| Topic page load          | ~3-4s     | Pre-computes 15 verses + 8 hadiths |
| Voice response latency   | ~1-2s     | WebRTC + Whisper + TTS pipeline    |
| Voice audio visualization| 60 FPS    | Web Audio API + Canvas             |
| Total query time         | <200ms    | Optimized with HNSW + indexes      |

Reading Quran and hadith pages doesn't query Postgres: `pnpm build` exports the text to `.scripture/` (`scripts/export-scripture.ts`), and the lookup queries in `lib/db/queries.ts` read those files, falling back to the database when they are absent (e.g. `next dev`). Changing scripture data therefore needs a redeploy. Routes that call these lookups must be listed in `outputFileTracingIncludes` in `next.config.ts`. Topic pages cache their vector search results with `"use cache: remote"`. The DB client closes idle connections after 20s so Neon can scale to zero.

Guests are lazy: signing in as a guest only sets a session cookie. The `User` row is written on the guest's first chat or voice session (`ensureGuestRow` in `lib/guest.ts`), and `/api/history` skips the query for new guests until then (`guest_active` cookie). So a page view never touches Postgres. `pnpm delete:chatless-guests` removes leftover guests from before this change.

---

## 13. Limitations

- **Search & RAG**: English-only (vector embeddings not yet multilingual)
- **Reading**: English + Slovak (expandable via `QuranTranslation` table)
- No Tafsir (commentary) yet
- Gemini free tier: 1,500 requests/day

---

## 14. Quick Start

```bash
# 1. Setup
git clone <repo> && cd criterion && pnpm install
cp .env.example .env.local  # Add API keys

# 2. Database
pnpm db:migrate

# 3. Load data (~30 min)
pnpm ingest:quran && pnpm ingest:hadith

# 4. Test & run
pnpm test:quran
pnpm dev  # localhost:3000

# 5. SEO verification
curl https://criterion.life/sitemap.xml | grep -c "<url>"  # Should show: 229
pnpm seo:indexnow  # After adding or changing pages: tells Bing and others to re-read the sitemap's pages
```

**Key URLs**:
- `/` - Chat interface (requires auth)
- `/speak` - Voice interface (requires auth, mobile-optimized)
- `/quran/search?q=patience` - Public search (server-rendered)
- `/topics/prayer` - Topic landing page (SEO-optimized)
- `/quran/2/255` - Individual verse page (6,236 total)
pnpm dev  # localhost:3000
```

---

**That's it.** Read the code for details.

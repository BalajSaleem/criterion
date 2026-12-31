import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { ArrowLeft, BookOpen, Sparkles, Search, MessageCircle } from "lucide-react";
import { CriterionBranding } from "@/components/criterion-branding";
import { getAllTopicSlugs, getTopicBySlug, getRelatedTopics } from "@/lib/topics";
import { QUESTIONS } from "@/lib/questions";
import { findRelevantVerses } from "@/lib/ai/embeddings";
import { findRelevantHadiths } from "@/lib/ai/embeddings";
import { cacheLife } from "next/cache";
import { VerseCard } from "@/components/quran/verse/verse-card";
import { NarrationCard } from "@/components/hadith/narration-card";
import { createPageMetadata } from '@/lib/seo/metadata';

interface TopicPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Generate static params for all topics
 */
export async function generateStaticParams() {
  return getAllTopicSlugs().map((slug) => ({ slug }));
}

/**
 * Generate metadata for each topic
 */
export async function generateMetadata({
  params,
}: TopicPageProps): Promise<Metadata> {
  const { slug } = await params;
  const topic = getTopicBySlug(slug);

  if (!topic) {
    return {
      title: "Topic Not Found",
    };
  }

  return createPageMetadata({
    title: `${topic.title} in Islam - Quran & Hadith`,
    description: topic.description,
    path: `/topics/${slug}`,
    keywords: topic.keywords,
  });
}

// Cached across server instances, so visits don't each run a vector search
async function getTopicSources(query: string) {
  "use cache: remote";
  cacheLife("max");

  const [verses, hadiths] = await Promise.all([
    findRelevantVerses(query, 15),
    findRelevantHadiths(query, { limit: 8, gradePreference: "sahih-only" }),
  ]);

  return { verses, hadiths };
}

export default async function TopicPage({ params }: TopicPageProps) {
  const { slug } = await params;
  const topic = getTopicBySlug(slug);

  if (!topic) {
    notFound();
  }

  // Render at request time: the AI Gateway reads the current time before fetching
  await connection();

  const { verses, hadiths } = await getTopicSources(topic.query);

  // Format hadiths for the HadithCard component
  const formattedHadiths = hadiths.map((h) => ({
    reference: h.reference,
    collection: h.collectionName,
    english: h.englishText,
    arabic: h.arabicText,
    grade: h.grade || 'Unknown',
    narrator: h.narratorChain || 'Not specified',
    book: h.bookName || 'Not specified',
    chapter: h.chapterName || 'Not specified',
    sourceUrl: h.sourceUrl || '',
    similarity: h.similarity,
  }));

  const relatedTopics = getRelatedTopics(slug);
  const relatedQuestions = QUESTIONS.filter((question) =>
    question.relatedTopics.includes(slug)
  );

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-white to-zinc-50 dark:from-zinc-950 dark:to-zinc-900">
      {/* Header */}
      <header className="border-b">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <CriterionBranding />
          <nav className="flex gap-4 md:gap-6 text-sm">
            <Link href="/" className="hover:underline">
              Chat
            </Link>
            <Link href="/about" className="hover:underline">
              About
            </Link>
            <Link href="/quran" className="hover:underline">
              Quran
            </Link>
            <Link href="/topics" className="hover:underline">
              Topics
            </Link>
          </nav>
        </div>
      </header>
      
      {/* Hero Section */}
      <div className="border-b bg-gradient-to-b from-zinc-50 to-white dark:from-zinc-950 dark:to-zinc-900">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <Link
            href="/topics"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
          >
            <ArrowLeft className="h-4 w-4" />
            All Topics
          </Link>

          <div className="flex items-start gap-4 mb-6">
            {topic.icon && (
              <div className="text-5xl" role="img" aria-label={topic.title}>
                {topic.icon}
              </div>
            )}
            <div className="flex-1">
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-2">
                {topic.title}
              </h1>
              {topic.titleAr && (
                <p className="text-2xl text-muted-foreground font-arabic mb-3" dir="rtl">
                  {topic.titleAr}
                </p>
              )}
              <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
                {topic.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/quran/search?q=${encodeURIComponent(topic.title)}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <Search className="h-4 w-4" />
              <span className="text-sm font-medium">Search More Verses</span>
            </Link>
            <Link
              href={`/`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              <span className="text-sm font-medium">Ask Questions</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Quran Section */}
        <section className="mb-16">
          <div className="flex items-center gap-3 mb-6">
            <BookOpen className="h-6 w-6 text-primary" />
            <h2 className="text-2xl md:text-3xl font-bold">
              Quran Verses About {topic.title}
            </h2>
          </div>

          <p className="text-zinc-600 dark:text-zinc-400 mb-8">
            Found {verses.length} relevant verses from the Quran
          </p>

          {verses.length > 0 ? (
            <div className="space-y-6">
              <Suspense fallback={<div className="text-center py-8 text-muted-foreground">Loading verses...</div>}>
                {verses.map((verse, index) => (
                  <VerseCard
                    key={`${verse.surahNumber}:${verse.ayahNumber}`}
                    verse={verse}
                  />
                ))}
              </Suspense>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No verses found for this topic.</p>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link
              href={`/quran/search?q=${encodeURIComponent(topic.title)}`}
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <Sparkles className="h-4 w-4" />
              Search more verses about {topic.title}
            </Link>
          </div>
        </section>

        {/* Hadith Section */}
        {formattedHadiths.length > 0 && (
          <section className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <BookOpen className="h-6 w-6 text-sky-600 dark:text-sky-400" />
              <h2 className="text-2xl md:text-3xl font-bold">
                Authentic Hadiths About {topic.title}
              </h2>
            </div>

            <p className="text-zinc-600 dark:text-zinc-400 mb-8">
              Found {formattedHadiths.length} authentic narrations (Sahih grade)
            </p>

            <div className="space-y-6">
              {formattedHadiths.map((hadith, index) => (
                <NarrationCard
                  key={`${hadith.reference}-${index}`}
                  hadith={hadith}
                  variant="default"
                />
              ))}
            </div>

            <div className="mt-6 text-center">
              <Link
                href={`/hadith/search?q=${encodeURIComponent(topic.title)}`}
                className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
              >
                <Sparkles className="h-4 w-4" />
                Search more hadiths about {topic.title}
              </Link>
            </div>
          </section>
        )}

        {/* Call to Action */}
        <div className="mb-16 p-8 rounded-lg border bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <h3 className="text-xl font-semibold mb-3">
            Want to explore more about {topic.title}?
          </h3>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            Use our AI-powered chat to ask specific questions and get answers grounded in Quran and Hadith.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/?query=${encodeURIComponent(`Tell me more about ${topic.title.toLowerCase()} in Islam`)}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors font-medium"
            >
              <MessageCircle className="h-5 w-5" />
              <span>Ask About {topic.title}</span>
            </Link>
            <Link
              href={`/hadith/search?q=${encodeURIComponent(topic.title)}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors font-medium"
            >
              <Search className="h-5 w-5" />
              <span>Search More Hadiths</span>
            </Link>
          </div>
        </div>

        {/* Questions answered on their own pages */}
        {relatedQuestions.length > 0 && (
          <section className="mb-12">
            <h2 className="text-xl font-semibold mb-4">Questions people ask</h2>
            <ul className="space-y-2">
              {relatedQuestions.map((question) => (
                <li key={question.slug}>
                  <Link
                    href={`/questions/${question.slug}`}
                    className="text-primary hover:underline"
                  >
                    {question.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Related Topics */}
        {relatedTopics.length > 0 && (
          <section className="pt-8 border-t">
            <h2 className="text-xl font-semibold mb-4">Related Topics</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {relatedTopics.map((relatedTopic) => (
                <Link
                  key={relatedTopic.slug}
                  href={`/topics/${relatedTopic.slug}`}
                  className="group flex items-center gap-3 p-4 rounded-lg border hover:border-primary transition-colors"
                >
                  {relatedTopic.icon && (
                    <span className="text-2xl">{relatedTopic.icon}</span>
                  )}
                  <span className="text-sm font-medium group-hover:text-primary transition-colors">
                    {relatedTopic.title}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

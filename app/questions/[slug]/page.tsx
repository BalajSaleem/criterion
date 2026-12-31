import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/site-header";
import { SourceQuote } from "@/components/questions/source-quote";
import { QuranBreadcrumbs } from "@/components/quran/layout/quran-breadcrumbs";
import { ChatCTA } from "@/components/quran/shared/chat-cta";
import {
  getQuestionBySlug,
  QUESTIONS,
  type QuestionPhrase,
  type QuestionSection,
} from "@/lib/questions";
import { createPageMetadata } from "@/lib/seo/metadata";
import { createArticleSchema, createBreadcrumbSchema } from "@/lib/seo/schema";
import { getTopicBySlug } from "@/lib/topics";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://criterion.life";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return QUESTIONS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const question = getQuestionBySlug(slug);

  if (!question) {
    return { title: "Question Not Found" };
  }

  return createPageMetadata({
    title: question.title,
    description: question.description,
    path: `/questions/${slug}`,
    keywords: question.keywords,
  });
}

export default async function QuestionPage({ params }: PageProps) {
  const { slug } = await params;
  const question = getQuestionBySlug(slug);

  if (!question) {
    notFound();
  }

  const url = `${siteUrl}/questions/${slug}`;
  const jsonLd = [
    createArticleSchema({
      title: question.title,
      description: question.description,
      url,
    }),
    createBreadcrumbSchema([
      { name: "Home", url: siteUrl },
      { name: "Topics", url: `${siteUrl}/topics` },
      { name: question.title, url },
    ]),
  ];

  return (
    <div className="min-h-screen bg-background">
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: structured data built from our own content
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        type="application/ld+json"
      />
      <SiteHeader />

      <main className="mx-auto max-w-3xl px-4 py-8">
        <QuranBreadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Topics", href: "/topics" },
            { label: question.title },
          ]}
        />

        <article>
          <h1 className="mb-6 font-bold text-3xl tracking-tight md:text-4xl">
            {question.title}
          </h1>
          <p className="border-primary border-l-4 pl-4 text-lg leading-relaxed">
            {question.shortAnswer}
          </p>

          {question.sections.map((section) => (
            <Section key={section.heading} section={section} />
          ))}
        </article>

        <p className="mt-12 border-t pt-6 text-muted-foreground text-sm">
          This page was written with the help of AI. The Quran and hadith quotes
          come directly from Criterion&apos;s library, and each one links to its
          source. For a ruling on your own situation, please ask a scholar you
          trust.
        </p>

        <div className="mt-8">
          <ChatCTA
            buttonText="Ask Criterion"
            description={`Start with: “${question.chatQuestion}”`}
            href={`/?query=${encodeURIComponent(question.chatQuestion)}`}
            title="Have more questions?"
          />
        </div>

        <nav aria-label="Related pages" className="mt-12">
          <h2 className="mb-4 font-semibold text-xl">Keep reading</h2>
          <ul className="space-y-2">
            {QUESTIONS.filter((other) => other.slug !== slug).map((other) => (
              <li key={other.slug}>
                <Link
                  className="hover:underline"
                  href={`/questions/${other.slug}`}
                >
                  {other.title}
                </Link>
              </li>
            ))}
            {question.relatedTopics.map((topicSlug) => (
              <li key={topicSlug}>
                <Link className="hover:underline" href={`/topics/${topicSlug}`}>
                  {getTopicBySlug(topicSlug)?.title} in the Quran and hadith
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}

function Section({ section }: { section: QuestionSection }) {
  return (
    <section className="mt-10 space-y-4">
      <h2 className="font-semibold text-2xl">{section.heading}</h2>
      {section.content.map((block) => {
        if (typeof block === "string") {
          return (
            <p className="leading-relaxed" key={block}>
              {block}
            </p>
          );
        }
        return "ref" in block ? (
          <SourceQuote key={block.ref} quote={block} />
        ) : (
          <Phrase key={block.transliteration} phrase={block} />
        );
      })}
      {section.links && (
        <ul className="space-y-3">
          {section.links.map((link) => (
            <li key={link.href}>
              <a
                className="font-medium underline underline-offset-4"
                href={link.href}
                rel="noopener noreferrer"
                target="_blank"
              >
                {link.label} ↗
              </a>
              <p className="text-muted-foreground">{link.note}</p>
            </li>
          ))}
        </ul>
      )}
      {section.helpline && (
        <p>
          <a
            className="font-medium underline underline-offset-4"
            href="https://findahelpline.com"
            rel="noopener noreferrer"
            target="_blank"
          >
            Find a free helpline in your country ↗
          </a>
        </p>
      )}
    </section>
  );
}

function Phrase({ phrase }: { phrase: QuestionPhrase }) {
  return (
    <div className="space-y-3 rounded-lg border-2 border-primary p-5 text-center">
      <p className="font-arabic text-2xl leading-loose" dir="rtl" lang="ar">
        {phrase.arabic}
      </p>
      <p className="font-medium">{phrase.transliteration}</p>
      <p className="text-muted-foreground">{phrase.meaning}</p>
    </div>
  );
}

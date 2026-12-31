import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { Chat } from "@/components/chat";
import { DEFAULT_CHAT_MODEL } from "@/lib/ai/models";
import { generateUUID } from "@/lib/utils";
import { getRamadanDay, RAMADAN_REFLECTIONS } from "@/lib/ramadan";
import { isBot } from "@/lib/bot-detection";
import { auth } from "../(auth)/auth";
import { createPageMetadata } from "@/lib/seo/metadata";

// Metadata for home page
export const metadata = createPageMetadata({
  title: "Criterion - Quran Powered AI Assistant",
  description: "Ask questions about Islam, the Quran, and Hadith. Get authentic answers from Islamic sources with an AI-powered guide. Grounded in 6,236 Quran verses, 33,339 authentic Hadiths from 10 major collections, and classical Tafsir.",
  path: "/",
  keywords: [
    "Quran search",
    "Islamic questions",
    "learn about Islam",
    "Quran AI",
    "Islamic teachings",
    "understanding Islam",
    "authentic Hadith",
    "Quran tafsir",
    "Islamic guidance",
  ],
});

// The Ramadan reflection is in English only for now
async function getRamadanReflection(
  searchParams: Promise<{ ramadan?: string }>
) {
  if ((await getLocale()) !== "en") return undefined;

  // Outside production, ?ramadan=2 previews day 2
  const previewDay =
    process.env.VERCEL_ENV === "production"
      ? undefined
      : Number((await searchParams).ramadan);
  const timeZone = (await headers()).get("x-vercel-ip-timezone") ?? undefined;
  const day = previewDay || getRamadanDay(new Date(), timeZone);

  return day ? RAMADAN_REFLECTIONS[day - 1] : undefined;
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ramadan?: string }>;
}) {
  // Access dynamic data sources BEFORE using Math.random() (Next.js 15 requirement)
  const userAgent = (await headers()).get('user-agent') || '';
  const cookieStore = await cookies();
  
  const isBotRequest = isBot(userAgent);
  
  // Only check auth for real users, not bots/crawlers
  if (!isBotRequest) {
    const session = await auth();
    if (!session) redirect("/api/auth/guest");
  }

  const modelId = cookieStore.get("chat-model")?.value || DEFAULT_CHAT_MODEL;
  const id = generateUUID();
  const ramadanReflection = await getRamadanReflection(searchParams);

  return (
    <Chat
      autoResume={false}
      id={id}
      initialChatModel={modelId}
      initialMessages={[]}
      initialVisibilityType="private"
      isReadonly={false}
      key={id}
      ramadanReflection={ramadanReflection}
    />
  );
}

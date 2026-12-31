/**
 * Pages that answer the questions seekers search for, at /questions/[slug].
 *
 * Quran and hadith text is never typed here. Each quote is a reference, and the
 * page loads the wording from Criterion's own data. `excerpt` shortens a long
 * passage and must match the source exactly (checked by `pnpm test:questions`).
 */

export type QuestionQuote = {
  // "39:53", "94:5-6" or "bukhari:3470"
  ref: string;
  excerpt?: string;
};

export type QuestionPhrase = {
  arabic: string;
  transliteration: string;
  meaning: string;
};

export type QuestionSection = {
  heading: string;
  // Shown in order: a string is a paragraph
  content: (string | QuestionQuote | QuestionPhrase)[];
  // Ends the section with a link to crisis helplines
  helpline?: boolean;
  links?: { href: string; label: string; note: string }[];
};

export type QuestionPage = {
  slug: string;
  title: string;
  description: string;
  keywords: string[];
  shortAnswer: string;
  sections: QuestionSection[];
  // Sent to the chat when the reader follows the button at the end
  chatQuestion: string;
  relatedTopics: string[];
};

export const QUESTIONS: QuestionPage[] = [
  {
    slug: "how-to-become-muslim",
    title: "How to Become Muslim (Convert to Islam)",
    description:
      "How to become Muslim: what the shahada means, how to say it, whether you need a mosque, and what your first week can look like.",
    keywords: [
      "how to become muslim",
      "how to convert to islam",
      "shahada",
      "revert to islam",
      "new muslim",
    ],
    shortAnswer:
      "You become Muslim by believing that nothing deserves worship except Allah and that Muhammad ﷺ is His Messenger, and saying so sincerely in the words of the shahada. It takes less than a minute. There is no fee, no exam and no waiting list.",
    sections: [
      {
        heading: "The shahada: the words you say",
        content: [
          "This sentence is called the shahada, the testimony of faith. Read the meaning first. If you believe it, say the Arabic slowly. Nobody expects a perfect accent.",
          {
            arabic: "أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ",
            transliteration:
              "Ash-hadu an la ilaha illa Allah, wa ash-hadu anna Muhammadan rasul Allah",
            meaning:
              "I bear witness that nothing deserves worship except Allah, and I bear witness that Muhammad is the Messenger of Allah.",
          },
          "If you said that and meant it, you are Muslim. Welcome.",
        ],
      },
      {
        heading: "What you are agreeing to",
        content: [
          "The first half means you worship Allah alone. You can speak to Him directly, with nobody in between. The second half means you accept Muhammad ﷺ as His final Messenger and take his teaching as your guide. When he was asked what faith is, he said:",
          {
            ref: "nawawi40:2",
            excerpt:
              "It is that you believe in Allah and His angels and His Books and His Messengers and in the Last Day, and in fate (qadar), both in its good and in its evil aspects.",
          },
          "Those Messengers include Abraham, Moses and Jesus, peace be upon them. If you grew up loving them, you keep that love.",
        ],
      },
      {
        heading: "Not sure yet?",
        content: [
          "Then keep asking. Nobody can make this choice for you, and a partner, a friend or a wedding date shouldn't rush you into saying something you don't believe.",
          { ref: "2:256" },
          "But if you do believe and are only waiting to feel ready, you don't have to. People often think they must learn to pray, read the whole Quran or fix their life first. All of that comes after.",
        ],
      },
      {
        heading: "Can I convert to Islam without a mosque or witnesses?",
        content: [
          "Yes. Your Islam is between you and Allah, and He hears you in your bedroom as well as anywhere else.",
          "A mosque is still worth visiting. You can call or email ahead and say, “I'd like to become Muslim” or “I've just become Muslim.” Usually someone will sit with you, repeat the words with you and answer questions. You can also ask for a certificate, which may be needed later for marriage or Hajj.",
        ],
      },
      {
        heading: "Are my past sins forgiven?",
        content: [
          "Yes. Amr ibn al-As had been a bitter enemy of the Prophet ﷺ. When he came to accept Islam, he held back his hand and asked for one thing first: to be forgiven. The Prophet ﷺ told him:",
          {
            ref: "muslim:121",
            excerpt:
              "Are you not aware of the fact that Islam wipes out all the previous (misdeeds)?",
          },
        ],
      },
      {
        heading: "What to do after converting to Islam",
        content: [
          "Start with a full shower or bath, washing your whole body with the intention of purifying yourself. This is called ghusl. Scholars differ on whether a new Muslim must do it or is encouraged to, so it is best to do it.",
          { ref: "abudawud:355" },
          "Then begin learning to pray. There are five prayers a day, and it is normal to need a printed guide or a video beside you for a while. Praying next to other people at a mosque is the easiest way to learn the movements. This is where the Prophet ﷺ started with new Muslims too, and he gave them a short supplication:",
          {
            ref: "riyadussalihin:1469",
            excerpt:
              'Whenever a man entered the fold of Islam, the Prophet (ﷺ) would show him how to perform Salat and then direct him to supplicate: "Allahumm-aghfir li, warhamni, wa-hdini, wa \'afini, warzuqni (O Allah! Forgive me, have mercy on me, guide me, guard me against harm and provide me with sustenance and salvation)."',
          },
        ],
      },
      {
        heading: "The five pillars, at a pace you can keep",
        content: [
          { ref: "bukhari:8" },
          "They don't all arrive on day one. Fasting comes with Ramadan. Zakat is due only if you have enough wealth, and Hajj only if you are able to make the journey.",
          "You may also have habits you know Islam asks you to leave. Be honest with yourself about them and work on them, but don't let them keep you outside the door. A Muslim who is struggling is still a Muslim.",
          {
            ref: "bukhari:39",
            excerpt:
              "Religion is very easy and whoever overburdens himself in his religion will not be able to continue in that way.",
          },
          "And no, you don't have to change your name, unless its meaning goes against Islam.",
        ],
      },
      {
        heading: "Telling your family you're Muslim",
        content: [
          "This is often the hardest part. You don't have to explain everything in one conversation, and you don't have to win an argument. Many parents mostly want to know they aren't losing you. The Quran asks for kindness even when parents push against your faith:",
          { ref: "31:15" },
          "If telling them could put you in danger or leave you without a home, you can keep it private for now. Put your safety first and find one person you trust, perhaps through a local mosque or a support group for new Muslims.",
        ],
      },
      {
        heading: "Learning with other people",
        content: [
          "You don't have to do this alone. New Beginnings is a UK charity for new Muslims and people thinking about Islam. These two are free, and Peer Connect is not counselling or a crisis line.",
        ],
        links: [
          {
            href: "https://beginnings.org.uk/events/",
            label: "New Beginnings courses",
            note: "Free classes on Zoom, at UK times.",
          },
          {
            href: "https://beginnings.org.uk/wellbeing/",
            label: "Peer Connect",
            note: "A one-to-one wellbeing call with a volunteer, for converts and people thinking about converting.",
          },
        ],
      },
    ],
    chatQuestion: "I want to become Muslim. Where do I start?",
    relatedTopics: ["faith", "prayer"],
  },
  {
    slug: "does-allah-forgive-all-sins",
    title: "Does Allah Forgive All Sins?",
    description:
      "Does Allah forgive all sins, even major ones or the same sin again and again? What the Quran and hadith say, and how to repent.",
    keywords: [
      "does allah forgive all sins",
      "will allah forgive me",
      "major sins in islam",
      "how to repent in islam",
      "tawbah",
    ],
    shortAnswer:
      "Yes. There is no sin so big, and no number of sins so high, that Allah will not forgive a person who sincerely turns back to Him before death. That includes the one you are thinking of right now.",
    sections: [
      {
        heading: "Who this promise is for",
        content: [
          "It is easy to believe that Allah forgives people in general and still feel that you are the exception. Look at who this verse is speaking to. It is addressed to people who have already gone too far, and Allah still calls them “My servants”.",
          { ref: "39:53-54" },
        ],
      },
      {
        heading: "Does Allah forgive major sins?",
        content: [
          "Yes. The Prophet ﷺ told of a man who had murdered ninety-nine people and wondered if he could still repent. A monk told him no, so he killed the monk too. He kept asking, until someone pointed him towards another town. He died on the road, before he had done anything except set out.",
          { ref: "bukhari:3470", excerpt: "So he was forgiven." },
          "He hadn't arrived. He was only facing the right way.",
          { ref: "tirmidhi:3540" },
        ],
      },
      {
        heading: "Does Allah forgive shirk?",
        content: [
          "Yes, if the person repents of it before death. Shirk means worshipping anyone or anything alongside Allah, and it is the most serious sin in Islam. This is the verse people worry about:",
          { ref: "4:48" },
          "Scholars explain that it is about a person who dies in that state without repenting. Many of the Prophet's own companions had worshipped idols before Islam. Another passage names shirk, murder and unlawful sex together, and then makes an exception for those who repent:",
          { ref: "25:68-70" },
          "The last verse promises more than a clean slate. It says the bad deeds themselves are replaced with good.",
        ],
      },
      {
        heading: "How to repent in Islam",
        content: [
          "You don't need to confess to anyone or find special words. Talk to Allah in your own language. Scholars describe three things that make repentance sincere: you stop, you regret it, and you intend not to go back.",
          { ref: "3:135" },
          "If you hurt someone, there is a fourth: put it right. Pay back the money, correct the lie, ask for their forgiveness.",
          { ref: "bukhari:2449" },
          "Sometimes telling the person would only cause new harm. If you aren't sure, ask a scholar you trust before you act.",
        ],
      },
      {
        heading: "What if I keep repeating the same sin?",
        content: [
          "Then keep coming back to Allah. If you meant it when you repented, slipping later doesn't turn that repentance into a lie. The Prophet ﷺ described exactly this:",
          { ref: "bukhari:7507" },
          "The last line can sound like permission. Scholars explain that it isn't. It means that as long as a person keeps sincerely repenting, Allah keeps forgiving.",
          "It also helps to be practical. Notice when it usually happens, where you are and who you're with, and change one of those things.",
        ],
      },
      {
        heading: "When is it too late?",
        content: [
          "When death arrives. Until then the door is open, but none of us knows how long that is.",
          { ref: "4:17-18" },
        ],
      },
      {
        heading: "What if I don't feel forgiven?",
        content: [
          "Forgiveness doesn't depend on a feeling. Guilt did its job when it brought you back, and you don't have to keep punishing yourself to prove you're sorry. Think instead about how your return is received. Picture a traveller who has lost his camel in the desert, and then finds it:",
          { ref: "bukhari:6309" },
          "If the guilt has become so heavy that you are thinking about hurting yourself, please contact emergency services or a helpline now, and tell someone near you.",
        ],
        helpline: true,
      },
    ],
    chatQuestion: "How do I sincerely repent to Allah?",
    relatedTopics: ["forgiveness", "trust-in-allah"],
  },
  {
    slug: "quran-verses-for-anxiety",
    title: "Quran Verses and Surahs for Anxiety",
    description:
      "Quran verses for anxiety, chosen by what you are feeling, with authentic supplications and honest advice on when to get help.",
    keywords: [
      "quran verses for anxiety",
      "surah for anxiety",
      "dua for anxiety",
      "quran for stress",
      "islam and anxiety",
    ],
    shortAnswer:
      "If you need something right now, read 94:5-6 slowly: “with hardship [will be] ease.” The Quran doesn't name one surah as the cure for anxiety, but many verses speak to it. They are grouped below by what you might be feeling.",
    sections: [
      {
        heading: "Which surah should I read for anxiety?",
        content: [
          "Two short ones are a good place to begin: Ad-Duha (93) and Ash-Sharh (94). They sit side by side, take about two minutes to read together, and were both revealed to comfort the Prophet ﷺ. You'll find lines from each below.",
        ],
      },
      {
        heading: "My mind won't stop",
        content: [
          { ref: "13:28" },
          "Remembrance can be very small. Put the phone down, breathe out, and say SubhanAllah (glory be to Allah) slowly, a few times, paying attention to the words. If your mind wanders off after ten seconds, that's fine. Bring it back and carry on.",
        ],
      },
      {
        heading: "I can't see this ending",
        content: [
          "These words first came to comfort the Prophet ﷺ himself. The promise is made, and then made again straight away:",
          { ref: "94:5-6" },
          "Notice the word “with”. The ease isn't only waiting at the far end. Some of it is already here, even if it is just one person who checks on you or one night of better sleep.",
        ],
      },
      {
        heading: "It's too much for me",
        content: [
          "This verse starts with a reassurance and turns into a prayer. You can use the second half word for word as your own.",
          { ref: "2:286" },
        ],
      },
      {
        heading: "I'm scared of what's coming",
        content: [
          "Money, results, a diagnosis, a court date. The first passage here comes in the middle of verses about divorce, when a person's whole future can feel unsettled. The second is what the believers said when they heard that an army had gathered against them.",
          {
            ref: "65:2-3",
            excerpt:
              "And whoever fears Allah - He will make for him a way out And will provide for him from where he does not expect. And whoever relies upon Allah - then He is sufficient for him.",
          },
          { ref: "3:173" },
          "Relying on Allah doesn't mean doing nothing. Do the next thing that is in your hands, such as making the call or opening the letter, and leave the outcome with Him.",
        ],
      },
      {
        heading: "I feel like Allah has left me",
        content: [
          "Revelation once paused for a while, and people taunted the Prophet ﷺ that he had been abandoned. This was the answer:",
          { ref: "93:3-5" },
        ],
      },
      {
        heading: "Duas for anxiety and worry",
        content: [
          "The Prophet ﷺ used to ask for protection from worry itself:",
          {
            ref: "bukhari:6369",
            excerpt:
              "O Allah! I seek refuge with You from worry and grief, from incapacity and laziness, from cowardice and miserliness, from being heavily in debt and from being overpowered by (other) men.",
          },
          "And this is what Prophet Jonah (Yunus), peace be upon him, called out from the darkness inside the whale:",
          { ref: "21:87-88" },
        ],
      },
      {
        heading: "Does anxiety mean my faith is weak?",
        content: [
          "No. If someone told you that, they were wrong. Prophet Jacob (Yaqub), peace be upon him, grieved for his son Joseph for years, and his faith was not weak. He took his pain to Allah:",
          { ref: "12:86" },
          "And what you are going through is not wasted:",
          { ref: "bukhari:5641" },
        ],
      },
      {
        heading: "When verses aren't the only thing you need",
        content: [
          "If anxiety is affecting your sleep, your work or the people you love, see a doctor or a therapist. Treatment doesn't compete with prayer. The Prophet ﷺ taught that illnesses have treatments, so looking for one is part of trusting Allah.",
          { ref: "bukhari:5678" },
          "If you are thinking about hurting yourself, please contact emergency services or a helpline now, and tell someone near you.",
        ],
        helpline: true,
      },
    ],
    chatQuestion: "I feel anxious. What does the Quran say that can help me?",
    relatedTopics: ["patience", "trust-in-allah"],
  },
  {
    slug: "jesus-in-islam",
    title: "What Does Islam Say About Jesus?",
    description:
      "Who is Jesus in Islam? His birth, his miracles, the crucifixion and his return, in the words of the Quran and hadith.",
    keywords: [
      "jesus in islam",
      "what does islam say about jesus",
      "do muslims believe in jesus",
      "isa in the quran",
      "mary in islam",
    ],
    shortAnswer:
      "Muslims believe in Jesus (Isa in Arabic), peace be upon him, and love him. Islam teaches that he is the Messiah, born to the Virgin Mary, and one of the greatest messengers of God. It also teaches that he is not God or the son of God, that he was not crucified, and that he will return.",
    sections: [
      {
        heading: "His birth",
        content: [
          "If you know the Christmas story, parts of this will sound familiar. An angel comes to Mary (Maryam) with news of a son, and she asks how that could be possible.",
          { ref: "3:45-47" },
          "Mary has a whole surah named after her, the nineteenth. For Muslims, the virgin birth shows what God can do. It doesn't make Jesus divine, and the Quran answers that point by looking back to Adam, who had no father or mother at all:",
          { ref: "3:59" },
        ],
      },
      {
        heading: "His miracles",
        content: [
          "The Quran describes Jesus healing the blind and giving life to the dead. Look for the phrase that keeps returning: “by permission of Allah”.",
          { ref: "3:49" },
          "It also tells of a miracle you won't find in the four Gospels. When Mary comes home with her baby and her people accuse her, the newborn Jesus speaks up:",
          { ref: "19:30-33" },
        ],
      },
      {
        heading: "Is Jesus the son of God in Islam?",
        content: [
          "Muslims say no, and this is the real difference with Christianity, so it is better to be open about it. Islam teaches that God is one, without partner or child, and that Jesus called people to worship God just as every prophet did.",
          { ref: "4:171" },
          "Notice that the same verse calls him the Messiah, a messenger and God's word. The Quran corrects a belief about Jesus while still honouring him.",
        ],
      },
      {
        heading: "Was Jesus crucified, according to the Quran?",
        content: [
          "The Quran says he was not killed, and that God raised him up.",
          { ref: "4:157-158" },
          "So Muslims don't believe that Jesus died for people's sins. In Islam, each person turns to God directly and is forgiven by His mercy.",
        ],
      },
      {
        heading: "Will Jesus return in Islam?",
        content: [
          "Yes. Muslims are waiting for Jesus too. The Prophet Muhammad ﷺ said he will return before the end of time and rule with justice:",
          {
            ref: "bukhari:3448",
            excerpt:
              "By Him in Whose Hands my soul is, surely (Jesus,) the son of Mary will soon descend amongst you and will judge mankind justly (as a Just Ruler); he will break the Cross and kill the pigs and there will be no Jizya (i.e. taxation taken from non Muslims). Money will be in abundance so that nobody will accept it, and a single prostration to Allah (in prayer) will be better than the whole world and whatever is in it.",
          },
          "Some of this may be hard to read if you are Christian. Scholars explain the breaking of the cross as Jesus himself ending the belief that he was crucified and should be worshipped.",
        ],
      },
      {
        heading: "Do Muslims believe in Jesus?",
        content: [
          "Yes. A person can't be Muslim and reject Jesus. When Muslims say his name they add “peace be upon him”, and many name their sons Isa and their daughters Maryam. The Prophet Muhammad ﷺ spoke of him as family:",
          { ref: "bukhari:3443" },
          "If you'd like to read more for yourself, start with Surah Maryam, chapter 19 of the Quran.",
        ],
      },
    ],
    chatQuestion: "What does Islam teach about Jesus?",
    relatedTopics: ["prophets", "faith"],
  },
  {
    slug: "losing-faith-in-islam",
    title: "Losing Faith in Islam? Where to Start",
    description:
      "Doubting Islam, or feeling nothing when you pray? What the Quran and hadith say about doubt and low faith, and small ways back.",
    keywords: [
      "losing faith in islam",
      "doubts about islam",
      "low iman",
      "feeling far from allah",
      "waswas about faith",
    ],
    shortAnswer:
      "Doubting, or feeling nothing when you pray, doesn't mean your faith is gone. People who lived beside the Prophet ﷺ went through it and told him so, and he didn't turn them away. You don't have to solve everything today. Keep one small thing going, and tell one person you trust.",
    sections: [
      {
        heading: "Is it normal to have doubts about Islam?",
        content: [
          "Yes, and you're not the first. Some of the Prophet's companions came to him with thoughts so bad that they couldn't say them out loud. You might expect him to be angry. He asked if they had really felt that, and then he said:",
          { ref: "muslim:132" },
          "Scholars explain that their horror at those thoughts came from the faith in their hearts. The fact that this bothers you matters. A thought you never wanted is not the same as something you believe.",
        ],
      },
      {
        heading: "When you have a real question",
        content: [
          "Ask it. Prophet Abraham (Ibrahim), peace be upon him, believed in Allah and still asked to see something that would settle his heart.",
          { ref: "2:260" },
          "Try writing your question as one clear sentence. “Everything feels wrong” is hard to answer, but “Why does the Quran say this?” is not. Then take it to someone with knowledge who doesn't get defensive. If the first person shuts you down, that tells you about them, not about whether an answer exists.",
        ],
      },
      {
        heading: "When it's the same thought on repeat",
        content: [
          "Some doubts aren't really questions. You answer them and they are back an hour later. The Prophet ﷺ knew about these too, and his advice was to turn to Allah and stop following the thought:",
          { ref: "bukhari:3276" },
          "If thoughts like this are constant and distressing, or you find yourself repeating prayers or washing to make them stop, please talk to a doctor or therapist. It may be a form of OCD, which can be treated. It isn't a verdict on your faith.",
        ],
      },
      {
        heading: "When you feel nothing in prayer",
        content: [
          "Hanzala, one of the Prophet's scribes, was sure he had become a hypocrite. Beside the Prophet ﷺ his heart was full, and then he went home to his family and his work and it faded. He told Abu Bakr, who said the same thing happened to him. So they went to the Prophet ﷺ together, and he said:",
          {
            ref: "muslim:2750",
            excerpt:
              "By Him in Whose Hand is my life, if your state of mind remains the same as it is in my presence and you are always busy in remembrance (of Allah), the Angels will shake hands with you in your beds and in your paths but, Hanzala, time should be devoted (to the worldly affairs) and time (should be devoted to prayer and meditation).",
          },
          "Nobody lives at that height all the time. A flat month, or a flat year, can still be part of a life of faith.",
        ],
      },
      {
        heading: "When it started with being hurt",
        content: [
          "Sometimes doubt starts with a loss, a prayer that seemed to go unanswered, or a religious person who was cruel. If that is your story, an argument about theology probably won't help much. The hurt needs care first.",
          "What people did in the name of Islam is not the same as what Allah asked of them. You are allowed to be angry at the first and still talk to Him about it.",
        ],
      },
      {
        heading: "When you think you've gone too far",
        content: [
          "Maybe you stopped praying years ago. The way back is shorter than it looks from where you're standing.",
          { ref: "39:53" },
          {
            ref: "bukhari:7405",
            excerpt:
              "and if he comes one span nearer to Me, I go one cubit nearer to him; and if he comes one cubit nearer to Me, I go a distance of two outstretched arms nearer to him; and if he comes to Me walking, I go to him running.",
          },
        ],
      },
      {
        heading: "Something small for today",
        content: [
          "Pray the next prayer. Only the next one, even if your heart isn't in it. Or read a few verses in a language you understand. Then do it again tomorrow.",
          { ref: "bukhari:6465" },
          "If you can't manage that yet, say this. The Prophet ﷺ himself said it often:",
          {
            ref: "tirmidhi:3522",
            excerpt:
              "O Changer of the hearts, make my heart firm upon Your religion (Yā Muqallibal-qulūb, thabbit qalbī `alā dīnik).",
          },
          "In the Quran, a verse about hearts growing hard is followed by one about dead land coming back to life:",
          { ref: "57:16-17" },
        ],
      },
      {
        heading: "Please don't carry this alone",
        content: [
          "Tell one person: a friend, a sibling, an imam you feel safe with. You can start with “I've been struggling with my faith and I just need you to listen.”",
          "If you feel hopeless or are thinking about hurting yourself, please contact emergency services or a helpline now.",
        ],
        helpline: true,
      },
    ],
    chatQuestion:
      "I am struggling with doubts about my faith. Can you help me?",
    relatedTopics: ["faith", "forgiveness"],
  },
];

export function getQuestionBySlug(slug: string): QuestionPage | undefined {
  return QUESTIONS.find((question) => question.slug === slug);
}

const VERSE_REF = /^(\d+):(\d+)(?:-(\d+))?$/;
const HADITH_REF = /^([a-z0-9]+):(\d+)$/;

export type ParsedQuoteRef =
  | { type: "quran"; surah: number; start: number; end: number }
  | { type: "hadith"; collection: string; number: number };

export function parseQuoteRef(ref: string): ParsedQuoteRef {
  const verse = VERSE_REF.exec(ref);
  if (verse) {
    const start = Number(verse[2]);
    return {
      type: "quran",
      surah: Number(verse[1]),
      start,
      end: verse[3] ? Number(verse[3]) : start,
    };
  }
  const hadith = HADITH_REF.exec(ref);
  if (hadith) {
    return {
      type: "hadith",
      collection: hadith[1],
      number: Number(hadith[2]),
    };
  }
  throw new Error(`Invalid quote reference: ${ref}`);
}

/** Shortens a passage to its excerpt, marking what was left out with "…". */
export function applyExcerpt(text: string, excerpt?: string): string {
  const start = excerpt ? text.indexOf(excerpt) : -1;
  if (!excerpt || start === -1) {
    return text;
  }
  const end = start + excerpt.length;
  return `${start > 0 ? "… " : ""}${excerpt}${end < text.length ? " …" : ""}`;
}

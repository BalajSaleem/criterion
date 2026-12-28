import Link from "next/link";
import { useTranslations } from "next-intl";

const LINKS = [
  { href: "/topics/forgiveness", key: "forgiveness" },
  { href: "/topics/patience", key: "patience" },
  { href: "/topics/trust-in-allah", key: "trustInAllah" },
  { href: "/topics/prayer", key: "prayer" },
  { href: "/quran/2/255", key: "ayatAlKursi" },
  { href: "/quran/1", key: "alFatihah" },
  { href: "/quran/18", key: "alKahf" },
  { href: "/quran/36", key: "yaSin" },
] as const;

export function ExploreLinks() {
  const t = useTranslations("explore");

  return (
    <nav
      aria-label={t("label")}
      className="flex max-w-2xl flex-wrap justify-center gap-x-4 gap-y-1 text-muted-foreground text-sm"
      data-testid="explore-links"
    >
      {LINKS.map(({ href, key }) => (
        <Link
          className="py-1 transition-colors hover:text-foreground hover:underline"
          href={href}
          key={href}
        >
          {t(key)}
        </Link>
      ))}
    </nav>
  );
}

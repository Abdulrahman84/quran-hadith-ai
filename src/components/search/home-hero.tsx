import type { TranslationKey } from "@/lib/i18n";

type HomeHeroProps = {
  t: (key: TranslationKey) => string;
};

// Kept short so the question box sits near the top of a phone screen. The
// lede only shows where there is room for it.
export function HomeHero({ t }: HomeHeroProps) {
  return (
    <>
      <h1 className="home-title animate-rise">{t("home.title")}</h1>
      <p className="home-lede animate-rise [animation-delay:60ms]">{t("home.lede")}</p>
    </>
  );
}

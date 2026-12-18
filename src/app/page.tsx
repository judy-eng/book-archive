import Folders from "@/components/Folders";
import GeulbutAsk from "@/components/GeulbutAsk";
import HomeWindow from "@/components/HomeWindow";
import PhraseHero from "@/components/PhraseHero";
import RecentQuotes from "@/components/RecentQuotes";
import TodayQuote from "@/components/TodayQuote";

export default function Home() {
  return (
    <HomeWindow>
      <div>
        <p className="text-lg opacity-50">필사 아카이브</p>
        <h1 className="text-3xl font-bold">오늘</h1>
      </div>
      <PhraseHero />
      <TodayQuote />
      <GeulbutAsk />
      <Folders />
      <section>
        <h2 className="mb-3 font-medium">최근 문장</h2>
        <RecentQuotes />
      </section>
    </HomeWindow>
  );
}

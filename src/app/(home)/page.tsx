import Folders from "@/components/Folders";
import GeulbutAsk from "@/components/GeulbutAsk";
import HomeWindow from "@/components/HomeWindow";
import RecentQuotes from "@/components/RecentQuotes";
import TodayQuote from "@/components/TodayQuote";

export default function Home() {
  return (
    <HomeWindow>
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

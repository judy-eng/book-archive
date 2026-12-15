import GeulbutAsk from "@/components/GeulbutAsk";
import TodayQuote from "@/components/TodayQuote";
import RecentQuotes from "@/components/RecentQuotes";

export default function Home() {
  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">필사 아카이브</h1>
      <p className="mb-6 opacity-70">필사한 문장을 모으고, 필요한 순간에 다시 만나요.</p>
      <TodayQuote />
      <GeulbutAsk />
      <h2 className="mb-3 font-medium">최근 문장</h2>
      <RecentQuotes />
    </>
  );
}

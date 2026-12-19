import GeulbutAsk from "@/components/GeulbutAsk";
import HomeShelf from "@/components/HomeShelf";
import NotebookTable from "@/components/NotebookTable";
import TodayQuote from "@/components/TodayQuote";

export default function Home() {
  return (
    <div className="flex w-full flex-col gap-20 px-6 py-12 sm:px-14 sm:py-16">
      <div className="grid items-start gap-14 lg:grid-cols-[24rem_1fr]">
        <TodayQuote />
        <GeulbutAsk />
      </div>
      <div className="grid items-start gap-16 lg:grid-cols-2">
        <HomeShelf />
        <NotebookTable />
      </div>
    </div>
  );
}

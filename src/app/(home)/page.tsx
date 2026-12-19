import GeulbutAsk from "@/components/GeulbutAsk";
import HomeShelf from "@/components/HomeShelf";
import NotebookTable from "@/components/NotebookTable";
import TodayQuote from "@/components/TodayQuote";

export default function Home() {
  return (
    <div className="flex w-full flex-col gap-10 px-4 py-6 sm:px-8">
      <div className="grid items-start gap-8 lg:grid-cols-[24rem_1fr]">
        <TodayQuote />
        <GeulbutAsk />
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-2">
        <HomeShelf />
        <NotebookTable />
      </div>
    </div>
  );
}

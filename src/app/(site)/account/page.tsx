import AccountPanel from "@/components/AccountPanel";

export default function AccountPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">계정</h1>
      <AccountPanel />
    </div>
  );
}

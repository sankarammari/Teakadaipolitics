import { Suspense } from "react";
import { BrandMark } from "@/components/common/BrandMark";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata = { title: "உள்நுழைவு" };

export default function AdminLoginPage() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-rule bg-card p-7 shadow-sm">
        <BrandMark size="md" />
        <h1 className="headline mt-6 text-[1.6rem]">Admin உள்நுழைவு</h1>
        <p className="mt-1 text-sm text-ink-soft">செய்திகளை நிர்வகிக்க உங்கள் staff கணக்கில் உள்நுழையுங்கள்.</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}

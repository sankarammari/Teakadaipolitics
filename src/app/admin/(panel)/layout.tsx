import { ShieldAlert } from "lucide-react";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { getStaff } from "@/lib/supabase/server";
import { signOut } from "../actions";

/** Every admin screen except login: signed in AND listed in public.staff. */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { staff, signedIn } = await getStaff();
  if (!signedIn) redirect("/admin/login");

  if (!staff) {
    return (
      <div className="grid min-h-dvh place-items-center px-4">
        <div className="max-w-md rounded-2xl border border-rule bg-card p-7 text-center">
          <ShieldAlert className="mx-auto size-9 text-opinion" aria-hidden />
          <h1 className="headline mt-3 text-2xl">அனுமதி இல்லை</h1>
          <p className="mt-2 text-ink-soft">
            இந்தக் கணக்கு staff பட்டியலில் இல்லை. ஒரு admin உங்களைச் சேர்த்த பிறகு மீண்டும் உள்நுழையுங்கள்.
          </p>
          <form action={signOut} className="mt-5">
            <button className="rounded-full border-2 border-ink px-5 py-2 font-semibold hover:bg-night hover:text-on-night">
              வெளியேறு
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
      <AdminNav email={staff.email} role={staff.role} />
      <div className="min-w-0 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
    </div>
  );
}

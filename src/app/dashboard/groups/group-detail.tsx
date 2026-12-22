import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import GroupPanel from "./group-panel";

export default async function GroupDetail({ id }: { id: string }) {
  const client = await createClient();
  const { data, error } = await client.from("sharing_groups")
    .select("id,revision,provider,price_idr,capacity,occupied,group_bookings(id,email,amount,status,booked_at,resolved_at)")
    .eq("id", id).order("booked_at", { referencedTable: "group_bookings", ascending: false })
    .maybeSingle();
  return (
    <>
      <Link className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline" href="/dashboard?tab=groups">
        <ArrowLeft size={16} /> Semua grup
      </Link>
      {error || !data ? (
        <p role="alert">Detail grup tidak tersedia. Kembali ke daftar dan coba lagi.</p>
      ) : <GroupPanel key={data.id} group={data} bookings={data.group_bookings} />}
    </>
  );
}

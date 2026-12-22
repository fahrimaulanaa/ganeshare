import { createClient } from "@/lib/supabase/server";
import ReviewList, { type Proof } from "./review-list";

export default async function ProofQueue() {
  const client = await createClient();
  const { data, error } = await client.from("payment_proofs")
    .select("booking_id,revision,status,reason,submitted_at,reviewed_at,group_bookings!inner(email,amount,group_id,sharing_groups!inner(provider))")
    .order("submitted_at", { ascending: false })
    .overrideTypes<Proof[], { merge: false }>();
  return (
    <section className="rounded-[26px] bg-white p-5 shadow-sm sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold">Bukti pembayaran</h2>
        <a href="/dashboard?tab=payments" className="text-sm font-bold text-blue-700">Muat ulang</a>
      </div>
      {error ? <p role="alert">Daftar bukti gagal dimuat.</p> : <ReviewList proofs={data} />}
    </section>
  );
}

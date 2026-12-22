import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await createClient();
  // The security-invoker view limits results to bookings owned by the active session.
  const booking = await client.from("my_payments").select("status").eq("id", id).maybeSingle();
  if (booking.error) return new Response(null, { status: 503 });
  if (!booking.data) return new Response(null, { status: 404 });
  const proof = await client.from("payment_proofs").select("status,revision").eq("booking_id", id).maybeSingle();
  if (proof.error) return new Response(null, { status: 503 });
  return Response.json({
    status: booking.data.status, proof: proof.data?.status ?? null, revision: proof.data?.revision ?? null
  }, { headers: { "Cache-Control": "private, no-store" } });
}

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { activeStudent } from "@/lib/supabase/access";
import { normalizeProof } from "@/lib/proof-image";
import { openProof, sealProof } from "@/lib/group-secrets";

type Context = { params: Promise<{ id: string }> };
const fail = (status: number, message: string) => Response.json({ message }, { status });
const max = 5 * 1024 * 1024;

async function session() {
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  const student = !error && await activeStudent(client, data.user);
  return student ? { client, admin: student.isAdmin } : null;
}

export async function POST(request: Request, { params }: Context) {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null" || new URL(origin).host !== request.headers.get("host") ||
      request.headers.get("sec-fetch-site") === "cross-site") return fail(403,"Permintaan ditolak.");
  const auth = await session();
  if (!auth || auth.admin) return fail(403,"Masuk kembali sebagai mahasiswa.");
  const { id } = await params;
  const { client } = auth;
  const { data } = await client.from("my_payments").select("id").eq("id",id).eq("status","booked").maybeSingle();
  if (!data) return fail(409,"Booking tidak tersedia untuk unggahan.");
  const reader = request.body?.getReader();
  if (!reader || Number(request.headers.get("content-length")) > max) return fail(413,"Ukuran maksimal 5 MB.");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > max) {
      await reader.cancel();
      return fail(413,"Ukuran maksimal 5 MB.");
    }
    chunks.push(value);
  }
  const image = await normalizeProof(Buffer.concat(chunks)).catch(() => null);
  if (!image) return fail(422,"Gunakan gambar JPG, PNG atau WebP yang valid. Jika terlalu besar, potong bagian yang tidak diperlukan.");
  const sealed_image = sealProof(id, image);
  const revision = request.headers.get("x-proof-revision");
  const proofs = client.from("payment_proofs");
  const result = revision
    ? await proofs.update({ sealed_image }).eq("booking_id",id).eq("revision",revision)
      .eq("status","rejected").select("revision").maybeSingle()
    : await proofs.insert({ booking_id: id, sealed_image }).select("revision").single();
  if (result.error || !result.data) return fail(409,"Bukti tidak tersimpan. Muat ulang untuk memeriksa status terbaru.");
  revalidatePath("/profile","layout");
  revalidatePath("/dashboard");
  return Response.json({ ok: true });
}

export async function GET(request: Request, { params }: Context) {
  const auth = await session();
  if (!auth?.admin) return new Response(null,{ status: 403 });
  const { id } = await params;
  const revision = new URL(request.url).searchParams.get("revision");
  const { data } = await auth.client.from("payment_proofs").select("sealed_image")
    .eq("booking_id",id).eq("revision",revision).maybeSingle();
  if (!data) return new Response(null,{ status: 404 });
  try {
    return new Response(new Uint8Array(openProof(id,data.sealed_image)), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline" },
    });
  } catch {
    return new Response(null,{ status: 422 });
  }
}

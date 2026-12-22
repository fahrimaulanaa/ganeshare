import LivePayments from "@/components/shared/live-payments";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CreditCard, Layers3, LogOut, Settings } from "lucide-react";
import StudentShell, { myIdentity } from "@/components/shared/student-shell";
import IdentityForm, { PasswordReset } from "./identity-form";
import { activeStudent } from "@/lib/supabase/access";
import { createClient } from "@/lib/supabase/server";
import { formatRupiah } from "@/lib/utils";
import { logout } from "./actions";
import { openDestination } from "@/lib/group-secrets";
import BankForm, { RefundButton } from "./bank-form";

export const metadata = { title: "Profil Saya | Ganeshare" };
const menu = [
  { id: "groups", label: "Grup patungan", icon: Layers3 },
  { id: "account", label: "Pengaturan akun", icon: Settings },
  { id: "payments", label: "Pembayaran", icon: CreditCard },
];
const date = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });

async function History({ payments, userId }: { payments: boolean; userId: string }) {
  const client = await createClient();
  const { data, error } = await client.from("my_payments")
    .select("id,group_id,provider,status,amount,booked_at,paid_at,deadline,eligible,full_in_time")
    .order("booked_at", { ascending: false });
  if (error) return <p role="alert">Riwayat gagal dimuat.</p>;
  const proofs = await client.from("payment_proofs").select("booking_id,status");
  const statuses = new Map(proofs.data?.map(proof => [proof.booking_id, proof.status]));
  const receipts = payments && data.some(row => row.eligible)
    ? await client.from("refund_accounts").select("booking_id,status,reason,resolved_at") : null;
  const destination = receipts ? await loadDestination(userId) : null;
  const saved = new Map(receipts?.data?.map(row => [row.booking_id, row]));
  const rows = payments ? data : data.filter(row => row.status !== "cancelled");
  return (
    <>
      {(rows.some(row => row.status === "booked") || receipts?.data?.some(r => ["pending","processing"].includes(r.status))) && <LivePayments />}
      {payments && <p className="mt-3 rounded-2xl bg-blue-50 p-4 text-sm leading-6 text-blue-900">
        Jika belum semua slot lunas dalam 7 hari sejak pembayaranmu dikonfirmasi, kamu bisa mengajukan pengembalian dana. Atur rekening kapan saja di <Link href="/profile?tab=account" className="font-bold underline">Pengaturan akun</Link>.
      </p>}
      {!rows.length && <div className="py-12 text-center text-sm text-slate-600">
        <p>{payments ? "Belum ada riwayat pembayaran." : "Kamu belum bergabung dengan grup patungan."}</p>
        <Link href="/dashboard" className="mt-3 inline-block font-bold text-blue-700">Lihat grup terbuka</Link>
      </div>}
      <ul className="divide-y divide-slate-100">
        {rows.map(row => (
          <li key={row.id} className="space-y-3 py-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{row.provider} · #{row.group_id.slice(0,8)}</strong>
              <span className="rounded-full bg-slate-100 px-3 py-1.5 font-semibold">
                {row.status === "paid" ? "Lunas" : row.status === "cancelled" ? "Dibatalkan" :
                  proofs.error ? "Periksa status" : statuses.get(row.id) === "pending" ? "Menunggu verifikasi" :
                  statuses.get(row.id) === "rejected" ? "Bukti ditolak" : "Belum bayar"}
              </span>
            </div>
            <p>{formatRupiah(row.amount)} · {row.paid_at ? "Dibayar" : "Dipesan"} {date.format(new Date(row.paid_at ?? row.booked_at))} WIB</p>
            {row.status === "booked" && <Link className="inline-block font-bold text-blue-700" href={`/profile/payments/${row.id}`}>Lihat pembayaran →</Link>}
            {payments && row.status === "paid" && (
              row.full_in_time ? <p className="text-emerald-700">Semua slot lunas tepat waktu.</p>
              : !row.eligible ? <p>Menunggu pelunasan grup hingga {date.format(new Date(row.deadline))} WIB.</p>
              : receipts?.error ? <p role="alert">Status rekening gagal dimuat.</p>
              : saved.has(row.id) ? <RefundStatus receipt={saved.get(row.id)!} />
              : destination === undefined ? <p role="alert">Rekening gagal dimuat.</p>
              : !destination ? <Link className="font-bold text-blue-700" href="/profile?tab=account">Tambahkan rekening untuk mengajukan pengembalian dana</Link>
              : <>
                  <p>Rekening tujuan: {destination.bank} ****{destination.number.slice(-4)}. <Link className="font-bold text-blue-700" href="/profile?tab=account">Edit rekening</Link></p>
                  <RefundButton booking={row.id} revision={destination.revision} />
                </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function RefundStatus({ receipt }: { receipt: { status: string; reason: string | null; resolved_at: string | null } }) {
  const when = receipt.resolved_at ? date.format(new Date(receipt.resolved_at)) + " WIB" : "";
  if (receipt.status === "completed") return <p className="font-semibold text-emerald-700">Dana telah ditransfer. Dicatat pada {when}.</p>;
  if (receipt.status === "rejected") return <p className="break-words text-rose-700">Pengajuan ditolak pada {when}. {receipt.reason}</p>;
  return <p className="font-semibold text-amber-800">{receipt.status === "processing" ? "Pengembalian dana sedang diproses." : "Pengajuan menunggu pemeriksaan admin."}</p>;
}

async function loadDestination(userId: string) {
  const client = await createClient();
  const { data, error } = await client.from("refund_destinations").select("sealed_bank,revision")
    .eq("owner_id", userId).maybeSingle();
  if (error) return undefined;
  if (!data) return null;
  try {
    return { ...openDestination(userId, data.sealed_bank), revision: data.revision as string };
  } catch {
    return undefined;
  }
}

async function RefundSettings({ userId }: { userId: string }) {
  const account = await loadDestination(userId);
  return (
    <section className="mt-7 space-y-4 border-t border-slate-200 pt-6">
      <h3 className="text-lg font-extrabold">Rekening pengembalian dana</h3>
      <p className="leading-6 text-slate-600">Kamu bisa mengubah rekening kapan saja. Perubahan hanya berlaku untuk pengajuan berikutnya.</p>
      {account === undefined ? <p role="alert">Rekening gagal dimuat. Muat ulang halaman.</p> : <BankForm account={account} />}
      <p className="rounded-2xl bg-blue-50 p-4 leading-6 text-blue-900">Jika grup belum lunas dalam 7 hari sejak pembayaranmu dikonfirmasi, ajukan pengembalian dana di <Link className="font-bold underline" href="/profile?tab=payments">Pembayaran</Link>.</p>
    </section>
  );
}

export default async function Profile({ searchParams }: { searchParams: Promise<{ tab?: string; username?: string }> }) {
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  const student = !error && await activeStudent(client, user);
  if (!user || !student) redirect("/login");
  if (student.isAdmin) redirect("/dashboard");
  const { tab, username } = await searchParams;
  const identity = tab === "account" ? await myIdentity() : null;
  const active = menu.find(item => item.id === tab) ?? menu[0];

  return (
    <StudentShell>
      <Link className="inline-flex items-center gap-2 text-sm font-bold text-blue-700" href="/dashboard"><ArrowLeft size={16} /> Kembali ke dashboard</Link>
      <h1 className="mt-4 mb-7 text-3xl font-extrabold tracking-tight">Profil saya</h1>
      <div className="grid items-start gap-6 md:grid-cols-[255px_minmax(0,1fr)]">
        <nav aria-label="Menu profil" className="grid gap-2 rounded-[26px] bg-white p-4 shadow-sm">
          {menu.map(({ id, label, icon: Icon }) => (
            <Link key={id} href={id === "groups" ? "/profile" : "/profile?tab=" + id}
              aria-current={id === active.id ? "page" : undefined}
              className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold hover:bg-blue-50 aria-[current=page]:bg-slate-900 aria-[current=page]:text-white">
              <Icon size={19} /> {label}
            </Link>
          ))}
          <form action={logout}><button className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm font-semibold text-rose-700"><LogOut size={19} /> Keluar</button></form>
        </nav>
        <section className="rounded-[26px] bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-extrabold">{active.label}</h2>
          {active.id === "account" ? (
            <div className="mt-6 space-y-3 text-sm">
              {identity ? <IdentityForm {...identity} choose={username === "choose"} /> : <p role="alert">Profil gagal dimuat.</p>}
              <p className="font-semibold">Email ITB terverifikasi</p>
              <p className="break-all">{student.email}</p>
              <PasswordReset />
              <RefundSettings userId={user.id} />
            </div>
          ) : <History userId={user.id} payments={active.id === "payments"} />}
        </section>
      </div>
    </StudentShell>
  );
}


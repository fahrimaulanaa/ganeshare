import Image from "next/image";
import { Download } from "lucide-react";
import { paymentQr, QRIS_LIMIT } from "@/lib/qris";
import { formatRupiah } from "@/lib/utils";
import { getQrisSettings } from "@/lib/qris-settings";

export default async function QrisPanel({ id, amount }: { id: string; amount: number }) {
  if (amount > QRIS_LIMIT) {
    return <p role="alert">Nominal melebihi batas QRIS {formatRupiah(QRIS_LIMIT)}. Hubungi admin.</p>;
  }
  const settings = await getQrisSettings();
  const qr = settings && await paymentQr(settings.payload, amount).catch(() => null);
  if (!qr) {
    return <p role="alert">QRIS tidak tersedia. Hubungi admin dengan nomor booking #{id.slice(0, 8)}.</p>;
  }
  return (
    <section className="space-y-4 text-center">
      <div>
        <h2 className="text-lg font-extrabold">Bayar dengan QRIS</h2>
      </div>
      <Image unoptimized src={qr.image} alt={`QRIS senilai ${formatRupiah(amount)}`}
        width={296} height={296} className="mx-auto h-auto w-full max-w-[296px] rounded-2xl border border-slate-200" />
      <a href={qr.image} download={`QRIS-${id.slice(0,8)}-${amount}.png`}
        className="inline-flex items-center gap-2 text-sm font-bold text-blue-700 hover:underline">
        <Download size={16} /> Unduh QRIS
      </a>
      <p className="text-left text-sm leading-6 text-slate-600">
        Pindai atau unggah QR di aplikasi pembayaran. Pastikan nama penerima dan nominal
        <strong className="text-slate-900"> {formatRupiah(amount)} </strong>sesuai sebelum membayar.
      </p>
      <p className="rounded-2xl bg-amber-50 p-4 text-left text-sm leading-6 text-amber-950">
        Setelah membayar, tunggu beberapa saat hingga status berubah menjadi Lunas. Jika belum lunas, unggah bukti untuk pemeriksaan admin. Jangan bayar lagi.
      </p>
    </section>
  );
}



import { QrCode } from "lucide-react";
import { getQrisSettings } from "@/lib/qris-settings";
import QrisForm from "./qris-form";

export default async function QrisSettings() {
  const settings = await getQrisSettings();
  return (
    <section className="rounded-[26px] bg-white p-6 shadow-sm sm:p-8">
      <h2 className="flex items-center gap-3 text-xl font-extrabold"><QrCode /> Pengaturan QRIS</h2>
      <p className="mt-3 text-sm leading-6 text-slate-600">
        Gunakan payload asli dari penyedia QRIS. Perubahan berlaku untuk semua tagihan yang belum dibayar saat halaman dimuat ulang.
      </p>
      {settings ? (
        <QrisForm {...settings} />
      ) : <p role="alert" className="mt-5">Pengaturan tidak dapat dibaca. Periksa koneksi dan kunci enkripsi server.</p>}
    </section>
  );
}

import EmailForm from "../email-form";

export const metadata = { title: "Verifikasi Email | Ganeshare", referrer: "no-referrer" as const };

export default function Page() {
  return <EmailForm type="signup" />;
}

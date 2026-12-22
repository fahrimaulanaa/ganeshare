import EmailForm from "../email-form";

export const metadata = { title: "Reset Password | Ganeshare", referrer: "no-referrer" as const };

export default function Page() {
  return <EmailForm type="recovery" />;
}

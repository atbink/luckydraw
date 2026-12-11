import { redirect } from "next/navigation";

export default function HomePage() {
  const defaultCode = process.env.NEXT_PUBLIC_DEFAULT_EVENT_CODE || "GALA-2026";
  redirect(`/stage/${defaultCode}`);
}

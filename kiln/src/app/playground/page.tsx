import { redirect } from "next/navigation";
import { modules } from "@/lib/curriculum";

export default function PlaygroundIndex() {
  redirect(`/playground/${modules[0].id}`);
}

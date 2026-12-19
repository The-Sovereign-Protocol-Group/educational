import type { Metadata } from "next";
import { AssessmentView } from "@/components/AssessmentView";

export const metadata: Metadata = { title: "Skill test" };

export default function AssessmentPage() {
  return <AssessmentView />;
}

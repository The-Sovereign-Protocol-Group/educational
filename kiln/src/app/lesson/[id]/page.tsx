import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonView } from "@/components/LessonView";
import { getModule } from "@/lib/curriculum";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const m = getModule(id);
  return { title: m ? `Lesson: ${m.title}` : "Lesson not found" };
}

export default async function LessonPage({ params }: Params) {
  const { id } = await params;
  if (!getModule(id)) notFound();
  return <LessonView moduleId={id} />;
}

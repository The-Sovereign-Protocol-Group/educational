import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlaygroundView } from "@/components/PlaygroundView";
import { getModule } from "@/lib/curriculum";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const m = getModule(id);
  return { title: m ? `Playground: ${m.challenge.title}` : "Challenge not found" };
}

export default async function PlaygroundPage({ params }: Params) {
  const { id } = await params;
  if (!getModule(id)) notFound();
  return <PlaygroundView moduleId={id} />;
}

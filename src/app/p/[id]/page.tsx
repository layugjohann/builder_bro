import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { ProjectScreen } from "@/components/project-screen";

export default function ProjectPage({ params }: PageProps<"/p/[id]">) {
  return (
    <main>
      <AppHeader />
      <Suspense fallback={<p>Loading…</p>}>{params.then(({ id }) => <ProjectScreen id={id} />)}</Suspense>
    </main>
  );
}

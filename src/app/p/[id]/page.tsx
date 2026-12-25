import { Suspense } from "react";
import { ProjectMessage, ProjectScreen } from "@/components/project-screen";

export default function ProjectPage({ params }: PageProps<"/p/[id]">) {
  return (
    <main>
      <Suspense fallback={<ProjectMessage>Loading…</ProjectMessage>}>
        {params.then(({ id }) => <ProjectScreen id={id} />)}
      </Suspense>
    </main>
  );
}

import { ExamplePlan } from "@/components/example-plan";
import { UnitProvider, UnitToggle } from "@/components/units";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import { exampleBDesign, exampleBTargetDimensions } from "@/samples/example-b";
import { exampleCFixedBayDesign, exampleCTooTallTargetDimensions } from "@/samples/example-c";

export default function Home() {
  return (
    <UnitProvider>
      <main>
        <UnitToggle />
        <ExamplePlan
          title="Example A: bookcase"
          design={exampleADesign}
          initialTargetDimensions={exampleATargetDimensions}
        />
        <ExamplePlan title="Example B: desk" design={exampleBDesign} initialTargetDimensions={exampleBTargetDimensions} />
        <ExamplePlan
          title="Example C: bookcase too tall for a plywood sheet"
          design={exampleADesign}
          initialTargetDimensions={exampleCTooTallTargetDimensions}
        />
        <ExamplePlan
          title="Example C: bookcase with one fixed Bay taller than the interior"
          design={exampleCFixedBayDesign}
          initialTargetDimensions={exampleATargetDimensions}
        />
      </main>
    </UnitProvider>
  );
}

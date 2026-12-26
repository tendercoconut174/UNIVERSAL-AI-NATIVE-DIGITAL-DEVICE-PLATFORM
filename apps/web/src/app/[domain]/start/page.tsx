import { StartingCheck } from "@/components/starting-check";
import { about } from "../../of";

export const generateMetadata = about("Find your starting point", () => "A few short calculations show where on the map you should begin.");

export default function StartPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Find your starting point</h1>
      <p className="mt-4 mb-10 text-xl text-soft">A few short calculations. A right answer also settles everything that it builds on, so it goes quickly. You may use paper or a calculator.</p>
      <StartingCheck />
    </div>
  );
}

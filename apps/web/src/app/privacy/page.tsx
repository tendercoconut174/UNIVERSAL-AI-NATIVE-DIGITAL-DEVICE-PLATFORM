import type { Metadata } from "next";
import { CountingChoice } from "@/components/counting-choice";
import { sharing } from "@/lib/site";

export const metadata: Metadata = sharing("What is counted", "Which numbers this site keeps about visits, and how to switch that off.", "/privacy");

export default function Privacy() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">What is counted</h1>
      <div className="prose-lesson mt-6">
        <p>There is no account. Your progress, answers and experiments stay in your browser and are never sent anywhere.</p>
        <p>One exception, only if you switch it on: lessons can offer an AI tutor you can ask questions. It is off unless you opt in on a lesson page. When you ask, your question and a summary of that lesson are sent to an AI provider to write the answer; your progress, your answers and anything that names you are not sent, and questions are not stored on this site. Switch it off again on any lesson page and nothing more is sent. If the tutor is not configured on this deployment, the asking box does not appear at all.</p>
        <p>To see which courses are useful, we count visits. For each page you open we keep its address, the time, how long it was in view, and the country that your connection comes from.</p>
        <p>A cookie with a random number tells us whether a browser has been here before. It lasts one year from your last visit. It is not linked to your name, your network address or your device, and we do not keep any of those with your visits. The numbers are not sold or used for advertising.</p>
      </div>
      <section className="mt-10 border-t pt-8" aria-label="Your choice"><CountingChoice /></section>
    </div>
  );
}

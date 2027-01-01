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
        <p>One exception, only if you switch it on: lessons can offer an AI tutor you can talk through the lesson with. It is off unless you opt in on a lesson page. When you send a message, that message, the recent conversation in that lesson, a summary of the lesson, the guided step you are on and the bench settings as they stand are sent to an AI provider to write the reply; your progress history and anything that names you are not sent, and your messages are not stored on this site. To avoid paying an AI provider twice for the same question, the tutor’s reply may be cached on the server under a hashed key (your question itself is not stored); if semantic caching is switched on, a mathematical fingerprint (embedding) of your question is stored with the reply so a similarly-worded question on the same lesson can reuse it, and the question is sent to Google’s embedding service to compute that fingerprint. The conversation is kept in your browser so it can continue, and you can clear it on the lesson page. The same switch lets the tutor sequence a study session: then a compact summary is sent — counts of what is mastered, due and stuck, repeated-slip tags and the steps on offer — never your progress history; the resulting plan is kept in your browser, and a cached plan may be reused for a similar summary under a hashed key. The same switch lets the tutor write fresh practice for a lesson: then a difficulty level and any repeated-slip tag are sent, the generated items are machine-checked before they are shown and may be cached on the server under a hashed key so another learner at the same level reuses them, and an answer you write is sent only if you ask for feedback on it — that answer is not stored or cached. The same switch lets the tutor route a goal you state in your own words: then that goal and a compact summary — how many lessons you know and a few titles — are sent, the route is built on your device from the map either way, and a cached routing may be reused for a similarly-worded goal under a hashed key (your goal itself is not stored; if semantic caching is on, its embedding is, as with questions). Switch it off again on any lesson or progress page and nothing more is sent. If the tutor is not configured on this deployment, the talking box does not appear at all, and sessions are planned on your device alone.</p>
        <p>To see which courses are useful, we count visits. For each page you open we keep its address, the time, how long it was in view, and the country that your connection comes from.</p>
        <p>A cookie with a random number tells us whether a browser has been here before. It lasts one year from your last visit. It is not linked to your name, your network address or your device, and we do not keep any of those with your visits. The numbers are not sold or used for advertising.</p>
      </div>
      <section className="mt-10 border-t pt-8" aria-label="Your choice"><CountingChoice /></section>
    </div>
  );
}

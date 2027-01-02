export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">You are offline.</h1>
      <p className="mt-3 text-soft">Lessons you have opened before still work. Reconnect for the rest.</p>
    </div>
  );
}

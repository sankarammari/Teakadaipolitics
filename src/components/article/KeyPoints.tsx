/** "In brief" box above the article body. */
export function KeyPoints({ points }: { points?: string[] }) {
  if (!points?.length) return null;
  return (
    <section aria-labelledby="key-points" className="mb-8 rounded-lg bg-tea-light px-5 py-4">
      <h2 id="key-points" className="headline text-[1.3rem]">
        சுருக்கமாக
      </h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-tea">
        {points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
    </section>
  );
}

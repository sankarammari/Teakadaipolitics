import { ArticleBrowser } from "@/components/article/ArticleBrowser";
import { PageIntro } from "@/components/common/PageIntro";
import { repository } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "காப்பகம்",
  description: "Teakadai Politics-இல் முன்பு வெளியான தமிழ்நாட்டு அரசியல் செய்திகளும் பகுப்பாய்வுகளும்.",
  path: "/archive",
});

export default async function ArchivePage() {
  const [articles, categories] = await Promise.all([repository.getArchivedArticles(), repository.getCategories()]);
  return (
    <>
      <PageIntro
        title="காப்பகம்"
        description="முன்பு வெளியான செய்திகளும் பகுப்பாய்வுகளும். அவை வெளியான நாளின் நிலையைக் காட்டுகின்றன; அதன் பிறகு நிலைமை மாறியிருக்கலாம்."
      />
      <div className="container-page">
        {articles.length ? (
          <ArticleBrowser articles={articles} categories={categories} />
        ) : (
          <p className="rounded-xl border border-rule bg-card px-5 py-10 text-center text-ink-soft">காப்பகத்தில் இன்னும் கட்டுரைகள் இல்லை.</p>
        )}
      </div>
    </>
  );
}

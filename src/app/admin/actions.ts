"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { publishChecks, type ArticleInput } from "@/lib/article-input";
import { cleanBlocks, isAllowedImage, isHttpUrl as isUrl } from "@/lib/blocks";
import { estimateReadingTime } from "@/lib/markdown";
import type { Enums, Json, TablesUpdate } from "@/lib/supabase/database.types";
import { createClient, getStaff } from "@/lib/supabase/server";
import { normalizeSettings, type SiteSettings } from "@/lib/site-settings";

/*
 * Admin write actions. Each one runs as the signed-in user, so RLS in the
 * database has the final say (editors can't delete, non-staff can't write);
 * the checks here exist to give clear messages, not as the security boundary.
 */

export type ActionResult = { ok: true; id?: string; updatedAt?: string; note?: string } | { ok: false; error: string };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

async function requireStaff() {
  const { staff } = await getStaff();
  if (!staff) throw new Error("அனுமதி இல்லை: நீங்கள் staff அல்ல.");
  return staff;
}

function fail(error: unknown): ActionResult {
  const message = error instanceof Error ? error.message : String(error);
  if (/duplicate key.*slug/i.test(message)) return { ok: false, error: "இந்த slug ஏற்கெனவே பயன்பாட்டில் உள்ளது. வேறு slug கொடுங்கள்." };
  if (/row-level security|permission denied/i.test(message)) return { ok: false, error: "இந்த மாற்றத்துக்கு உங்களுக்கு அனுமதி இல்லை." };
  return { ok: false, error: message };
}

/** Public pages and the admin lists that show this kind of content. */
function refresh(paths: string[]) {
  for (const p of paths) revalidatePath(p);
  // Headlines, category lists and counts appear on many public pages
  // (home, footer, related stories), so refresh the whole public site.
  revalidatePath("/", "layout");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

const ARTICLE_TOOLS_MIGRATION = "supabase/migrations/20261223090000_article_tools.sql";

/** The database doesn't have the article_tools columns yet. */
const missingArticleTools = (message: string) =>
  /breaking_until|key_points|related_ids/.test(message) && /does not exist|schema cache/i.test(message);

export async function saveArticle(input: ArticleInput): Promise<ActionResult> {
  try {
    const staff = await requireStaff();
    const slug = input.slug.trim();
    const title = input.title.trim();
    if (!title) return { ok: false, error: "தலைப்பு தேவை." };
    if (!SLUG.test(slug)) return { ok: false, error: "Slug: சிறிய ஆங்கில எழுத்துகள், எண்கள், '-' மட்டும் (எ.கா. chennai-rain-update)." };
    if (!input.categoryId) return { ok: false, error: "பிரிவைத் தேர்ந்தெடுங்கள்." };

    const { blocks: content, error: contentError } = cleanBlocks(input.content);
    if (contentError) return { ok: false, error: contentError };
    if (input.status === "published") {
      const missing = publishChecks(input).filter((c) => c.required && !c.ok);
      if (missing.length) return { ok: false, error: `வெளியிட இவை தேவை: ${missing.map((c) => c.label).join(", ")}.` };
    }
    const coverImage = input.coverImage.trim();
    if (coverImage && !isAllowedImage(coverImage)) return { ok: false, error: "அட்டைப் படம்: admin-ல் பதிவேற்றிய படத்தை மட்டும் பயன்படுத்துங்கள்." };
    const credit = {
      author: input.coverCredit.author.trim(),
      license: input.coverCredit.license.trim(),
      sourceUrl: input.coverCredit.sourceUrl.trim(),
    };
    if (credit.sourceUrl && !isUrl(credit.sourceUrl)) return { ok: false, error: "படத்தின் ஆதார இணைப்பு https:// என்று தொடங்க வேண்டும்." };
    if (!credit.author && (credit.license || credit.sourceUrl)) return { ok: false, error: "படத்தை எடுத்தவர் / நிறுவனத்தின் பெயர் தேவை." };

    const sources = input.sources
      .map((s) => ({ label: s.label.trim(), url: s.url.trim() }))
      .filter((s) => s.label || s.url);
    const badSource = sources.find((s) => !s.label || !isUrl(s.url));
    if (badSource) return { ok: false, error: "ஒவ்வொரு ஆதாரத்துக்கும் பெயரும் சரியான https இணைப்பும் தேவை." };

    // Publishing without a date means "now"; a future date schedules it
    const publishedAt =
      input.publishedAt || (input.status === "published" ? new Date().toISOString() : null);

    const row = {
      slug,
      title,
      excerpt: input.excerpt.trim(),
      content: content as unknown as Json,
      content_type: input.contentType,
      category_id: input.categoryId,
      status: input.status,
      is_featured: input.isFeatured,
      trending_score: Math.max(0, Math.round(input.trendingScore || 0)),
      reading_time: estimateReadingTime(content),
      published_at: publishedAt,
      cover_image: coverImage || null,
      cover_alt: input.coverAlt.trim(),
      cover_credit: (credit.author ? credit : null) as unknown as Json,
      seo_title: input.seoTitle.trim() || null,
      seo_description: input.seoDescription.trim() || null,
      sources: sources as unknown as Json,
    };

    const extras = {
      breaking_until: input.breakingUntil,
      key_points: input.keyPoints.map((p) => p.trim()).filter(Boolean),
      related_ids: input.relatedIds.slice(0, 3),
    };

    const supabase = await createClient();
    const write = async (values: typeof row & Partial<typeof extras>) => {
      if (!input.id) return supabase.from("articles").insert({ ...values, author_id: staff.userId }).select("id, updated_at");
      const query = supabase.from("articles").update(values).eq("id", input.id);
      // Only overwrite the version this form was opened with
      return (input.updatedAt ? query.eq("updated_at", input.updatedAt) : query).select("id, updated_at");
    };

    let result = await write({ ...row, ...extras });
    if (result.error && missingArticleTools(result.error.message)) {
      if (extras.breaking_until || extras.key_points.length || extras.related_ids.length)
        return { ok: false, error: `முக்கியச் செய்தி, சுருக்கமாக, தொடர்புடைய கட்டுரைகள் வேலை செய்ய முதலில் ${ARTICLE_TOOLS_MIGRATION}-ஐ Supabase-ல் இயக்குங்கள்.` };
      result = await write(row);
    }
    if (result.error) throw result.error;
    const saved = result.data?.[0];
    if (!saved) {
      return { ok: false, error: "சேமிக்கவில்லை: நீங்கள் திறந்த பிறகு இந்தக் கட்டுரை வேறு இடத்தில் மாற்றப்பட்டது அல்லது நீக்கப்பட்டது. உங்கள் மாற்றங்கள் இந்த உலாவியில் பத்திரமாக உள்ளன; பக்கத்தை மீண்டும் ஏற்றிப் பாருங்கள்." };
    }
    const id = saved.id;

    // Tags: create any new ones, then replace this article's links
    const names = [...new Set(input.tags.map((t) => t.trim()).filter(Boolean))];
    if (names.length) {
      const { error } = await supabase
        .from("tags")
        .upsert(names.map((name) => ({ name, slug: name.toLowerCase().replace(/\s+/g, "-") })), { onConflict: "name", ignoreDuplicates: true });
      if (error) throw error;
    }
    const { data: tagRows, error: tagErr } = names.length
      ? await supabase.from("tags").select("id").in("name", names)
      : { data: [], error: null };
    if (tagErr) throw tagErr;
    const { error: delErr } = await supabase.from("article_tags").delete().eq("article_id", id);
    if (delErr) throw delErr;
    if (tagRows?.length) {
      const { error } = await supabase.from("article_tags").insert(tagRows.map((t) => ({ article_id: id, tag_id: t.id })));
      if (error) throw error;
    }

    refresh(["/admin", "/admin/articles", "/", "/articles", `/articles/${slug}`]);
    return { ok: true, id, updatedAt: saved.updated_at };
  } catch (e) {
    return fail(e);
  }
}

export type BulkAction = "publish" | "draft" | "archive" | "feature" | "unfeature";

/** One change to several articles, from the checkboxes and row buttons in the list. */
export async function bulkUpdateArticles(ids: string[], action: BulkAction): Promise<ActionResult> {
  try {
    await requireStaff();
    if (!ids.length || ids.length > 200) return { ok: false, error: "1 முதல் 200 கட்டுரைகள் வரை தேர்ந்தெடுங்கள்." };
    const supabase = await createClient();
    let targets = ids;
    let note: string | undefined;

    if (action === "publish") {
      // The list has no checklist, so leave out articles that aren't ready
      const { data, error } = await supabase.from("articles").select("id, excerpt, content, published_at").in("id", ids);
      if (error) throw error;
      const ready = (data ?? []).filter((a) => a.excerpt.trim() && Array.isArray(a.content) && a.content.length);
      if (ready.length < ids.length) note = `${ids.length - ready.length} கட்டுரை வெளியிடப்படவில்லை: சுருக்கம் அல்லது உள்ளடக்கம் இல்லை.`;
      if (!ready.length) return { ok: false, error: note ?? "கட்டுரை கிடைக்கவில்லை." };
      targets = ready.map((a) => a.id);
      const undated = ready.filter((a) => !a.published_at).map((a) => a.id);
      if (undated.length) {
        const { error: dateError } = await supabase.from("articles").update({ published_at: new Date().toISOString() }).in("id", undated);
        if (dateError) throw dateError;
      }
    }

    const changes: Record<BulkAction, TablesUpdate<"articles">> = {
      publish: { status: "published" },
      draft: { status: "draft" },
      archive: { status: "archived" },
      feature: { is_featured: true },
      unfeature: { is_featured: false },
    };
    const change = changes[action];
    if (!change) return { ok: false, error: "தெரியாத செயல்." };
    const { data, error } = await supabase.from("articles").update(change).in("id", targets).select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, error: "மாற்ற முடியவில்லை." };
    refresh(["/admin", "/admin/articles"]);
    return { ok: true, note };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteArticle(id: string): Promise<ActionResult> {
  try {
    const staff = await requireStaff();
    if (staff.role !== "admin") return { ok: false, error: "கட்டுரையை நீக்க admin அனுமதி தேவை." };
    const supabase = await createClient();
    const { data, error } = await supabase.from("articles").delete().eq("id", id).select("slug");
    if (error) throw error;
    if (!data?.length) return { ok: false, error: "நீக்க முடியவில்லை." };
    refresh(["/admin", "/admin/articles", "/", "/articles"]);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export interface CategoryInput {
  id?: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export async function saveCategory(input: CategoryInput): Promise<ActionResult> {
  try {
    await requireStaff();
    if (!input.name.trim()) return { ok: false, error: "பெயர் தேவை." };
    if (!SLUG.test(input.slug.trim())) return { ok: false, error: "Slug: சிறிய ஆங்கில எழுத்துகள், எண்கள், '-' மட்டும்." };
    const row = {
      name: input.name.trim(),
      slug: input.slug.trim(),
      description: input.description.trim(),
      sort_order: Math.round(input.sortOrder || 0),
      is_active: input.isActive,
    };
    const supabase = await createClient();
    const { data, error } = input.id
      ? await supabase.from("categories").update(row).eq("id", input.id).select("id")
      : await supabase.from("categories").insert(row).select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, error: "சேமிக்க முடியவில்லை." };
    refresh(["/admin/categories", "/", "/articles"]);
    return { ok: true, id: data[0].id };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Videos
// ---------------------------------------------------------------------------

export interface VideoInput {
  id?: string;
  slug: string;
  title: string;
  description: string;
  youtubeVideoId: string;
  categoryId: string;
  thumbnail: string;
  durationLabel: string;
  isFeatured: boolean;
  isPublished: boolean;
  publishedAt: string;
}

export async function saveVideo(input: VideoInput): Promise<ActionResult> {
  try {
    await requireStaff();
    if (!input.title.trim()) return { ok: false, error: "தலைப்பு தேவை." };
    if (!SLUG.test(input.slug.trim())) return { ok: false, error: "Slug: சிறிய ஆங்கில எழுத்துகள், எண்கள், '-' மட்டும்." };
    if (!input.categoryId) return { ok: false, error: "பிரிவைத் தேர்ந்தெடுங்கள்." };
    const row = {
      slug: input.slug.trim(),
      title: input.title.trim(),
      description: input.description.trim(),
      youtube_video_id: input.youtubeVideoId.trim(),
      category_id: input.categoryId,
      thumbnail: input.thumbnail.trim() || null,
      duration_label: input.durationLabel.trim() || null,
      is_featured: input.isFeatured,
      is_published: input.isPublished,
      published_at: input.publishedAt || new Date().toISOString(),
    };
    const supabase = await createClient();
    const { data, error } = input.id
      ? await supabase.from("videos").update(row).eq("id", input.id).select("id")
      : await supabase.from("videos").insert(row).select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, error: "சேமிக்க முடியவில்லை." };
    refresh(["/admin/videos", "/videos", `/videos/${row.slug}`, "/"]);
    return { ok: true, id: data[0].id };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteVideo(id: string): Promise<ActionResult> {
  try {
    const staff = await requireStaff();
    if (staff.role !== "admin") return { ok: false, error: "நீக்க admin அனுமதி தேவை." };
    const supabase = await createClient();
    const { data, error } = await supabase.from("videos").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, error: "நீக்க முடியவில்லை." };
    refresh(["/admin/videos", "/videos", "/"]);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Site settings (admins only)
// ---------------------------------------------------------------------------

export async function saveSiteSettings(input: SiteSettings): Promise<ActionResult> {
  try {
    const staff = await requireStaff();
    if (staff.role !== "admin") return { ok: false, error: "தள அமைப்புகளை admin மட்டுமே மாற்ற முடியும்." };

    const s = normalizeSettings(input);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.contactEmail)) return { ok: false, error: "மின்னஞ்சல் முகவரி சரியில்லை." };
    for (const [k, url] of Object.entries(s.social)) {
      if (url && !(isUrl(url) && url.startsWith("https:"))) return { ok: false, error: `${k}: https:// இணைப்பு தேவை (அல்லது காலியாக விடுங்கள்).` };
    }
    const badNav = s.nav.find((n) => !(n.href.startsWith("/") || isUrl(n.href)));
    if (badNav) return { ok: false, error: `மெனு "${badNav.label}": இணைப்பு / அல்லது https:// என்று தொடங்க வேண்டும்.` };
    if (s.announcement.href && !(s.announcement.href.startsWith("/") || isUrl(s.announcement.href)))
      return { ok: false, error: "அறிவிப்பு இணைப்பு / அல்லது https:// என்று தொடங்க வேண்டும்." };

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .upsert({ id: 1, settings: s as unknown as Json, updated_by: staff.userId })
      .select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, error: "சேமிக்க முடியவில்லை." };
    refresh(["/admin/settings"]);
    return { ok: true };
  } catch (e) {
    if (e instanceof Error && /site_settings/.test(e.message) && /does not exist|schema cache/i.test(e.message))
      return { ok: false, error: "site_settings அட்டவணை இன்னும் இல்லை: supabase/migrations/20261215090000_site_settings.sql-ஐ Supabase-ல் இயக்குங்கள்." };
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Homepage numbers ("இந்த வாரம் எண்களில்")
// ---------------------------------------------------------------------------

export interface WeekNumberInput {
  value: number;
  decimals: number;
  prefix: string;
  suffix: string;
  label: string;
  articleSlug: string;
}

/** Replaces the whole list in the given order. */
export async function saveWeekNumbers(items: WeekNumberInput[]): Promise<ActionResult> {
  try {
    await requireStaff();
    if (items.length > 8) return { ok: false, error: "அதிகபட்சம் 8 எண்கள்." };
    for (const [i, n] of items.entries()) {
      if (!Number.isFinite(n.value)) return { ok: false, error: `${i + 1}: எண் சரியில்லை.` };
      if (!n.label.trim()) return { ok: false, error: `${i + 1}: விளக்கம் தேவை.` };
      if (!SLUG.test(n.articleSlug.trim())) return { ok: false, error: `${i + 1}: ஒரு கட்டுரையைத் தேர்ந்தெடுங்கள்.` };
    }
    const rows = items.map((n, i) => ({
      value: n.value,
      decimals: Math.min(3, Math.max(0, Math.round(n.decimals || 0))),
      prefix: n.prefix,
      suffix: n.suffix,
      label: n.label.trim(),
      article_slug: n.articleSlug.trim(),
      sort_order: i + 1,
    }));
    const supabase = await createClient();
    const { data: old, error: readErr } = await supabase.from("week_numbers").select("id");
    if (readErr) throw readErr;
    if (rows.length) {
      const { error } = await supabase.from("week_numbers").insert(rows);
      if (error) throw error;
    }
    if (old?.length) {
      const { error } = await supabase.from("week_numbers").delete().in("id", old.map((r) => r.id));
      if (error) throw error;
    }
    refresh(["/admin/numbers", "/"]);
    return { ok: true };
  } catch (e) {
    if (e instanceof Error && /week_numbers/.test(e.message) && /does not exist|schema cache/i.test(e.message))
      return { ok: false, error: "week_numbers அட்டவணை இன்னும் இல்லை: supabase/migrations/20261215091000_week_numbers.sql-ஐ Supabase-ல் இயக்குங்கள்." };
    return fail(e);
  }
}

// ---------------------------------------------------------------------------
// Contact inbox
// ---------------------------------------------------------------------------

export async function setMessageStatus(id: string, status: Enums<"message_status">): Promise<ActionResult> {
  try {
    await requireStaff();
    const supabase = await createClient();
    const { data, error } = await supabase.from("contact_messages").update({ status }).eq("id", id).select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, error: "செய்தி கிடைக்கவில்லை." };
    revalidatePath("/admin/messages");
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  try {
    const staff = await requireStaff();
    if (staff.role !== "admin") return { ok: false, error: "செய்திகளை admin மட்டுமே நீக்க முடியும்." };
    const supabase = await createClient();
    const { data, error } = await supabase.from("contact_messages").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data?.length) return { ok: false, error: "நீக்க முடியவில்லை." };
    revalidatePath("/admin/messages");
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

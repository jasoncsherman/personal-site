// Bookshelf data, read from the committed Readwise Books snapshot.
// Refresh with `npm run sync:books` — never hand-edit books.json.
// Small display fixes (e.g. a messy author string from the catalog) go in
// books.overrides.json, keyed by the Readwise book id, so they survive re-syncs.

import raw from "../data/books.json";
import meta from "../data/books.meta.json";
import overrides from "../data/books.overrides.json";

export type Shelf = "currently_reading" | "finished" | "want_to_read" | "did_not_finish";

export interface Book {
	id: number;
	title: string;
	author: string;
	isbn: string | null;
	status: Shelf;
	started: string | null;
	finished: string | null;
	rating: number | null;
	review: string | null;
	cover: string | null;
	url: string | null;
	hideReview?: boolean;
}

const fixes = overrides as Record<string, Partial<Book>>;

export const books: Book[] = (raw as Book[]).map((b) => ({ ...b, ...fixes[String(b.id)] }));
export const snapshotDate: string = meta.snapshotDate;

export const shelf = (status: Shelf) => {
	const list = books.filter((b) => b.status === status);
	return status === "finished"
		? list.sort((a, b) => (b.finished ?? "").localeCompare(a.finished ?? ""))
		: list;
};

/** 4.5 → "★★★★½" */
export const stars = (rating: number) => "★".repeat(Math.floor(rating)) + (rating % 1 >= 0.5 ? "½" : "");

/** "2026-05-20" → "May 2026" (parsed as a plain date, no timezone shift). */
export const fmtMonth = (iso: string | null) => {
	if (!iso) return undefined;
	const [y, m] = iso.split("-").map(Number);
	return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
		year: "numeric",
		month: "short",
		timeZone: "UTC",
	});
};

const escape = (s: string) =>
	s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * Reviews are plain text with a little formatting (*italics*, <i>…</i>, blank-line
 * paragraphs). Escape everything, then re-allow only italics — so a review can
 * never inject markup into the page.
 */
export const reviewHtml = (text: string) =>
	text
		// An <i>…</i> can span several paragraphs; close and reopen it at each break.
		.replace(/<i>([\s\S]*?)<\/i>/g, (_, inner: string) =>
			inner
				.split(/\n\s*\n/)
				.map((part) => `<i>${part.trim()}</i>`)
				.join("\n\n"),
		)
		.split(/\n\s*\n/)
		.map((p) =>
			escape(p.trim())
				.replace(/&lt;i&gt;([\s\S]*?)&lt;\/i&gt;/g, "<em>$1</em>")
				.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>")
				.replace(/\n/g, "<br>"),
		)
		.filter(Boolean)
		.map((p) => `<p>${p}</p>`)
		.join("");

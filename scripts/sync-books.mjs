// Pulls Jason's shelves from the Readwise Books public feed and writes a
// COMMITTED snapshot the site builds from (same pattern as Races):
//   src/data/books.json       — the books
//   src/data/books.meta.json  — when the snapshot was taken + yearly totals
//   public/covers/<id>.jpg    — cover images, downloaded so the live site never
//                               depends on Readwise being reachable
// Run locally with:  npm run sync:books   (reads .env.local)
// Vercel never runs this; it only builds from the committed files.

import { mkdir, writeFile, readdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";

const PROFILE = process.env.READWISE_BOOKS_PROFILE_ID;
const TOKEN = process.env.READWISE_BOOKS_PUBLIC_TOKEN;
if (!PROFILE || !TOKEN) {
	console.error("Missing READWISE_BOOKS_PROFILE_ID / READWISE_BOOKS_PUBLIC_TOKEN in .env.local");
	process.exit(1);
}

const BASE = `https://readwise.io/books/api/v1/public/${PROFILE}`;
const headers = { "Books-Public-Token": TOKEN };
const SHELVES = ["currently_reading", "finished", "want_to_read", "did_not_finish"];
const COVER_DIR = "public/covers";

const getJson = async (url) => {
	const res = await fetch(url, { headers });
	if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
	return res.json();
};

// Follow `next` links until the shelf is exhausted.
const fetchShelf = async (status) => {
	const out = [];
	let url = `${BASE}/books?status=${status}&limit=100`;
	while (url) {
		const page = await getJson(url);
		out.push(...page.results);
		url = page.next ?? null;
	}
	return out;
};

const downloadCover = async (book) => {
	const src = book.product?.cover_url;
	if (!src) return null;
	const file = `${book.id}.jpg`;
	const res = await fetch(`${src}${src.includes("?") ? "&" : "?"}w=320`);
	if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) {
		console.warn(`  ! no cover for "${book.title}" (${res.status})`);
		return null;
	}
	await writeFile(`${COVER_DIR}/${file}`, Buffer.from(await res.arrayBuffer()));
	return `/covers/${file}`;
};

const toDate = (iso) => (iso ? iso.slice(0, 10) : null);

const main = async () => {
	await mkdir(COVER_DIR, { recursive: true });
	await mkdir("src/data", { recursive: true });

	const raw = (await Promise.all(SHELVES.map(fetchShelf))).flat();
	console.log(`Fetched ${raw.length} books from Readwise`);

	const books = [];
	for (const b of raw) {
		books.push({
			id: b.id,
			title: b.title ?? b.product?.title ?? "Untitled",
			author: b.author ?? b.product?.author ?? "",
			isbn: b.product?.isbn ?? null,
			status: b.status,
			started: toDate(b.started_reading_at),
			finished: toDate(b.finished_reading_at),
			rating: b.rating ?? null,
			review: b.review?.trim() || null,
			cover: await downloadCover(b),
			url: b.product?.store_url ?? null,
		});
	}

	// Drop covers for books no longer on any shelf.
	const keep = new Set(books.map((b) => `${b.id}.jpg`));
	for (const f of await readdir(COVER_DIR)) if (!keep.has(f)) await rm(`${COVER_DIR}/${f}`);

	const stats = await getJson(`${BASE}/stats`);
	await writeFile("src/data/books.json", JSON.stringify(books, null, "\t") + "\n");
	await writeFile(
		"src/data/books.meta.json",
		JSON.stringify(
			{ snapshotDate: new Date().toISOString().slice(0, 10), source: "Readwise Books public feed", stats },
			null,
			"\t",
		) + "\n",
	);

	const counts = Object.fromEntries(SHELVES.map((s) => [s, books.filter((b) => b.status === s).length]));
	console.log("Wrote src/data/books.json", counts);
	if (!existsSync(".env.local")) console.warn("(note: no .env.local found)");
};

main().catch((err) => {
	console.error(err);
	process.exit(1);
});

// Selective Goodreads → Readwise Books import. Two steps, nothing is sent
// until you approve it:
//
//   1. npm run goodreads:preview -- path/to/goodreads_library_export.csv
//      Reads the Goodreads export and writes a checklist you edit in Obsidian:
//        goodreads-import/CHECKLIST.md   (- [x] = import, - [ ] = skip)
//      Books already in Readwise are listed but unchecked, so the import can
//      never overwrite a rating or review you wrote in Readwise.
//
//   2. npm run goodreads:import                 → dry run: shows what WOULD be sent
//      npm run goodreads:import -- --limit 1 --send   → send just the first book (test)
//      npm run goodreads:import -- --send       → send every checked book
//      Before sending, the whole Readwise library is backed up to
//      goodreads-import/readwise-backup-<time>.json.
//
// Needs READWISE_TOKEN (your private token from https://readwise.io/access_token)
// in .env.local. The goodreads-import/ folder is gitignored: it holds personal data.

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";

const DIR = "goodreads-import";
const CHECKLIST = `${DIR}/CHECKLIST.md`;
const PARSED = `${DIR}/goodreads-parsed.json`;
const API = "https://readwise.io/books/api/v1";
const TOKEN = process.env.READWISE_TOKEN;

// ---------- Goodreads CSV ----------

// Minimal RFC-4180 parser: handles quoted fields with commas, quotes and newlines.
const parseCsv = (text) => {
	const rows = [];
	let row = [], field = "", inQuotes = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (inQuotes) {
			if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
			else if (c === '"') inQuotes = false;
			else field += c;
		} else if (c === '"') inQuotes = true;
		else if (c === ",") row.push(field), (field = "");
		else if (c === "\n" || c === "\r") {
			if (c === "\r" && text[i + 1] === "\n") i++;
			row.push(field), rows.push(row), (row = []), (field = "");
		} else field += c;
	}
	if (field || row.length) row.push(field), rows.push(row);
	const [header, ...body] = rows;
	return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), r[i] ?? ""])));
};

// Goodreads writes ISBNs as ="9780…" so spreadsheets keep the leading zeros.
const cleanIsbn = (s) => s.replace(/[="\s-]/g, "") || null;
// "2024/03/01" → "2024-03-01T12:00:00Z" (noon UTC, so no timezone shifts the day)
const toIso = (s) => (s?.trim() ? `${s.trim().replace(/\//g, "-")}T12:00:00Z` : null);

const SHELF = {
	read: "finished",
	"currently-reading": "currently_reading",
	"to-read": "want_to_read",
	"did-not-finish": "did_not_finish",
	dnf: "did_not_finish",
	abandoned: "did_not_finish",
};

// Goodreads reviews are HTML-ish. Keep line breaks and <i>, drop other tags.
const cleanReview = (s) =>
	s
		? s
				.replace(/<br\s*\/?>/gi, "\n")
				.replace(/<em>/gi, "<i>").replace(/<\/em>/gi, "</i>")
				.replace(/<(?!\/?i>)[^>]+>/gi, "")
				.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
				.replace(/\n{3,}/g, "\n\n")
				.trim() || null
		: null;

const toBook = (r) => ({
	grId: r["Book Id"],
	title: r["Title"],
	author: r["Author"],
	isbn: cleanIsbn(r["ISBN13"]) || cleanIsbn(r["ISBN"]),
	goodreadsShelf: r["Exclusive Shelf"],
	status: SHELF[r["Exclusive Shelf"]] ?? null, // null = custom shelf we can't map
	rating: Number(r["My Rating"]) || null, // 0 means "not rated"
	finished: toIso(r["Date Read"]),
	added: r["Date Added"],
	review: cleanReview(r["My Review"]),
});

// ---------- Readwise ----------

const authHeaders = () => {
	if (!TOKEN) {
		console.error("Missing READWISE_TOKEN in .env.local (get it at https://readwise.io/access_token)");
		process.exit(1);
	}
	return { Authorization: `Token ${TOKEN}`, "Content-Type": "application/json" };
};

const fetchLibrary = async () => {
	const all = [];
	let url = `${API}/books?limit=1000`;
	while (url) {
		const res = await fetch(url, { headers: authHeaders() });
		if (!res.ok) throw new Error(`Readwise GET /books → ${res.status} ${await res.text()}`);
		const page = await res.json();
		all.push(...page.results);
		url = page.next ?? (page.next_cursor ? `${API}/books?limit=1000&cursor=${page.next_cursor}` : null);
	}
	return all;
};

// "The Cuckoo's Calling: A Cormoran Strike Novel (Cormoran Strike, #1)" → "the cuckoos calling"
const normTitle = (t = "") =>
	t.toLowerCase().replace(/\(.*?\)/g, "").split(":")[0].replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();

const findExisting = (book, library) =>
	library.find(
		(l) =>
			l.status !== "deleted" &&
			((book.isbn && l.product?.isbn === book.isbn) || normTitle(l.title) === normTitle(book.title)),
	);

// ---------- Step 1: preview ----------

const line = (b) => {
	const bits = [
		`**${b.title}**`,
		b.author,
		b.rating ? "★".repeat(b.rating) : null,
		b.finished ? `finished ${b.finished.slice(0, 10)}` : null,
		b.review ? "has review" : null,
		b.isbn ? null : "no ISBN",
		b.existing ? `⚠ already in Readwise (${b.existing})` : null,
	].filter(Boolean);
	// Goodreads' export has no start date, so each read/reading/DNF line gets a
	// blank `start:` to fill in (YYYY-MM-DD). Left blank = no start date sent.
	// Same for finished books that Goodreads has no "Date Read" for.
	const start = ["finished", "currently_reading", "did_not_finish"].includes(b.status) ? " · start: " : "";
	const finish = b.status === "finished" && !b.finished ? " · finish: " : "";
	return `- [${b.include ? "x" : " "}] ${bits.join(" · ")}${start}${finish} · gr:${b.grId}`;
};

const preview = async (csvPath) => {
	if (!csvPath || !existsSync(csvPath)) {
		console.error("Usage: npm run goodreads:preview -- path/to/goodreads_library_export.csv");
		process.exit(1);
	}
	const books = parseCsv(await readFile(csvPath, "utf-8")).map(toBook);
	const library = await fetchLibrary();

	for (const b of books) {
		const hit = findExisting(b, library);
		b.existing = hit ? hit.status.replace(/_/g, " ") : null;
		// Defaults — change any box in the checklist before importing.
		b.include = !hit && b.status !== null && b.goodreadsShelf !== "to-read";
	}

	const groups = [
		["Read", (b) => b.status === "finished"],
		["Currently reading", (b) => b.status === "currently_reading"],
		["Did not finish", (b) => b.status === "did_not_finish"],
		["To read — unchecked by default; tick the ones you still want", (b) => b.status === "want_to_read"],
		["Custom shelves — can't be imported (Readwise has fixed shelves only)", (b) => b.status === null],
	];

	const md = [
		"# Goodreads → Readwise Books import checklist",
		"",
		`Generated ${new Date().toISOString().slice(0, 10)} from \`${csvPath.split("/").pop()}\` — ${books.length} books.`,
		"",
		"Goodreads doesn't export start dates: type one after `start:` as YYYY-MM-DD (e.g. `start: 2023-07-02`). Finished books with no Goodreads finish date also get a `finish:` to fill in. Blank = no date sent.",
		"",
		"Tick `[x]` to import, untick `[ ]` to skip. Books marked ⚠ are already in Readwise and are unchecked so the import can't overwrite them. Keep the `gr:` number at the end of each line — it's how the script finds the book.",
		"When you're done, save and run `npm run goodreads:import` (a dry run — nothing is sent).",
		"",
	];
	for (const [heading, test] of groups) {
		const list = books.filter(test);
		if (!list.length) continue;
		md.push(`## ${heading} (${list.length})`, "", ...list.map(line), "");
	}

	await mkdir(DIR, { recursive: true });
	await writeFile(PARSED, JSON.stringify(books, null, "\t"));
	await writeFile(CHECKLIST, md.join("\n"));
	const n = books.filter((b) => b.include).length;
	console.log(`${books.length} books read; ${n} checked for import; ${books.filter((b) => b.existing).length} already in Readwise.`);
	console.log(`Review the checklist in Obsidian: ${CHECKLIST}`);
};

// ---------- Step 2: import ----------

const importBooks = async ({ send, limit, only }) => {
	if (!existsSync(PARSED) || !existsSync(CHECKLIST)) {
		console.error("Run the preview step first: npm run goodreads:preview -- path/to/export.csv");
		process.exit(1);
	}
	const books = JSON.parse(await readFile(PARSED, "utf-8"));
	// Ticked lines, plus any dates typed after `start:` / `finish:`.
	const typed = (text, key) => text.match(new RegExp(`${key}:\\s*(\\d{4}-\\d{2}-\\d{2})`))?.[1];
	const ticked = new Map(
		[...(await readFile(CHECKLIST, "utf-8")).matchAll(/^- \[[xX]\] (.*)gr:(\d+)\s*$/gm)].map((m) => [
			m[2],
			{ start: typed(m[1], "start"), finish: typed(m[1], "finish") },
		]),
	);
	const badDates = [];
	for (const b of books) {
		const { start, finish } = ticked.get(b.grId) ?? {};
		b.started = start ? `${start}T12:00:00Z` : null;
		if (finish) b.finished = `${finish}T12:00:00Z`;
		if (b.started && b.finished && b.started > b.finished) badDates.push(b.title);
	}
	if (badDates.length) {
		console.error(`Start date is after the finish date for: ${badDates.join("; ")}. Fix the checklist and re-run.`);
		process.exit(1);
	}
	let chosen = books.filter((b) => ticked.has(b.grId) && b.status);
	const skippedCustom = books.filter((b) => ticked.has(b.grId) && !b.status);
	if (skippedCustom.length) console.warn(`Skipping ${skippedCustom.length} ticked book(s) on custom shelves (no Readwise shelf to put them on).`);

	// Re-check against the live library right before sending.
	const library = await fetchLibrary();
	const dupes = chosen.filter((b) => findExisting(b, library));
	if (dupes.length) {
		console.warn(`Skipping ${dupes.length} book(s) already in Readwise: ${dupes.map((b) => b.title).join("; ")}`);
		chosen = chosen.filter((b) => !dupes.includes(b));
	}
	if (only) chosen = chosen.filter((b) => b.grId === only);
	if (limit) chosen = chosen.slice(0, limit);

	const items = chosen.map((b) => ({
		// No ISBN → Readwise needs an exact title match, so drop Goodreads' series
		// suffix: "The Cuckoo's Calling (Cormoran Strike, #1)" → "The Cuckoo's Calling".
		product: b.isbn
			? { isbn: b.isbn }
			: { title: b.title.replace(/\s*\([^)]*#[\d.]+\)\s*$/, ""), author: b.author },
		status: b.status,
		...(b.started && { started_reading_at: b.started }),
		...(b.finished && { finished_reading_at: b.finished }),
		...(b.rating && { rating: b.rating }),
		...(b.review && { review: b.review }),
	}));

	console.log(`\n${items.length} book(s) ${send ? "will be sent" : "would be sent (dry run)"}:`);
	const day = (iso) => iso?.slice(0, 10) ?? "?";
	chosen.forEach((b) =>
		console.log(
			`  • ${b.title} — ${b.status}${b.rating ? ` · ${b.rating}★` : ""}` +
				(b.status === "want_to_read" ? "" : ` · ${day(b.started)} → ${b.status === "finished" ? day(b.finished) : "…"}`) +
				(b.review ? " · review" : ""),
		),
	);
	const noStart = chosen.filter((b) => b.status !== "want_to_read" && !b.started).length;
	const noFinish = chosen.filter((b) => b.status === "finished" && !b.finished).length;
	if (noStart || noFinish)
		console.log(
			`\nMissing dates: ${noStart} start, ${noFinish} finish — fill in \`start:\` / \`finish:\` in the checklist, or add them later in Readwise.`,
		);
	if (!send) return console.log("\nNothing sent. Add --send to import (try --limit 1 --send first).");
	if (!items.length) return;

	const stamp = new Date().toISOString().replace(/[:.]/g, "-");
	await writeFile(`${DIR}/readwise-backup-${stamp}.json`, JSON.stringify(library, null, "\t"));
	console.log(`Backed up ${library.length} Readwise books → ${DIR}/readwise-backup-${stamp}.json`);

	const log = [];
	for (let i = 0; i < items.length; i += 10) {
		const res = await fetch(`${API}/books`, {
			method: "POST",
			headers: authHeaders(),
			body: JSON.stringify({ items: items.slice(i, i + 10) }),
		});
		const body = await res.json().catch(() => ({}));
		if (!res.ok) throw new Error(`Readwise POST /books → ${res.status} ${JSON.stringify(body)}`);
		(body.results ?? []).forEach((r, j) => {
			const b = chosen[i + j];
			log.push({ title: b.title, grId: b.grId, result: r });
			const flag = r.status === "existing" ? "⚠ EXISTING — Readwise matched a book you already had; check it" : r.status;
			console.log(`  ${b.title}: ${flag}`);
		});
		await new Promise((r) => setTimeout(r, 1500)); // stay well under the 50/minute limit
	}
	await writeFile(`${DIR}/import-log-${stamp}.json`, JSON.stringify(log, null, "\t"));
	console.log(`\nDone. Log: ${DIR}/import-log-${stamp}.json — then run npm run sync:books to update the site.`);
};

// ---------- CLI ----------

const [cmd, ...args] = process.argv.slice(2);
const argValue = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
if (cmd === "preview") await preview(args.find((a) => !a.startsWith("--")));
else if (cmd === "import")
	await importBooks({
		send: args.includes("--send"),
		limit: Number(argValue("--limit")) || 0,
		only: argValue("--only")?.replace(/^gr:/, ""), // send one specific book, e.g. --only gr:12345
	});
else console.log("Usage: goodreads-import.mjs preview <csv> | import [--send] [--limit N] [--only gr:ID]");

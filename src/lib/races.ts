// Races — build-time loader for the committed snapshot of the "RACE HISTORY" sheet.
//
// The sheet is the source of truth; src/data/races.csv is a committed export of it,
// so builds never depend on Google being reachable (same rule as the Readwise bookshelf snapshot).
// Every row is validated with Zod: an unknown distance label or an unparseable
// non-empty time throws, which fails the build loudly. Partially-filled "sketch"
// rows (no time, or no full date) are expected and never throw.
import { z } from "astro/zod";
import csvText from "../data/races.csv?raw";
import meta from "../data/races.meta.json";

export const DISTANCES = ["1M", "5K", "4M", "5M", "10K", "15K", "10M", "HM", "MA", "UM", "OTHER", "Challenge"] as const;
export type Distance = (typeof DISTANCES)[number];

// Canonical miles for the fixed-distance categories (the only ones with a meaningful pace).
export const CANONICAL_MILES: Partial<Record<Distance, number>> = {
	"1M": 1,
	"5K": 3.10686,
	"4M": 4,
	"5M": 5,
	"10K": 6.21371,
	"15K": 9.32057,
	"10M": 10,
	HM: 13.1094,
	MA: 26.2188,
};

export const DISTANCE_LABELS: Record<Distance, string> = {
	"1M": "1 mile",
	"5K": "5K",
	"4M": "4 miles",
	"5M": "5 miles",
	"10K": "10K",
	"15K": "15K",
	"10M": "10 miles",
	HM: "Half marathon",
	MA: "Marathon",
	UM: "Ultramarathon",
	OTHER: "Other distances",
	Challenge: "Challenge",
};

export type Race = {
	year: number;
	date?: Date; // UTC midnight; undefined when the row has no full date
	name: string;
	distance: Distance;
	environment?: "Virtual" | "Track";
	city?: string;
	state?: string;
	country?: string;
	organizer?: string;
	timeSeconds?: number; // undefined ⇒ no result
	note?: string;
	stateMilestone?: number;
	majorsStars?: number;
	resultUrl?: string;
};

// ---- CSV parsing (handles quoted fields, escaped quotes, commas/newlines in quotes) ----
export function parseCsv(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = "";
	let inQuotes = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (inQuotes) {
			if (c === '"') {
				if (text[i + 1] === '"') {
					field += '"';
					i++;
				} else inQuotes = false;
			} else field += c;
		} else if (c === '"') inQuotes = true;
		else if (c === ",") {
			row.push(field);
			field = "";
		} else if (c === "\n" || c === "\r") {
			if (c === "\r" && text[i + 1] === "\n") i++;
			row.push(field);
			field = "";
			rows.push(row);
			row = [];
		} else field += c;
	}
	if (inQuotes) throw new Error("races.csv: unterminated quoted field");
	if (field !== "" || row.length > 0) {
		row.push(field);
		rows.push(row);
	}
	return rows.filter((r) => r.some((v) => v.trim() !== ""));
}

// ---- Row schema ----
const blankToUndefined = (v: string) => (v.trim() === "" ? undefined : v.trim());
const optionalText = z.string().transform(blankToUndefined);
const optionalInt = (label: string, min: number, max: number) =>
	z.string().transform((v, ctx) => {
		const s = v.trim();
		if (s === "") return undefined;
		const n = Number(s);
		if (!/^\d+$/.test(s) || n < min || n > max) {
			ctx.addIssue({ code: "custom", message: `${label} must be a whole number ${min}–${max}, got "${v}"` });
			return z.NEVER;
		}
		return n;
	});

// Finish time as h:mm:ss (the sheet's duration format). Blank ⇒ no result.
const timeField = z.string().transform((v, ctx) => {
	const s = v.trim();
	if (s === "") return undefined;
	const m = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(s);
	if (!m) {
		ctx.addIssue({ code: "custom", message: `unparseable time "${v}" (expected h:mm:ss)` });
		return z.NEVER;
	}
	const secs = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
	if (secs === 0) {
		ctx.addIssue({ code: "custom", message: `time "${v}" is zero` });
		return z.NEVER;
	}
	return secs;
});

const rowSchema = z.object({
	year: z.string().regex(/^\d{4}$/, "year must be a 4-digit number").transform(Number),
	month: optionalInt("month", 1, 12),
	day: optionalInt("day", 1, 31),
	city: optionalText,
	state: optionalText,
	country: optionalText,
	type: z.enum(["", "Virtual", "Track"]),
	distance: z.enum(DISTANCES),
	name: z.string().trim().min(1, "race name is required"),
	organizer: optionalText,
	time: timeField,
	comments: z.string(),
	resultUrl: z.string().transform((v, ctx) => {
		const s = v.trim();
		if (s === "") return undefined;
		if (!/^https?:\/\/\S+$/.test(s)) {
			ctx.addIssue({ code: "custom", message: `result link "${v}" is not an http(s) URL` });
			return z.NEVER;
		}
		return s;
	}),
});

const EXPECTED_HEADER = "year,month,day,city,state,country,type,distance,name,organizer,time,comments,resultUrl";

// Comments carry several things at once: "(State #38)", Majors stars (⭐), and free text.
export function parseComments(comments: string) {
	let rest = comments;
	const stateMatch = /\(State #(\d+)\)/.exec(rest);
	const stateMilestone = stateMatch ? Number(stateMatch[1]) : undefined;
	if (stateMatch) rest = rest.replace(stateMatch[0], "");
	const stars = (rest.match(/⭐/g) ?? []).length;
	rest = rest.replace(/⭐️?/g, "").trim();
	// "(first marathon)" → "first marathon" when the whole remainder is one parenthetical
	const wrapped = /^\(([^()]*)\)$/.exec(rest);
	if (wrapped) rest = wrapped[1].trim();
	return { stateMilestone, majorsStars: stars > 0 ? stars : undefined, note: rest || undefined };
}

function loadRaces(): Race[] {
	const [header, ...rows] = parseCsv(csvText);
	if (!header || header.join(",") !== EXPECTED_HEADER) {
		throw new Error(`races.csv: unexpected header "${header?.join(",")}"\nexpected "${EXPECTED_HEADER}"`);
	}
	const keys = EXPECTED_HEADER.split(",");
	return rows.map((cells, i) => {
		const line = i + 2; // 1-based, header is line 1
		if (cells.length !== keys.length) {
			throw new Error(`races.csv line ${line}: expected ${keys.length} columns, found ${cells.length}`);
		}
		const parsed = rowSchema.safeParse(Object.fromEntries(keys.map((k, j) => [k, cells[j]])));
		if (!parsed.success) {
			const why = parsed.error.issues.map((is) => `${is.path.join(".")}: ${is.message}`).join("; ");
			throw new Error(`races.csv line ${line} ("${cells[8]}") is invalid — ${why}`);
		}
		const r = parsed.data;
		let date: Date | undefined;
		if (r.month && r.day) {
			date = new Date(Date.UTC(r.year, r.month - 1, r.day));
			if (date.getUTCMonth() !== r.month - 1) {
				throw new Error(`races.csv line ${line} ("${r.name}"): ${r.year}-${r.month}-${r.day} is not a real date`);
			}
		}
		return {
			year: r.year,
			date,
			name: r.name,
			distance: r.distance,
			environment: r.type === "" ? undefined : r.type,
			city: r.city,
			state: r.state,
			country: r.country,
			organizer: r.organizer,
			timeSeconds: r.time,
			resultUrl: r.resultUrl,
			...parseComments(r.comments),
		};
	});
}

// ---- Formatting ----
export function formatTime(totalSeconds: number): string {
	const s = Math.round(totalSeconds);
	const h = Math.floor(s / 3600);
	const m = Math.floor((s % 3600) / 60);
	const sec = String(s % 60).padStart(2, "0");
	return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

// Pace per mile, rounded to the nearest second.
export function formatPace(timeSeconds: number, miles: number): string {
	const p = Math.round(timeSeconds / miles);
	return `${Math.floor(p / 60)}:${String(p % 60).padStart(2, "0")}/mi`;
}

export function formatLocation(r: Pick<Race, "city" | "state" | "country">): string {
	const isUS = r.country === "United States";
	const parts = [r.city, r.state, isUS && (r.city || r.state) ? undefined : r.country];
	return parts.filter(Boolean).join(", ");
}

// ---- Derived views ----
export type SummaryRow = {
	distance: Distance;
	label: string;
	count: number;
	pr?: Race; // fastest completed race (earliest wins a tie); not set for OTHER
	prTime?: string;
	prPace?: string; // only for fixed-distance categories
};

const SUMMARY_ORDER: Distance[] = ["1M", "5K", "4M", "5M", "10K", "15K", "10M", "HM", "MA", "UM", "OTHER"];

export function getRaceData(today: Date = new Date()) {
	// "Today" as a UTC-midnight date in New York, so a race stays "upcoming" through race day.
	const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(today).split("-").map(Number);
	const todayUtc = Date.UTC(y, m - 1, d);

	const all = loadRaces();
	const excludedVirtual = all.filter((r) => r.environment === "Virtual");
	// Virtual races are excluded entirely; Challenge rows have no distance/time to rank.
	const races = all.filter((r) => r.environment !== "Virtual" && r.distance !== "Challenge");

	const dated = races.filter((r): r is Race & { date: Date } => Boolean(r.date));
	const completed = dated.filter((r) => r.timeSeconds !== undefined).sort((a, b) => b.date.getTime() - a.date.getTime());
	const untimed = dated.filter((r) => r.timeSeconds === undefined);
	const upcoming = untimed.filter((r) => r.date.getTime() >= todayUtc).sort((a, b) => a.date.getTime() - b.date.getTime());
	const noResult = untimed.filter((r) => r.date.getTime() < todayUtc);
	// A timed row with no full date can't be placed on the timeline or trusted for PRs; none exist today.
	const tentative = races.filter((r) => !r.date);

	// The dated log: completed races plus past races with no recorded result, newest first.
	const log = [...completed, ...noResult].sort((a, b) => b.date.getTime() - a.date.getTime());
	const years = [...new Set(log.map((r) => r.year))].sort((a, b) => b - a);
	const logByYear = years.map((year) => ({ year, races: log.filter((r) => r.year === year) }));

	const summary: SummaryRow[] = SUMMARY_ORDER.map((distance) => {
		const done = completed.filter((r) => r.distance === distance);
		const row: SummaryRow = { distance, label: DISTANCE_LABELS[distance], count: done.length };
		if (distance === "OTHER" || done.length === 0) return row;
		const pr = done.reduce((best, r) =>
			r.timeSeconds! < best.timeSeconds! || (r.timeSeconds === best.timeSeconds && r.date < best.date) ? r : best,
		);
		const miles = CANONICAL_MILES[distance];
		return { ...row, pr, prTime: formatTime(pr.timeSeconds!), prPace: miles ? formatPace(pr.timeSeconds!, miles) : undefined };
	});

	// World Marathon Majors: the sheet marks the first finish at each Major with a star count (⭐ × n).
	// Repeat finishes aren't starred, so they're matched as completed marathons in the same city and country.
	const majors = completed
		.filter((r) => r.majorsStars)
		.sort((a, b) => a.majorsStars! - b.majorsStars!)
		.map((first) => {
			const finishes = completed.filter(
				(r) => r.distance === "MA" && r.city === first.city && r.country === first.country,
			);
			const best = finishes.reduce((b, r) => (r.timeSeconds! < b.timeSeconds! ? r : b), first);
			return { first, finishes: finishes.length, best };
		});

	return {
		snapshotDate: meta.snapshotDate,
		majors,
		completed,
		upcoming,
		noResult,
		tentative,
		logByYear,
		summary,
		excludedVirtualCount: excludedVirtual.length,
		firstYear: completed.length ? Math.min(...completed.map((r) => r.year)) : undefined,
	};
}

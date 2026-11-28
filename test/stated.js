/* statedDestination() - the destination an Amazon anchor states outright.
 * Extracted from the shipped file at run time, never re-implemented here. */
const fs = require("fs");
const src = fs.readFileSync(require("path").join(__dirname, "..", "Slickdeals+.user.js"), "utf8");
const cut = (from, toMarker) => {
	const a = src.indexOf(from);
	if (a < 0) throw new Error("NOT FOUND IN SHIPPED FILE: " + from);
	return src.slice(a, src.indexOf(toMarker, a) + toMarker.length);
};
const { statedDestination } = new Function(
	cut("const hostOf = value =>", '.replace(/\\.$/, "");') + "\n" +
	cut("const statedDestination = elLink =>", "\n};") +
	"\nreturn {statedDestination};")();

const a = (asin, exit) => ({ dataset: Object.assign({}, asin !== undefined && { apsAsin: asin }, exit !== undefined && { productExitwebsite: exit }) });

/* Thread 20408895, classic layout, Nov 2026: every size link resolved to
 * B0GT75P1X1, the parent product. Each anchor states its own ASIN. */
const CASES = [
	[a("B0FY4CR8SS", "amazon.com"), "https://www.amazon.com/dp/B0FY4CR8SS", "the 'Amazon' link - size 7.5"],
	[a("B0FY4D2XYB", "amazon.com"), "https://www.amazon.com/dp/B0FY4D2XYB", "size 6.5 keeps its own ASIN"],
	[a("B0FY4FFM1Q", "amazon.com"), "https://www.amazon.com/dp/B0FY4FFM1Q", "size 7 keeps its own ASIN"],
	[a("b0fy4cr8ss", "Amazon.com"), "https://www.amazon.com/dp/B0FY4CR8SS", "case is normalized"],
	[a("B0FY4CR8SS", "www.amazon.com"), "https://www.amazon.com/dp/B0FY4CR8SS", "leading www is not doubled"],
	[a("B0FY4CR8SS", "amazon.co.uk"), "https://www.amazon.co.uk/dp/B0FY4CR8SS", "another Amazon storefront keeps its host"],
	[a(undefined, "amazon.com"), "", "no ASIN -> resolver as before (the Prime-trial links)"],
	[a("", "amazon.com"), "", "empty ASIN -> resolver as before"],
	[a("%ascsubtag%", "amazon.com"), "", "not ASIN-shaped -> ignored"],
	[a("B0FY4CR8S", "amazon.com"), "", "nine characters -> ignored"],
	[a("B0FY4CR8SS", "rei.com"), "", "an ASIN means nothing off Amazon"],
	[a("B0FY4CR8SS", "evil-amazon.com"), "", "lookalike host rejected"],
	[a("B0FY4CR8SS", "amazon.com.attacker.net"), "", "suffix-appended host rejected"],
	[a("B0FY4CR8SS", "Amazon"), "", "merchant name is not a host"],
	[a("B0FY4CR8SS", undefined), "", "no stated host -> ignored"],
	[{}, "", "no dataset at all"],
	[null, "", "no element"],
];
let fail = 0;
for (const [el, want, why] of CASES) {
	const got = statedDestination(el);
	const ok = got === want;
	if (!ok) fail++;
	console.log((ok ? "PASS " : "FAIL ") + why + (ok ? "" : `  got ${JSON.stringify(got)} want ${JSON.stringify(want)}`));
}
console.log(`\n${CASES.length - fail}/${CASES.length} passed`);
process.exit(fail ? 1 : 0);

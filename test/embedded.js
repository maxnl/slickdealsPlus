/* embeddedDestination() - the stated destination carried inside an answer's
 * own parameters. Extracted from the shipped file at run time. */
const fs = require("fs");
const src = fs.readFileSync(require("path").join(__dirname, "..", "Slickdeals+.user.js"), "utf8");
const cut = (from, toMarker) => {
	const a = src.indexOf(from);
	if (a < 0) throw new Error("NOT FOUND IN SHIPPED FILE: " + from);
	return src.slice(a, src.indexOf(toMarker, a) + toMarker.length);
};
const { embeddedDestination } = new Function(
	cut("const hostOf = value =>", '.replace(/\\.$/, "");') + "\n" +
	cut("const isHostShaped = value =>", ".test(value);") + "\n" +
	cut("const isDestinationPlausible = (() =>", "\n})();") + "\n" +
	cut("const embeddedDestination = (elLink, url, depth = 0) =>", "\n};") +
	"\nreturn {embeddedDestination};")();

const SD = "https://slickdeals.net/click?sdtid=20414715&sdfpid=1376352&lno=1&trd=Men";
const a = stated => ({ dataset: stated === undefined ? {} : { productExitwebsite: stated }, _hrefOrig: SD });
const UA = "https://www.underarmour.com/en-us/c/black-friday-collection/mens/";
const AWIN = "https://www.awin1.com/cread.php?awinmid=15431&awinaffid=166580&clickref=4758ec42eabc11f198b3dea460e8780e0INT&ued=" + encodeURIComponent(UA);

const CASES = [
	[a("underarmour.com"), AWIN, UA, "THE CASE: Awin hop on thread 20414715 -> underarmour.com"],
	[a("underarmour.com"), UA, UA, "already on the stated host -> unchanged"],
	[a("underarmour.com"), AWIN.replace(encodeURIComponent(UA), encodeURIComponent(encodeURIComponent(UA))), UA, "double-encoded value decoded once more"],
	[a("underarmour.com"), "https://track.example.net/r?to=" + encodeURIComponent(AWIN), UA, "wrapper inside a wrapper"],
	[a("underarmour.com"), "https://www.awin1.com/cread.php?ued=" + encodeURIComponent("https://evil-underarmour.com/x"), "https://www.awin1.com/cread.php?ued=" + encodeURIComponent("https://evil-underarmour.com/x"), "lookalike host inside -> left alone"],
	[a("underarmour.com"), "https://www.awin1.com/cread.php?ued=" + encodeURIComponent("https://www.nike.com/x"), "https://www.awin1.com/cread.php?ued=" + encodeURIComponent("https://www.nike.com/x"), "another shop inside -> left alone"],
	[a(undefined), AWIN, AWIN, "anchor states nothing -> never touched"],
	[a("Under Armour"), AWIN, AWIN, "prose is not a claim -> never touched"],
	[a("treasury.gov"), "https://www.irs.gov/freetaxprep/", "https://www.irs.gov/freetaxprep/", "genuine cross-host redirect with nothing embedded -> unchanged"],
	[a("underarmour.com"), "", "", "empty stays empty"],
	[a("underarmour.com"), "not a url", "not a url", "unparseable stays as is"],
];
let fail = 0;
for (const [el, url, want, why] of CASES) {
	const got = embeddedDestination(el, url);
	const ok = got === want;
	if (!ok) fail++;
	console.log((ok ? "PASS " : "FAIL ") + why + (ok ? "" : `\n  got  ${got}\n  want ${want}`));
}
console.log(`\n${CASES.length - fail}/${CASES.length} passed`);
process.exit(fail ? 1 : 0);

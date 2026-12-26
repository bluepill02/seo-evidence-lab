import { capture } from "./capture.mjs";
import { compareSnapshots } from "../lib/regression.mjs";
import { writeFile, readFile } from "node:fs/promises";
const [verb, u, out, expectation] = process.argv.slice(2);
if (verb === "capture" && u && out)
  await writeFile(out, JSON.stringify(await capture(u), null, 2));
else if (verb === "compare" && u && out) {
  const report = compareSnapshots(
    JSON.parse(await readFile(u, "utf8")),
    JSON.parse(await readFile(out, "utf8")),
    expectation ? JSON.parse(await readFile(expectation, "utf8")) : {},
  );
  console.log(JSON.stringify(report, null, 2));
  if (report.verdict === "FAIL") process.exitCode = 1;
} else
  throw Error(
    "Usage: node scripts/capture.mjs capture URL OUTPUT.json | compare BEFORE.json AFTER.json [EXPECTATIONS.json]",
  );

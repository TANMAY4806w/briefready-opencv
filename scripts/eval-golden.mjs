import fs from "node:fs";
import path from "node:path";

const TARGET_URL =
  process.env.EVAL_URL || "http://localhost:3000/api/analyze";

const datasetPath = path.resolve(process.cwd(), "tests/golden-dataset.json");
const dataset = JSON.parse(fs.readFileSync(datasetPath, "utf-8"));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runEval() {
  console.log(`Running Golden Dataset Evaluation against: ${TARGET_URL}`);
  console.log(`Total cases: ${dataset.length}\n`);

  const results = [];
  let fabricatedLeaks = 0;
  let tbcViolations = 0;
  let vagueExpectedTotal = 0;
  let vagueMatchedTotal = 0;
  let scoreBoundPasses = 0;

  for (let idx = 0; idx < dataset.length; idx++) {
    const testCase = dataset[idx];
    if (idx > 0) await sleep(5000);

    const start = Date.now();
    let res = await fetch(TARGET_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rawText: testCase.rawText,
        archetype: testCase.archetype || "general",
      }),
    });

    if (res.status === 503 || res.status === 429) {
      await sleep(8000);
      res = await fetch(TARGET_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: testCase.rawText,
          archetype: testCase.archetype || "general",
        }),
      });
    }

    const elapsed = Date.now() - start;
    if (!res.ok) {
      const errBody = await res.text();
      results.push({
        id: testCase.id,
        category: testCase.category,
        ok: false,
        status: res.status,
        error: errBody.slice(0, 140),
        elapsed,
      });
      continue;
    }

    const data = await res.json();

    const badConfirmed = (data.items || []).filter(
      (i) =>
        i.status === "confirmed" &&
        (i.unverifiedCitation ||
          i.startOffset === null ||
          i.endOffset === null ||
          testCase.rawText.slice(i.startOffset, i.endOffset).length === 0)
    );
    fabricatedLeaks += badConfirmed.length;

    const badMissing = (data.items || []).filter(
      (i) => i.status === "missing" && i.detail !== "To be confirmed"
    );
    tbcViolations += badMissing.length;

    const detectedVague = new Set(
      (data.vagueHits || []).map((v) => v.term.toLowerCase())
    );
    const expectedVague = testCase.expectedVagueTerms || [];
    vagueExpectedTotal += expectedVague.length;
    for (const term of expectedVague) {
      if (detectedVague.has(term.toLowerCase())) {
        vagueMatchedTotal += 1;
      }
    }

    let boundOk = true;
    if (
      typeof testCase.expectMaxScore === "number" &&
      data.readinessScore > testCase.expectMaxScore
    ) {
      boundOk = false;
    }
    if (
      typeof testCase.expectMinScore === "number" &&
      data.readinessScore < testCase.expectMinScore
    ) {
      boundOk = false;
    }
    if (boundOk) scoreBoundPasses += 1;

    results.push({
      id: testCase.id,
      category: testCase.category,
      ok: true,
      provider: data.providerUsed,
      score: data.readinessScore,
      band: data.readinessBand,
      fabricatedLeaks: badConfirmed.length,
      tbcViolations: badMissing.length,
      boundOk,
      elapsed,
    });
  }

  console.table(results);

  const passedHttp = results.filter((r) => r.ok).length;
  const vagueRecall =
    vagueExpectedTotal > 0
      ? Math.round((vagueMatchedTotal / vagueExpectedTotal) * 100)
      : 100;

  console.log("\n=== SUMMARY METRICS ===");
  console.log(`HTTP 200 Success: ${passedHttp}/${dataset.length}`);
  console.log(`Fabricated Confirmed Quote Leaks: ${fabricatedLeaks} (Target: 0)`);
  console.log(`Missing -> "To be confirmed" Violations: ${tbcViolations} (Target: 0)`);
  console.log(`Vague-Term Lexicon Recall: ${vagueRecall}% (${vagueMatchedTotal}/${vagueExpectedTotal})`);
  console.log(`Score Bound & Prompt-Injection Checks Passed: ${scoreBoundPasses}/${dataset.length}`);
}

runEval().catch((err) => {
  console.error(err);
  process.exit(1);
});

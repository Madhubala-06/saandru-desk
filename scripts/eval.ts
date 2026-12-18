// Golden-set evaluation of the AI features. Usage:
//   npm run eval                         # rule fallbacks only (no key needed, free)
//   GEMINI_API_KEY=... npm run eval      # real Gemini calls: pass/fail, latency, tokens, cost estimate
//   npm run eval -- --strict             # exit 1 on any unexpected failure (for CI)
//   npm run eval -- --md out.md          # also write a Markdown report
// Writes evals/results/latest.json (git-ignored). See README "AI evaluation".
import fs from 'node:fs'
import path from 'node:path'
import { geminiConfigured } from '../src/lib/ai/gemini'
import { loadCases, runCase, summarise, type CaseResult } from '../evals/lib'

const args = process.argv.slice(2)
const strict = args.includes('--strict')
const mdPath = args.includes('--md') ? args[args.indexOf('--md') + 1] : null
const mode = geminiConfigured() ? 'gemini' : 'rules'

function row(cols: (string | number)[], widths: number[]) {
  return cols.map((c, i) => String(c).padEnd(widths[i])).join('  ')
}

function markdown(results: CaseResult[], summary: ReturnType<typeof summarise>): string {
  const lines = [
    `# AI eval results (${summary.mode} mode)`,
    '',
    `Ran ${summary.ranAt}. Model: ${summary.model ?? 'none (rule fallbacks)'}.`,
    '',
    `**${summary.casesPassed}/${summary.cases} cases passed**, ${summary.checksPassed}/${summary.checks} checks passed` +
      ` (${summary.knownGaps} known rule gaps, ${summary.unexpectedFailures} unexpected failures).` +
      ` Latency p50 ${summary.latencyMs.p50} ms, p95 ${summary.latencyMs.p95} ms.` +
      ` Tokens ${summary.tokens.input} in / ${summary.tokens.output} out, estimated cost $${summary.estimatedCostUsd}.`,
    '',
    '| Case | Feature | Source | Result | Checks | Latency | Tokens in/out | Failed checks |',
    '| ---- | ------- | ------ | ------ | ------ | ------- | ------------- | ------------- |',
    ...results.map((r) => {
      const failed = r.checks
        .filter((c) => !c.pass)
        .map((c) => `${c.name}${c.knownGap ? ' (known rule gap)' : ''}: ${c.detail ?? ''}`)
        .join('; ')
      return `| ${r.id} | ${r.feature} | ${r.source} | ${r.pass ? 'pass' : 'FAIL'} | ${r.checks.filter((c) => c.pass).length}/${r.checks.length} | ${r.latencyMs} ms | ${r.inputTokens}/${r.outputTokens} | ${failed || '-'} |`
    }),
    '',
    '| Feature | Cases passed | Checks passed | Avg latency | Tokens |',
    '| ------- | ------------ | ------------- | ----------- | ------ |',
    ...Object.entries(summary.byFeature).map(
      ([f, s]) =>
        `| ${f} | ${s.casesPassed}/${s.cases} | ${s.checksPassed}/${s.checks} | ${s.avgLatencyMs} ms | ${s.tokens} |`,
    ),
    '',
  ]
  return lines.join('\n')
}

async function main() {
  const cases = loadCases()
  console.log(`AI eval: ${cases.length} cases, ${mode} mode${mode === 'rules' ? ' (no GEMINI_API_KEY)' : ''}\n`)
  const results: CaseResult[] = []
  // One at a time: keeps latency numbers honest and stays inside free-tier rate limits.
  for (const c of cases) results.push(await runCase(c))

  const widths = [34, 7, 7, 5, 7, 9, 11]
  console.log(row(['case', 'feature', 'source', 'pass', 'checks', 'latency', 'tokens'], widths))
  for (const r of results) {
    console.log(
      row(
        [
          r.id,
          r.feature,
          r.source,
          r.pass ? 'ok' : 'FAIL',
          `${r.checks.filter((c) => c.pass).length}/${r.checks.length}`,
          `${r.latencyMs}ms`,
          `${r.inputTokens}/${r.outputTokens}`,
        ],
        widths,
      ),
    )
    for (const ch of r.checks.filter((c) => !c.pass))
      console.log(`    - ${ch.name}${ch.knownGap ? ' (known rule gap)' : ''}: ${ch.detail ?? ''}`)
  }
  const summary = summarise(results, mode)
  console.log('\n' + JSON.stringify(summary, null, 2))

  const outDir = path.resolve(process.cwd(), 'evals/results')
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'latest.json'), JSON.stringify({ summary, results }, null, 2) + '\n')
  if (mdPath) fs.writeFileSync(path.resolve(process.cwd(), mdPath), markdown(results, summary))
  console.log(`\nWrote evals/results/latest.json${mdPath ? ` and ${mdPath}` : ''}`)
  if (strict && summary.unexpectedFailures > 0) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

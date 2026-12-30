# OpsLens

**Muhammad Taha** · Evidence-driven incident investigation

OpsLens turns structured logs into a chronological incident workspace. Import JSON Lines, inspect errors and affected services, group repeated failure messages, rank response runbooks and export an incident report.

## Workflow

1. Import a JSONL file or load the synthetic incident example.
2. Each line must contain timestamp, service, message and optionally level (debug, info, warn, error, fatal).
3. Analyze the timeline, service counts and normalized error signatures. Evidence links to original line numbers.
4. Edit the runbook library if needed. Lexical ranking works immediately, and hybrid ranking uses a real MiniLM browser model.
5. Export the incident and candidate runbooks as JSON.

```json
{"timestamp":"2026-01-15T10:01:08Z","service":"database","level":"error","message":"Connection acquisition timeout"}
```

## Architecture

```mermaid
flowchart LR
  A[JSONL logs] --> B[Validated timeline]
  B --> C[Service and failure aggregation]
  C --> D[Error evidence]
  D --> E[BM25]
  D --> F[MiniLM worker]
  E --> G[Rank fusion]
  F --> G
  G --> H[Runbook suggestions and report]
```

Lexical ranking aggregates normalized scores for individual error events. Semantic ranking compares runbooks with the evidence summary and combines both rankings with RRF. This supports incident investigation without automatically executing remedial actions. Correlation and candidate runbooks require operator verification. No logs are uploaded to an inference service; the free model assets are fetched from public CDNs.

## Local setup

```sh
npm test
python -m http.server 8000
```

Open http://localhost:8000. The tests cover chronological parsing, invalid input, evidence aggregation and runbook ranking. The sample is synthetic, and the input is limited to 1 MB.

Model: https://huggingface.co/Xenova/all-MiniLM-L6-v2 (Apache-2.0 upstream MiniLM).

## Live application

https://opslens-jade.vercel.app/

Chrome production test: grouped five errors in the ten-event sample, ranked database connection exhaustion first with real MiniLM hybrid retrieval, imported a separate authentication failure log and exported an incident report. Desktop and 390px viewport passed.

## Engineering case study

[Muhammad Taha’s project case study](https://tahagillani.me/projects/opslens) presents the architecture, verified results and scope of this project.

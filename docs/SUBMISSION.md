# Reproduce Veridex from a clean clone

Use Node.js 24 and Microsoft Edge. The first launch downloads the MongoDB binary. The research workflow also downloads the model files and uses public search services.

```sh
git clone https://github.com/BHARTIYAYASH/veridex.git
cd veridex
npm ci
npm run verify
npm run verify:research
npm start
```

The verification commands run against temporary databases. The last command starts a separate local workspace at [127.0.0.1:4178](http://127.0.0.1:4178). The [runbook](RUNBOOK.md) explains how to change the port or connect to an existing database.

## A short review path

1. Save a copy of the urban trees example and open **Debate → Radar**. Four of five points cite a source. One of two objections has a direct rebuttal.
2. Open **Clashes**, select **Unanswered only**, and write a reply to the nighttime objection. Save it as a rebuttal. Return to Radar to see both objections represented.
3. Record a conclusion. In **Argument map**, open a cited source and edit its note. The citation stays attached and the previous conclusion moves into **History**.
4. Export the report. Compare its source numbers with **Debate → Matrix**.

The [walkthrough](DEMO.md) includes a second example. The [engineering checklist](ASSESSMENT.md) links to the implementation and tests.

# Evidence-driven agentic software delivery

## 0. Opportunity before implementation

Identify the user, their job, demand, current alternative, switching reason, distribution, and a cheap test that could rule out the idea. Use `docs/templates/EXPERIMENT.md` to define what success looks like and when to stop before building.

Before new scope, use [the offline-first discovery standard](discovery/STRATEGY.md) and app-owned discovery.json. Link exact market/channel/locale query, evidence, competitor gap, actual offline behavior and a falsifiable distribution test to the experiment. Native language review and real task tests precede claims.

## 1. Independent product and design brief

Use `docs/templates/APP-DESIGN-BRIEF.md` to write the app's own `DESIGN.md`. Set design principles, the main task and recovery paths, UX acceptance criteria, and numeric performance budgets. Observe people doing the job and look for a measurable advantage over their current workflow.

Copy [the QA checklist master](../QA-checklist-master.md) to the app root as `QA-checklist.md` before building it. Keep the master rubric and case IDs and add app-specific cases for risky paths and supported devices. Refresh the checklist before building updates.

## 2. Implement (scoped agent)

Use a branch and acceptance tests. Use `packages/design-system` for semantic contracts and app-local screens for the product's identity. Keep pure logic testable separately from UI. Minimize work on startup and keep large lists, data operations, and assets within the app's budgets. Get authorization before adding tracking or changing permissions.

## 3. Adversarial review (independent pass)

Independently work through the main task and its failure paths. Review design and copy in context for clarity, accessibility, originality, and native behavior. Review data integrity, privacy, dependencies, and claims. Record every finding against the candidate, including minor defects.

## 4. Verification

Run static checks, domain and contrast tests, and per-platform JS bundles. Verify the actual signed candidates on physical devices for both supported platforms. Run the [design and UX review](design/QUALITY-GATE.md) and measure performance against the budgets in the app brief. Record observed results, screenshots, build numbers, and any outstanding work in the PR.

## 5. Release (explicit human authorization)

Follow [the app release checklist](RELEASE.md). Complete the app's QA checklist on the signed builds and require a score strictly above 9/10 in each rubric. A candidate with a known defect, a failed check, or missing evidence stays blocked. Verify the fix on the new candidate. Run `npm run release:check` with the app path and its evidence record and obtain explicit human authorization for the builds being submitted.

## 6. Feedback and kill criteria

Use App Store Connect and Play Console to review installs, retention, crashes, and store conversion. Review purchases and net revenue only for paid apps. Combine store results with consented user feedback. Use the thresholds declared in the experiment to decide whether to improve, continue, or stop.

Planner, builder, reviewer and verifier are separate roles or passes, not a mandate for an expensive multi-agent framework. No claimed test evidence without actual execution.

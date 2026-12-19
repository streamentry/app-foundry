# Foundry idea registry

This folder records incoming product hypotheses in a shared format used across App, Mac and Windows Foundry. The registry is an intake and routing tool. A listing does not authorize a build, establish demand, or forecast revenue.

- [registry.json](registry.json) contains this Foundry's routed ideas.
- [schema.json](schema.json) defines the required record fields and allowed states.

## Mobile search catalog · 17 December 2026

[mobile-500.csv](mobile-500.csv) records 500 founder-submitted iOS and Android concepts in source order. Search the CSV by query, task or ID. Working titles and tasks are condensed. The search phrases are hypotheses for research, including when they contain absolute claims or brand names. Neither subscription fatigue nor demand for a particular query has been established here.

This companion intake keeps the original 20-item OFL schema and source IDs intact. Refer to MOB IDs from product briefs. Keep the same ID when testing a different title. Space-separated related_work values identify possible overlaps by catalog ID, earlier OFL record or repository path. Blank means unchecked. Check the scored backlog and live products before promoting an idea.

| IDs | Cluster |
| --- | --- |
| MOB-001–025 | PDF, scanning and documents |
| MOB-026–050 | Local AI |
| MOB-051–075 | Journals, vaults and security |
| MOB-076–100 | Finance and asset ledgers |
| MOB-101–125 | Health, fitness and nutrition |
| MOB-126–150 | Large-print senior utilities |
| MOB-151–175 | Trades and construction |
| MOB-176–200 | Food safety, labs and compliance |
| MOB-201–225 | Agriculture and forestry |
| MOB-226–250 | Travel, aviation and marine |
| MOB-251–275 | Photo, video and audio |
| MOB-276–300 | Productivity and time |
| MOB-301–325 | Study and reference |
| MOB-326–350 | Home and vehicle management |
| MOB-351–375 | Family and caregiving |
| MOB-376–400 | Small business operations |
| MOB-401–425 | Developer and hardware tools |
| MOB-426–450 | Outdoor sports and hobby logs |
| MOB-451–475 | Music, kitchen and crafts |
| MOB-476–500 | Emergency, legal and life admin |

### First comparisons

- Compare MOB-176 with ColdHold. Observe a kitchen shift ending in an offline PDF. A missing export option belongs in the existing product if the workflow fits.
- Compare MOB-011 and MOB-045 on the same receipt set. Measure corrections and time to a usable CSV before splitting single and batch capture.
- Test MOB-105 and MOB-139 as two accessible views of the same log. Keep a single history and export format.

For each candidate, cite dated competitor and review evidence, test the main complaint with a representative user, and record a measurable switch criterion. Stop if the alternative already meets the need or the new workflow fails to improve it. Prefer an existing product or cohesive suite. A row carries no build, listing or pricing decision.

Use synthetic data for sensitive prototypes. Require qualified review, current sources and device testing before relying on medical, safety, financial, legal, security or compliance features. Never infer certification from local storage. Distinguish local processing from network actions such as calling, message delivery or LAN access. Verify model availability, rights and resource limits on target devices.

## Evidence rules

Treat all ideas and price points as unvalidated until supported by direct user evidence. Quantified market claims in the submitted brief arrived without sources. They are marked unverified in the registry note and are excluded from rankings, sales forecasts and public claims.

Keep idea IDs tied to the source list. Use `related_work` to link existing products and opportunities. Set the disposition to `existing-work-extension` or `overlap-review` when a concept may duplicate current work. Keep user research, paid commitments and measured benchmarks in the Foundry's existing evidence system.

## Promotion

Before building, follow the Foundry's current competitive, security and commercial gates. Offline value needs to solve a real privacy, connectivity, latency or ownership problem. State the specific local workflow and test it on the shipping platform. A cloud feature may remain optional, but it must not silently upload content or block local work.

## Existing catalogs

App Foundry's existing scored hypothesis inventory remains in [docs/ideas/README.md](../docs/ideas/README.md), with prior scored concepts in `docs/ideas/ideas.json`.

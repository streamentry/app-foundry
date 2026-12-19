# IT Cert & CPE Tracker: CertOak

**Rank 4/20 · Strong · 104 · unpublished research MVP.**

Precision credential-cycle dashboard and evidence ledger.

## Run

```sh
npm ci
npm run idea:start -- cert-oak
```

## Current scope

Record certification deadlines, user-entered credits and evidence. Shared offline Idea Lab renderer: typed inputs, local CRUD, timeline workflow, CSV and confirmation-gated JSON export/restore. Private, local records. No account, billing or scheduled notifications. Anonymous usage statistics (app opens, session length, feature counts) go to our own server, are not linked to you and are on until you turn them off in "Your data".

Fields: Certification; Renewal deadline; Issuer; Credits required (entered); Credits earned (entered); Evidence reference; Official rules or URL.

## Market and experiment

**Target:** Multi-certified cloud and security professionals.

AWS Jan 2025: 1.05m unique certified people, 1.42m active certifications; multi-vendor denominator unknown. [AWS](https://aws.amazon.com/certification/) · [Policy](https://aws.amazon.com/certification/policies/recertification/) · [June 2026 update](https://aws.amazon.com/blogs/training-and-certification/a-new-way-to-keep-your-aws-certification-current/).

**Competition:** [Renew IT](https://apps.apple.com/us/app/renew-it/id6761226169), [CertifydPro](https://apps.apple.com/us/app/certifydpro/id6751298103) ($2.99/mo or $24.99/year reported), [NotAfter](https://apps.apple.com/sg/app/notafter-cpe-tracker/id6799803769).

**Recurring value, GTM and counterargument:** Monthly CPE capture; cloud/security communities and credential-specific SEO. Risk: issuer portals and long renewal cycles.

**Test:** 100 multi-certified prospects; ≥10 add ≥2 certifications and ≥5 prepay $20/year; stop/reframe <5.

**Release gaps:** Versioned issuer rules, credit mapping, attachments. No compliance certification. Overlap CredRota.

[Design brief](DESIGN.md) · [Listing draft](store.json) · [Research archive](../../../docs/research/2026-12-04-subscription-opportunities.md). Name not cleared; no native build or store publication claimed.

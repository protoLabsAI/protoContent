---
"@protolabsai/design": minor
---

Drop the flat-violet standalone-icon variants from the published assets: `protolabs-icon.svg`, `protolabs-icon-256.png`, `protolabs-icon-512.png`, `favicon.svg`. The standalone icon mark — favicon, in-app, inline-with-text — is now `protolabs-icon-outline.svg` on a transparent ground.

Downstream `brand-assets.config.json` setups that synced `favicon.svg` should switch the source to `protolabs-icon-outline.svg`.

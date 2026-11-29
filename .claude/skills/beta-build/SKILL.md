---
name: beta-build
description: Start an EAS cloud build of the Gnosi beta (Android preview APK or iOS beta). Only Manos starts this.
argument-hint: "android | ios"
disable-model-invocation: true
---

# Build a Gnosi beta

A build uses Expo account quota and creates a release artifact. Confirm the platform with Manos before step 3 if the argument is missing.

1. **Preconditions.** Working tree clean and on the commit to ship; `npm run typecheck` and `npm run beta:check:config` pass. Note: `npm run beta:check` (full check) also needs the beta environment variables, which live in EAS, not in this repo; never read `.env` to supply them.
2. **Why a build?** Say whether this change needs one: a new or upgraded native module, a permission, `app.json` native config, icons or splash change the fingerprint runtime and need a new installed build. JavaScript, lesson text and image assets usually ship as an OTA update instead (`/ota-update`).
3. **Build**, after Manos confirms:
   - Android: `npm run beta:android` (profile `preview`, internal APK, channel `preview`)
   - iOS: `npm run beta:ios` (profile `beta`, channel `beta`; needs Apple Developer setup)
   These run `npx eas-cli@latest`; they need Manos to be signed in to Expo on the machine running them.
4. Report the build URL and number. Remind Manos to install it and check one visible change on the device; a finished build is not device-tested.

Never change `app.json` EAS IDs, `eas.json` profiles or package identifiers to make a build pass.

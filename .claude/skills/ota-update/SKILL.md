---
name: ota-update
description: Publish an EAS Update (over-the-air) to installed Gnosi beta builds. Only Manos starts this.
argument-hint: "android | ios \"message\""
disable-model-invocation: true
---

# Publish an OTA update

An update reaches testers' installed apps on their next cold launches, so treat it as a release. Confirm platform and message with Manos before step 4.

1. **Preconditions.** On the commit to ship, working tree clean; `/validate` passed for this commit.
2. **Compatibility.** OTA only reaches installed builds with the same fingerprint runtime. If anything since the last build changed native inputs (native packages, permissions, `app.json` native config, icons, splash), stop: this needs `/beta-build` instead. When unsure, compare the runtime of the last build (`npx eas-cli@latest build:list --platform <p> --limit 1`) with the current one (`npx expo-updates fingerprint:generate --platform <p>`), and ask Manos if they differ.
3. **Content safety.** Published lesson IDs, question revisions and answer-slot order are unchanged unless this is a deliberate, tested compatibility revision.
4. **Publish**, after Manos confirms:
   - Android: `npm run beta:update:android -- --message "<message>"` (channel `preview`)
   - iOS: `npm run beta:update:ios -- --message "<message>"` (channel `beta`)
5. Report the update group ID and link. Remind Manos how to verify on a device: open the installed app online, let the download finish, close it fully, reopen. Expo Go does not test this path.

# Shareable arcade case link

Base: published `ee67d8d810f0a4a47a78e49c90c64ba6a673117c`.
Branch: `experiment/shareable-case-link`.
Worktree: `/tmp/goose-shareable-case-experiment`.

## Idea and hypothesis

A fresh `/?game=bridge-builder` visit opens that game's case. A friend can see
its trailer without finding its shelf box; insertion and game launch remain
deliberate actions. The default URL still opens the shelf. This tests the
navigation mechanism, not whether people share more or understand it better.

## Smallest change

- `app/components/ConsoleArcade.tsx`: client effect matches the first `game`
  query value against catalog IDs and opens only the existing case state. A ref
  consumes a successful match once; manual shelf selection also consumes it.
  The effect can retry a missing match when the live catalog changes. It records
  the corresponding shelf button for the existing dismissal focus behavior.
  No URL mutation, new routing, share button, sound trigger, insertion, or launch.
- `scripts/shareable-case-proof.cjs`: repeatable static-export browser proof using
  built-in Node WebSocket/CDP and installed headless Chrome, without dependencies
  or screenshots. Separate temporary browser profile, loopback server, external
  HTTPS blocked and external DNS disabled. The final run deletes its profile.
- `EXPERIMENTS.md`: this record.

## Verified evidence

`npm run build` passed production compilation, TypeScript, and all 31 static
pages. `git diff --check` passed.

`node --experimental-websocket scripts/shareable-case-proof.cjs` exited 0 on
Node v20.18.0 (the installed runtime needs this flag; package engines request
Node >=22.13). Actual exported page in headless installed Chrome verified:

- No parameter, unknown slug, encoded `<script>` value, and empty parameter:
  shelf remains open, dialog closed.
- `?game=bridge-builder`: correct case opens; local muted trailer loads and
  `currentTime` advances, demonstrating playback.
- Escape closes the case and restores focus to `Open Bridge Builder box`.
- Sorting after dismissal does not reopen the case; manually reopening works;
  Close case dismisses it again without reopening.
- Console `data-state` remains `empty`, no Play game anchor or iframe appears,
  and no runtime exception occurs throughout these checks.

Original checkout status remained its pre-existing untracked `node_modules`
symlink only. No main checkout source changes, push, deployment, merge, publish,
accounts, secrets, foreground UI, or screen/camera/microphone capture.

## Limits

The browser proof intentionally blocks the remote catalog and uses shipped
fallback data. Late live-only catalog matches and catalog refresh after dismissal
are supported by the effect/ref but were not browser-verified. Mobile layout,
YouTube trailers, backdrop dismissal, actual insertion/launch, and real-user
sharing behavior were not verified by this experiment. Earlier test-harness
attempts failed on the missing Node WebSocket flag, expression quoting, and DOM
serialization; all were corrected before the passing final run.

## Rollback and architecture takeaway

This branch is unpublished. Revert its commit to remove the experiment, or discard
the isolated worktree/branch when no longer needed. Dependencies are a symlink to
existing project dependencies, not a new installation. Build output is ignored.

The static shelf can accept a URL as a one-time client-side case selection:
preview state already exists separately from console state. Consuming the entry
intent is essential so catalog updates or ordinary browsing cannot trap visitors
in a reopening case. A future richer share/navigation feature should define URL
history and catalog readiness explicitly rather than turning this one-time effect
into bidirectional routing.

## Follow-up: case clicks and refresh

User reported shelf clicks did not update the URL. Based on current published
`1115de03efa572acf227d3e8d3b9e3fe5ba3d409`, branch `fix/case-url-sync` adds
`history.replaceState` for shelf selection and neighbor browsing. Dismissal
removes `game`; other query parameters and hashes remain. No history entry is
added per preview. Insertion and launch behavior are unchanged.

Production build, TypeScript, all 31 static pages and expanded headless Chrome
proof passed. Actual reload tests verify shelf click -> correct URL -> same case,
neighbor selection -> correct URL -> same neighbor, and dismissal -> no game
parameter -> shelf after reload. `source=friend` and `#collection` are preserved.
Earlier known/invalid/default links, trailer playback, focus, reopening and
empty-console checks pass too. No dependencies added; main checkout untouched.

The user explicitly approved publication of this correction after the initial
automatic approval review blocked the commit/push. The fix is rebased onto
`3d2a8b66472df0789367fdab2e607052a05b19e0`, preserving the newer shelf hover
and drag cues. Rollback is to revert the follow-up commit. URL writes at deliberate
selections complete the initial one-time read behavior without persisting console
state. Deployment and live verification results are reported in the task thread.

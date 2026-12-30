# Chroma · Fission for Electron

Build a collection of color palettes and inspect one successful action in
[Fission](https://fission.gg). Try this Electron app without a key or an account.

![Chroma Electron window showing a saved palette and its local Fission event](preview.png)

## Run locally

Use Node.js 22.12 or newer and npm. Chroma runs on x64 and arm64 builds
of Windows, macOS and Linux. On macOS, use Ventura (13) or newer.
On Linux, run the app in a desktop session.

Chroma now uses Electron 45.8.2. Compared with Electron 42, this example
no longer supports macOS 12, 32-bit Windows or 32-bit ARM Linux.
The requirements for `@fissiongg/sdk` 0.5.3 haven’t changed.

Start in a terminal with `FISSION_SEND_DEV` unset.

```sh
git clone https://github.com/SammySergiDev/fission-electron-example.git
cd fission-electron-example
npm ci
npm start
```

`npm ci` doesn't download the Electron runtime. The first `npm start` or
`npm test` gets it from GitHub, so keep network access for that run. To
download it ahead of time, run `npx --no-install install-electron` after
`npm ci`.

Use the arrow keys to browse. Click a swatch to copy its hex code, choose
**Save palette**, then open **Saved**. Your collection stays on your device.

The Fission panel shows `palette.saved` once the local write succeeds.
In **Local preview**, the main process checks that Fission’s local test recorder captured the event.
No analytics leave your device. Failed saves, removals and color copies
never trigger `palette.saved`.

## Check the integration offline

Once dependencies are installed, these checks send no analytics.

- `npm run doctor` checks SDK installation and local recording. Look for
  `installed: true`, `offline: true` and `runtime: "electron"`.
  `liveVerified: false` is expected.
- `npm test` runs the build and doctor. It opens a real Electron window in a fresh profile. On headless Linux, use `xvfb-run -a npm test`.

## Send a save to Development

**Only do this with permission.** Real events count toward usage. Use
[your app’s SDK key](https://docs.fission.gg/quickstart/#before-you-start)
and a fresh desktop profile. Chroma remembers consent on that profile.
The code sets `environment: 'development'`, so these events stay out of your
[Production reports](https://docs.fission.gg/guide/environments).

1. Close Chroma. In the terminal you’ll start it from, set the SDK key and
   the flag that allows sending. Copy the key from
   **Developers → SDK & Keys**. Keep it out of source files, screenshots and
   prompts. Never give the app a read token.

   **macOS or Linux**

   ```sh
   export FISSION_API_KEY="your SDK key"
   export FISSION_SEND_DEV=1
   ```

   **Windows PowerShell**

   ```powershell
   $env:FISSION_API_KEY = "your SDK key"
   $env:FISSION_SEND_DEV = "1"
   ```

   **Windows Command Prompt**

   ```bat
   set "FISSION_API_KEY=your SDK key"
   set "FISSION_SEND_DEV=1"
   ```

2. Run `npm start` in that terminal. On a fresh profile, **Analytics off**
   means the app is waiting for consent. **Local preview** means the key or the
   flag is missing.
3. In Chroma, check **Share saves**, then save a new palette.
4. Open [Events](https://app.fission.gg/app/events) for that app and select
   **Development**. Wait for the batch, reload history, open `palette.saved` and check
   `runtime: "electron"` and `colors: 5`. Copy **Reference → Event id**
   to verify this exact save. The local panel alone can’t confirm delivery.
5. Uncheck **Share saves**, save another palette and confirm no new save
   arrives. Close the app and clear both environment variables. A fresh
   terminal with the flag unset restores local preview.

## Follow setup progress

Open [Setup](https://app.fission.gg/app/onboarding#setup-progress) for the
same app. It moves from **Waiting** to **Connected** once Fission stores an
event. Development events never make an app **Live**. That takes a completed
action from a released build. Processing can take a moment, so
[check the existing event](https://docs.fission.gg/guide/first-event#setup-progress)
before resending.

### Optional read-only agent

Connect [Fission MCP](https://docs.fission.gg/guide/mcp#connect-with-oauth)
at `https://app.fission.gg/mcp`. Access covers every app in the approved
organization. Reports can reach the agent’s model provider. Sign in and approve
only an organization whose reports you can share. Give the agent the event
UUID from **Reference**, then ask it to do this.

> List my apps with `analytics_list_apps` and let me choose one. Use its
> public `appId` and the supplied `eventId` with `analytics_verify_setup`.
> Show the setup stage, which environments have data and the detected
> runtime. Don’t send any events.

A pending check can be repeated with the same IDs. To check the CLI separately,
[review the optional development command](https://docs.fission.gg/guide/first-event#development-check)
first. `npx --no-install fission doctor --live --json` requires permission and
sends two additional events, a session start and `fission.setup_verified`. They
count toward usage but never appear in reports. Its returned `eventId`
identifies the synthetic event. Use the UUID from `palette.saved` for Chroma.

## Use this pattern

```ts
client.track('palette.saved', { runtime: 'electron', colors: 5 })
```

- [Main process](src/electron.cts) creates one SDK client, checks each IPC sender and owns consent. It reports a choice as saved only when `saveConsent` returns `true`, and otherwise asks for a retry.
- [Sandboxed preload](src/preload.cts) lets the renderer report a save without passing arbitrary data or reading the key.
- [Save handler](src/main.ts) tracks after [local storage](src/palettes.ts)
  succeeds. Replace this step with a real success in your app.

Fission also manages sessions, an installation ID, version and device metadata.
Consent changes can send a receipt, including when you opt out.
Once you opt in, it also counts process crashes, without the message or a
stack trace. Set `captureCrashes: false` to turn that off. Chroma never sends
palette names, hex codes or clipboard contents and never calls `identify`.

A packaged app can’t see variables from your terminal. Before you ship your
own, [add the key at build time](https://docs.fission.gg/quickstart/electron#packaged-key).
Drop the `environment` line too, or set it to `'production'`. If you ship
Electron’s stock binary, [check both options](https://docs.fission.gg/guide/environments#stock-electron).
Anyone can extract a key from a desktop app, so use only an SDK key.

[Electron quickstart](https://docs.fission.gg/quickstart/electron) ·
[Tauri version](https://github.com/SammySergiDev/fission-tauri-example) ·
[MIT license](LICENSE)

Distributed by A.C.N. 699 749 570 PTY LTD.

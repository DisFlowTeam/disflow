# DisFlow Desktop

Tauri v2 shell for the DisFlow web application. The shell has no UI of its own:
it builds `apps/web-application` as a static SPA and loads it inside a native
window. It opens directly on the bot workspace (`/bots`), skipping the
marketing landing page. A few features are enabled only when the app detects
Tauri at runtime (currently the **Runner** tab).

> Desktop only. This package intentionally has no `gen/android` or `gen/ios`
> project and is excluded from the default Turborepo build, so `tauri build`
> always produces desktop bundles.

## Requirements

- Node.js 18+ and Yarn 4 (see the repository root).
- A Rust toolchain and the [Tauri system dependencies](https://v2.tauri.app/start/prerequisites/)
  for your platform.
- The workspace packages built once (`yarn build:packages`), because the web
  app consumes their `dist/` output.

## Development

```bash
yarn build:packages   # generator/utils/data → dist (only needed once)
yarn desktop:dev      # tauri dev + the SvelteKit dev server on :5173
```

`tauri dev` starts `yarn workspace web-application dev` itself. Editing files in
`apps/web-application` hot-reloads; editing a workspace package requires
`yarn build:packages` again.

> Nodepod is excluded from Vite's dependency optimizer (`optimizeDeps.exclude`
> in `apps/web-application/vite.config.ts`). The runtime resolves its process
> worker with `new URL("./__worker__.js", import.meta.url)`; pre-bundling moves
> `import.meta.url` into `.vite/deps`, where that file does not exist.
>
> The package's runtime-host registration is a module side effect that Rollup
> would otherwise drop in production. The Vite config marks the package
> side-effectful and the runner registers the browser host explicitly.

## Production build

```bash
yarn desktop:build
```

This runs `tauri build`, which:

1. executes `yarn workspace web-application build:desktop`
   (`scripts/build-desktop.mjs` sets `DISFLOW_DESKTOP=1`, which switches
   `svelte.config.js` to `@sveltejs/adapter-static` in SPA mode);
2. embeds `apps/web-application/build` into the native binary and bundles the
   platform installer(s).

Bundle targets come from `src-tauri/tauri.conf.json` (`"targets": "all"`), which
resolves to the installer formats of the host platform.

## Project layout

| Path                       | Purpose                                                    |
| -------------------------- | ---------------------------------------------------------- |
| `src-tauri/Cargo.toml`     | Rust crate (`disflow-desktop`) + Tauri dependencies        |
| `src-tauri/src/lib.rs`     | Builder: registers `tauri-plugin-http` and runs the app    |
| `src-tauri/tauri.conf.json`| Window, build hooks, `frontendDist`, bundle metadata       |
| `src-tauri/capabilities/`  | Window permissions; the HTTP plugin is scoped to http(s)    |
| `src-tauri/icons/`         | Generated desktop icons (`tauri icon`)                     |

## The Runner tab

The Runner is implemented in the web application, not in Rust:

- `apps/web-application/src/lib/runner/botRunner.ts` boots
  [`@r1ck404/nodepod`](https://github.com/R1ck404/Nodepod), a browser-native
  Node.js runtime, attaches an xterm.js terminal, generates the bot project,
  installs its dependencies and runs `node index.js`.
- The bot token and environment variables are decrypted with the user's
  passcode (sudo mode) for the run only, then injected into the pod as process
  environment and as an in-memory `.env` file.
- `apps/web-application/src/lib/runner/fetchBridge.ts` replaces `fetch` inside
  the pod's workers with a Tauri-backed implementation. Tauri APIs are not
  available in web workers, so workers forward requests to the main thread over
  `postMessage`; the main thread executes them with `@tauri-apps/plugin-http`
  and posts the response back. This is what lets a test run talk to Discord
  without the webview's CORS restrictions.
- `apps/web-application/src/lib/runner/undiciShim.ts` replaces `undici`'s entry
  inside the pod before each run. Discord's REST client falls back to undici's
  raw TCP/TLS strategy in Node-like environments, and nodepod's `tls` module is
  a stub, so the shim performs `undici.request` through the bridged `fetch`.
- `apps/web-application/src/lib/runner/workerRuntime.ts` patches nodepod's `ws`
  polyfill so it accepts the worker's native WebSocket (the polyfill requires a
  `window` object) and gives Discord's shard code an `Error` on `event.error`.

The Runner is intentionally a testing surface, not a host: sessions live in
memory and end with the window.

### SharedArrayBuffer

Nodepod enables its fastest paths (`execSync`, lean worker snapshots) when the
webview is cross-origin isolated. The shell does not send COOP/COEP headers by
default because that would also constrain cross-origin assets such as Discord
avatars; without them Nodepod logs a warning and falls back to async file
system access, which is fine for a test run.

# pluton

A terminal UI agent harness built with Node.js, TypeScript, OpenTUI and React.

## Requirements

- Node.js 26.4.0 or newer (OpenTUI uses Node's experimental FFI support).
- npm.

## Development

```sh
npm install
npm run dev
```

Press Ctrl+C to quit.

## Checks

```sh
npm test
npm run typecheck
```

## Run

```sh
npm start
```

The `pluton` CLI uses a Node.js launcher that starts the application with the OpenTUI-required `--experimental-ffi` flag. No Bun installation is needed.

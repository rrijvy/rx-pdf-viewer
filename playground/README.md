# rx-pdf-viewer playground

A local app for trying the library by hand. It is not part of the published npm package.

First time only, from the repo root:

```sh
npm install
npm --prefix playground install
```

Then, also from the repo root:

- `npm run playground` runs against the live source in `src/`, with hot reload.
- `npm run playground:dist` builds the library and runs against `dist/` through the package's real `exports`. Use it before a release. Restart it after each rebuild.

Both serve http://localhost:5173.

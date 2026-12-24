# rx-pdf-viewer documentation

The documentation site, made with [Starlight](https://starlight.astro.build).

From the root of the repository:

```bash
npm install                      # once
npm --prefix playground install  # once
npm --prefix docs-site install   # once
npm run docs                     # http://localhost:4321/rx-pdf-viewer/
```

`npm --prefix docs-site run build` writes the finished site to `docs-site/dist`.

## The examples

The pages in `src/content/docs/examples` show the examples from `playground/src/examples`. The code is read
from those files, so never copy it here. The running examples are a build of the playground, made each time
the site starts or builds. After changing an example, restart the site to see it running.

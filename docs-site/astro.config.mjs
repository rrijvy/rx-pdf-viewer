// @ts-check
import starlight from '@astrojs/starlight'
import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://rrijvy.github.io',
  // The site's folder on GitHub Pages. The `playground` script in package.json uses it too.
  base: '/rx-pdf-viewer',
  integrations: [
    starlight({
      title: 'rx-pdf-viewer',
      description: 'A PDF viewer for React that you arrange and style yourself.',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/rrijvy/rx-pdf-viewer' }],
      customCss: ['./src/styles/site.css'],
      sidebar: [
        { label: 'Home', link: '/' },
        {
          label: 'Guides',
          items: [
            'guides/getting-started',
            'guides/frameworks',
            'guides/layout',
            'guides/styling',
            'guides/custom-controls',
            'guides/opening-files',
            'guides/views',
            'guides/search',
            'guides/links-and-outline',
            'guides/download-and-print',
            'guides/password-protected-files',
            'guides/keyboard-and-full-screen',
          ],
        },
        { label: 'Examples', items: ['examples/basic', 'examples/custom-components', 'examples/full-viewer'] },
        {
          label: 'Reference',
          items: ['reference/rx-pdf-viewer', 'reference/components', 'reference/use-rx-pdf', 'reference/typescript'],
        },
        { label: 'Help', items: ['help/troubleshooting', 'help/upgrading', 'help/testing'] },
      ],
    }),
  ],
})

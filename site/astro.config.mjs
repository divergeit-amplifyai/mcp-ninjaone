// Documentation site for ninja-one-mcp. Pages are generated from ../docs and
// ../README.md by scripts/sync-docs.mjs; edit those files, not src/content/docs.
// The Pages workflow passes --site and --base; these defaults match it.
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  site: 'https://patrickking67.github.io',
  base: '/ninjaone-mcp',
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: 'NinjaOne MCP',
      description: 'MCP server for the NinjaOne RMM Public API v2. Read only by default, two gates for anything that changes a device.',
      logo: { src: './src/assets/icon.svg', alt: '' },
      favicon: '/icon.svg',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/patrickking67/ninjaone-mcp' }],
      editLink: { baseUrl: 'https://github.com/patrickking67/ninjaone-mcp/edit/main/' },
      customCss: ['./src/styles/brand.css'],
      lastUpdated: true,
      sidebar: [
        { label: 'Start', items: [{ slug: 'index', label: 'Overview' }, { slug: 'readme' , label: 'README' }] },
        { label: 'Use it', items: ['tools', 'api-tips', 'platform-notes', 'plugin'] },
        { label: 'Host it', items: ['deploy-azure', 'deploy-cloudflare', 'deploy-aws'] },
        { label: 'Build on it', items: ['design', 'api-coverage'] },
      ],
    }),
  ],
});

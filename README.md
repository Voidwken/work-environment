# work-environment
Splytpy

## Dashboard
A static workspace for AI production, social platforms, publishing, and account tools. Links can be searched and customized in each browser.

## Cloudflare Workers deployment
- Production branch: `main`
- Build command: `mkdir -p dist && cp index.html dist/index.html`
- Deploy command: `npx wrangler deploy`
- Root directory: `/`

Cloudflare Workers Builds deploys commits from the connected production branch. Browser-local link edits and favorites are independent of GitHub deployments.

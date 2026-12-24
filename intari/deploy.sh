#!/usr/bin/env bash
# Intari mirror deploy (Ops, 24.12.2026). Builds the tool for our address, applies our branding, binds the domain, deploys.
# Env: SITE (subdomain, e.g. dns), CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID. Repo root must be the working directory.
set -euo pipefail
export CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
export SITE_URL="https://${SITE}.intari.net"
npm ci --no-audit --no-fund >/dev/null 2>&1 || npm ci --no-audit --no-fund
node "$(dirname "$0")/apply-brand.mjs" sources
for s in build assets; do if grep -q "\"$s\":" package.json; then npm run -s $s >/dev/null 2>&1 || npm run -s $s; fi; done

node "$(dirname "$0")/apply-brand.mjs" output
python3 - "$SITE_URL" <<'PY'
import sys,re
host=sys.argv[0] if False else sys.argv[1].split('//')[1]; p='wrangler.toml'; s=open(p).read()
s=re.sub(r'(?m)^#?\s*SITE_URL\s*=\s*"[^"]*"', 'SITE_URL = "https://%s"'%host, s, count=1)
if 'pattern = "%s"'%host not in s:
    lines=s.split('\n'); i=next((k for k,l in enumerate(lines) if l.lstrip().startswith('[')),len(lines))
    lines[i:i]=['','# Intari mirror (Ops): our domain for this copy.','routes = [','  { pattern = "%s", custom_domain = true }'%host,']']; s='\n'.join(lines)
open(p,'w').write(s)
PY
npx --yes wrangler@4.177.0 deploy 2>&1 | grep -E 'Deployed|custom domain|ERROR|Version ID' || true

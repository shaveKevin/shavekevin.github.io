# tomoseek.com

Official site for **TomoSeek** — static GitHub Pages (`shavekevin.github.io`).

## Custom domain

- Repo Pages custom domain: `tomoseek.com`
- `CNAME` file at repo root

### DNS (Spaceship)

Point the apex and `www` to GitHub Pages:

| Type  | Host | Value                 |
| ----- | ---- | --------------------- |
| A     | `@`  | `185.199.108.153`     |
| A     | `@`  | `185.199.109.153`     |
| A     | `@`  | `185.199.110.153`     |
| A     | `@`  | `185.199.111.153`     |
| AAAA  | `@`  | `2606:50c0:8000::153` |
| AAAA  | `@`  | `2606:50c0:8001::153` |
| AAAA  | `@`  | `2606:50c0:8002::153` |
| AAAA  | `@`  | `2606:50c0:8003::153` |
| CNAME | `www`| `shavekevin.github.io`|

Remove any old parking A records on `@` first.

After DNS propagates, enable **Enforce HTTPS** in the repo Pages settings.

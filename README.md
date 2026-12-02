<div align="center">

<img src="assets/logo.png" alt="Region Changer Logo" width="128" height="128" />

# Region Changer

**Standalone Cloudflare Worker & External REST API to inspect, switch, and live-verify Smart & Targeted Placement regions across 135 GCP, AWS, and Azure datacenters.**

[![Platform](https://img.shields.io/badge/Cloudflare-Workers%20%26%20Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)
[![Regions](https://img.shields.io/badge/Regions-135%20Datacenters-0A6CFF?style=for-the-badge)](https://github.com/TernuxPJ/Region-Changer#supported-cloud-providers)
[![API](https://img.shields.io/badge/External%20API-REST%20v1%20%2B%20CORS-3B82F6?style=for-the-badge)](https://github.com/TernuxPJ/Region-Changer#external-rest-api-v1)
[![UI](https://img.shields.io/badge/UI-VexoStream%20Obsidian%20EN-22C55E?style=for-the-badge)](https://github.com/TernuxPJ/Region-Changer#key-features)
[![License](https://img.shields.io/badge/License-MIT-20232A?style=for-the-badge)](LICENSE)

[Overview](#overview) · [Key Features](#key-features) · [External API v1](#external-rest-api-v1) · [Live Verification](#live-execution-proof) · [Quick Start](#quick-start) · [Security](#security)

</div>

---

## Overview

**Region Changer** is a single-worker Cloudflare dashboard and **CORS-enabled External REST API** for switching the **Placement** configuration (`smart`, `off`, or any of **135 GCP, AWS, and Azure datacenters**) on Cloudflare Workers and Cloudflare Pages—complete with **Live Execution Location Proof** decoded directly from Cloudflare's physical datacenter IATA `colo` code.

It requires **no D1 database**, **no KV namespace**, and **no external CDNs**.

---

## Key Features

- **VexoStream-Inspired Obsidian UI (English-Only):** Pitch-black architectural grid canvas, top-bevel obsidian cards, electric blue accents, bundled offline fonts (`Inter`, `InterDisplay`, `LiberationMono`), and 37 bundled SVG country flags.
- **Live Execution Proof (`Test Location`):** Proves your Worker actually moved by executing an outbound probe from inside the Worker and decoding Cloudflare's physical datacenter IATA code (e.g., `BRU` → **Brussels, Belgium**, `FRA` → **Frankfurt, Germany**, `DEL` → **New Delhi, India**) alongside RTT and outbound IP.
- **CORS-Enabled External REST API (`/api/v1/*`):** Integrate region listing, status checks, placement switching, and live datacenter probing into external apps, CI pipelines, or scripts.
- **Safe `[assets]` & Secret Preservation:** Updates Worker placement in-place via `PATCH /workers/scripts/:name/settings` (preserving all code, secrets, and `[assets]` bindings without `Cannot use an assets binding without assets.`), with a `keep_assets: true` multipart fallback.
- **135 Cloud Datacenter Regions:** Searchable catalog covering **43 GCP**, **34 AWS**, and **58 Azure** regions, plus **Smart Placement (`smart`)** and **Off (`off`)**.
- **Optional Password Gate:** Set `ACCESS_PASSWORD` as a Worker Secret to guard the dashboard and authenticated API endpoints.

---

## External REST API (v1)

All `/api/v1/*` endpoints include full CORS headers (`Access-Control-Allow-Origin: *`) and support `OPTIONS` preflight requests. Pass your Cloudflare token via `X-CF-Token` or `Authorization: Bearer <token>` (or configure `CF_API_TOKEN` as a Worker Secret).

| Method | Endpoint | Auth | Description |
| :---: | :--- | :---: | :--- |
| `GET` | `/api/v1/regions` | Public | Lists all 135 regions (`?provider=gcp\|aws\|azure&q=frankfurt`) |
| `GET` | `/api/v1/probe` | Public | Runs a live outbound trace from the Worker and returns decoded physical datacenter (`colo`, `city`, `country`, `countryCode`, `outboundIp`, `rttMs`) |
| `GET` | `/api/v1/status` | Token | Reads active placement for `?target=<name>&type=worker\|pages&accountId=<id>` |
| `POST` | `/api/v1/placement` | Token | Updates placement (`{ targetName, targetType, region, accountId }`) |

<details>
<summary><strong>Examples: External API cURL Commands</strong></summary>

```bash
# 1. Verify live physical execution datacenter (colo proof)
curl -s https://region-changer.<your-subdomain>.workers.dev/api/v1/probe

# 2. List all Azure regions in Europe
curl -s "https://region-changer.<your-subdomain>.workers.dev/api/v1/regions?provider=azure&q=europe"

# 3. Switch a Worker's placement region externally
curl -X POST https://region-changer.<your-subdomain>.workers.dev/api/v1/placement \
  -H "Content-Type: application/json" \
  -H "X-CF-Token: <YOUR_CF_API_TOKEN>" \
  -d '{
    "targetType": "worker",
    "targetName": "my-worker",
    "region": "azure:belgiumcentral"
  }'
```

</details>

---

## Live Execution Proof

Cloudflare Workers send outbound traffic over Cloudflare's shared Anycast IPv6 space (`2a06:98c0:3600::103`), which generic IP databases often map to US headquarters even when your code executes in Europe or Asia. **Region Changer** inspects Cloudflare's own `cdn-cgi/trace` `colo` IATA code directly from inside the executing Worker and decodes 60+ global datacenters (`BRU`, `FRA`, `AMS`, `LHR`, `DEL`, `SIN`, `NRT`, etc.) to confirm the real physical execution location.

---

## Supported Cloud Providers

| Provider | Prefix | Regions | Example Datacenters |
| :--- | :---: | :---: | :--- |
| **Google Cloud (GCP)** | `gcp:` | **43** | `gcp:europe-west3` (Frankfurt), `gcp:europe-west4` (Netherlands), `gcp:us-east4` (Virginia), `gcp:asia-southeast1` (Singapore) |
| **Amazon Web Services (AWS)** | `aws:` | **34** | `aws:eu-central-1` (Frankfurt), `aws:eu-west-2` (London), `aws:us-east-1` (N. Virginia), `aws:me-central-1` (UAE) |
| **Microsoft Azure** | `azure:` | **58** | `azure:belgiumcentral` (Brussels), `azure:germanywestcentral` (Frankfurt), `azure:westeurope` (Netherlands), `azure:uaenorth` (Dubai) |

---

## Quick Start

```bash
git clone https://github.com/TernuxPJ/Region-Changer.git
cd Region-Changer
npm install
npx wrangler deploy
```

Optional Worker Secrets:

```bash
npx wrangler secret put CF_API_TOKEN
npx wrangler secret put ACCESS_PASSWORD
```

---

## Security

- **Zero Server-Side Token Storage:** Tokens passed via `X-CF-Token` or `Authorization` are forwarded strictly over HTTPS and never persisted.
- **Public Deployment Guard:** Set `ACCESS_PASSWORD` as a Worker Secret (passed via `X-Access-Password` for external API calls) when exposing a shared instance.

---

## License

Released under the **[MIT License](LICENSE)** — built by **Muvixo** (`TernuxPJ`).

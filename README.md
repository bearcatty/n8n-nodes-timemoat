# n8n-nodes-timemoat

Open-source, zero-dependency n8n community node and ready-to-import workflow templates for **[TimeMoat](https://github.com/bearcatty/timemoat)** — querying live supply-chain anomalies, longitudinal market & cloud prices, SHA-256 verified OEM PDF warranty cliffs, and the 47-dataset catalog.

- **Zero API keys or credentials required** (calls public read-only JSON snapshots at `https://supplyradar.bearcatty.workers.dev/data/*.json`)
- **Zero external runtime dependencies** (uses n8n's built-in `this.helpers.httpRequest` for Verified Community Node compliance)
- **AI Agent Tool ready** (`usableAsTool: true`)

## Supported Resources

1. **Supply-Chain Anomalies** (`anomalies.json`): Filter 11 developer & AI registries (OpenRouter, Homebrew Casks, HuggingFace, Official MCP Registry, WordPress, Firefox Add-ons, OSS License Radar, Open VSX, Grafana, NuGet, Atlassian) by vault, severity (`risk` / `drop` / `audit`), kind (`daily_diff` / `live_audit`), or keyword.
2. **Market Prices** (`market-prices-index.json`): Query 2,750+ tracked US/JP/EU heavy machinery, LiFePO4 cells, cloud/telco rates, prosumer hardware, and expedition travel prices, plus optional **CloudMarketDB**, **TourPriceDB**, and **SLALedger** flagship summaries.
3. **Warranty Cliffs** (`warranty-tariff-index.json`): Query 362 records across 8 official OEM warranty and tariff PDF vaults with `pdf_sha256` digests and direct PDF links.
4. **Full Catalog** (`timemoat-catalog.json`): List all 47 TimeMoat vaults and flagship trackers by track.

## Ready-to-Import Workflow Templates (`templates/`)

All 3 templates use standard built-in n8n nodes (`scheduleTrigger`, `httpRequest`, `code`, `if`, `slack`, `webhook`, `respondToWebhook`) with **zero hardcoded credentials**, so you can import them into any n8n Cloud or self-hosted instance immediately:

1. `templates/01-daily-supply-chain-rugpull-alert.json` — Daily 08:00 UTC alert for OpenRouter, HuggingFace, Homebrew, WordPress, Grafana, and Atlassian anomalies routed to Slack/Discord.
2. `templates/02-weekly-market-price-drop-monitor.json` — Weekly Monday 09:00 UTC digest of CloudMarketDB / TourPriceDB flagships plus filtered machinery/LiFePO4/telco price drops.
3. `templates/03-oem-warranty-cliff-checker-webhook.json` — On-demand `GET /timemoat-warranty-check?q=BYD&category=home_battery` webhook returning OEM PDF warranty traps and SHA-256 provenance.

## Development & Build

```bash
npm install
npm run build
```

## Provenance Publishing

Releases published on GitHub trigger `.github/workflows/publish.yml`, which builds and publishes to npm with `npm publish --provenance --access public`.

## License

MIT

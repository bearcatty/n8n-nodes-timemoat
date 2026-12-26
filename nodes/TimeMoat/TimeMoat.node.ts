import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';

const MCP_ENDPOINT = 'https://supplyradar.bearcatty.workers.dev/mcp';

interface McpRpcResponse<T> {
	jsonrpc: string;
	id: number | null;
	result?: {
		content?: Array<{ type: string; text?: string }>;
		structuredContent?: T;
		isError?: boolean;
	};
	error?: {
		code: number;
		message: string;
	};
}

interface AnomalyItem {
	id: string;
	kind: string;
	severity: string;
	radar: string;
	radar_label: string;
	vault?: string;
	vault_label?: string;
	entity_id: string;
	title: string;
	summary: string;
	delta_badge: string;
	date: string;
	previous_date: string | null;
	sha256: string;
	source_url: string;
}

interface AnomaliesPayload {
	generated_at_utc: string;
	latest_snapshot_utc: string;
	total_matched: number;
	returned: number;
	items: AnomalyItem[];
}

interface MarketPriceRecord {
	vault: string;
	track: string;
	title: string;
	brand: string;
	price: number | null;
	currency: string;
	verified_utc_date: string;
	source_url: string;
	tax_basis?: string | null;
	year?: number | string | null;
	hours?: number | string | null;
}

interface MarketPricesPayload {
	brand: string;
	generated_at_utc: string;
	latest_snapshot_utc: string;
	flagships: Record<string, IDataObject>;
	total_matched: number;
	returned: number;
	records: MarketPriceRecord[];
}

interface WarrantyCliffRecord {
	vault: string;
	category: string;
	brand_or_entity: string;
	summary: string;
	key_traps_or_rates: string[];
	pdf_sha256: string;
	pdf_url: string;
	source_url: string;
	verified_utc_date: string;
}

interface WarrantyCliffsPayload {
	brand: string;
	generated_at_utc: string;
	latest_snapshot_utc: string;
	vault_count: number;
	total_matched: number;
	returned: number;
	records: WarrantyCliffRecord[];
}

interface CatalogDataset {
	id: string;
	name: string;
	track: string;
	kind: string;
	cadence: string;
	entity_count: number;
	verified_utc_date: string;
	canonical_source_url: string;
	description: string;
}

interface CatalogPayload {
	brand: string;
	generated_at_utc: string;
	latest_snapshot_utc: string;
	total_datasets: number;
	returned: number;
	tracks: Record<string, string>;
	datasets: CatalogDataset[];
}

function clampLimit(val: number, maxVal: number): number {
	if (!Number.isFinite(val)) return Math.min(50, maxVal);
	return Math.max(1, Math.min(maxVal, Math.trunc(val)));
}

async function callMcpTool<T>(
	ctx: IExecuteFunctions,
	toolName: string,
	args: IDataObject,
): Promise<T> {
	const rpc = (await ctx.helpers.httpRequest({
		method: 'POST',
		url: MCP_ENDPOINT,
		headers: {
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		body: {
			jsonrpc: '2.0',
			id: 1,
			method: 'tools/call',
			params: {
				name: toolName,
				arguments: args,
			},
		},
		json: true,
	})) as McpRpcResponse<T>;

	if (rpc.error) {
		throw new Error(`TimeMoat MCP error ${rpc.error.code}: ${rpc.error.message}`);
	}

	if (rpc.result?.structuredContent) {
		return rpc.result.structuredContent;
	}

	const text = rpc.result?.content?.[0]?.text;
	if (typeof text === 'string') {
		return JSON.parse(text) as T;
	}

	return {} as T;
}

export class TimeMoat implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'TimeMoat',
		name: 'timeMoat',
		icon: 'file:timemoat.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["resource"]}}',
		description:
			'Query TimeMoat open longitudinal snapshots via MCP: supply-chain anomalies, market & cloud prices, OEM PDF warranty cliffs, and the 51-dataset catalog.',
		defaults: {
			name: 'TimeMoat',
		},
		inputs: ['main'],
		outputs: ['main'],
		usableAsTool: true,
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Supply-Chain Anomalies',
						value: 'anomalies',
						description: 'Live daily diffs and audits across 15 developer & AI registries',
					},
					{
						name: 'Market Prices',
						value: 'marketPrices',
						description:
							'2,750+ tracked machinery, LiFePO4, audio, cloud/telco & travel prices plus flagship summaries',
					},
					{
						name: 'Warranty Cliffs',
						value: 'warrantyCliffs',
						description: '362 records across 8 official OEM warranty & tariff PDF vaults',
					},
					{
						name: 'Full Catalog',
						value: 'catalog',
						description: 'Metadata for all 51 TimeMoat vaults and flagship trackers',
					},
				],
				default: 'anomalies',
			},

			// --- Supply-Chain Anomalies filters ---
			{
				displayName: 'Radar Vault',
				name: 'anomalyVault',
				type: 'options',
				displayOptions: {
					show: {
						resource: ['anomalies'],
					},
				},
				options: [
					{ name: 'All Radars', value: 'all' },
					{ name: 'AI Model Rates (OpenRouter)', value: 'ai-model-rates' },
					{ name: 'Atlassian Cloud Marketplace', value: 'atlassian-app-watch' },
					{ name: 'Firefox Extension Watch', value: 'ext-watch' },
					{ name: 'Grafana Plugin Catalog', value: 'grafana-plugin-watch' },
					{ name: 'Homebrew macOS Casks', value: 'brew-cask-watch' },
					{ name: 'HuggingFace Models & Datasets', value: 'hf-model-watch' },
					{ name: 'NuGet .NET Supply Watch', value: 'nuget-supply-watch' },
					{ name: 'Official MCP Server Registry', value: 'mcp-registry-watch' },
					{ name: 'Open VSX IDE Extensions', value: 'open-vsx-watch' },
					{ name: 'OSS License Radar', value: 'oss-license-radar' },
					{ name: 'WordPress Plugins & Themes', value: 'wp-plugin-watch' },
				],
				default: 'all',
			},
			{
				displayName: 'Severity',
				name: 'severity',
				type: 'options',
				displayOptions: {
					show: {
						resource: ['anomalies'],
					},
				},
				options: [
					{ name: 'All', value: 'all' },
					{ name: 'Risk', value: 'risk' },
					{ name: 'Price Drop', value: 'drop' },
					{ name: 'Audit', value: 'audit' },
				],
				default: 'all',
			},
			{
				displayName: 'Signal Kind',
				name: 'kind',
				type: 'options',
				displayOptions: {
					show: {
						resource: ['anomalies'],
					},
				},
				options: [
					{ name: 'All', value: 'all' },
					{ name: 'Daily Diff', value: 'daily_diff' },
					{ name: 'Live Audit', value: 'live_audit' },
				],
				default: 'all',
			},

			// --- Market Prices filters ---
			{
				displayName: 'Market Track',
				name: 'marketTrack',
				type: 'options',
				displayOptions: {
					show: {
						resource: ['marketPrices'],
					},
				},
				options: [
					{ name: 'All Tracks', value: 'all' },
					{ name: 'Cloud, SLA & Telco (2_cloud_sla)', value: '2_cloud_sla' },
					{ name: 'Machinery, Energy & Hardware (3_equipment_assets)', value: '3_equipment_assets' },
					{ name: 'Travel & Expeditions (4_travel_warranties)', value: '4_travel_warranties' },
				],
				default: 'all',
			},
			{
				displayName: 'Vault ID (Optional)',
				name: 'marketVault',
				type: 'string',
				default: '',
				placeholder: 'e.g. eu-lifepo4-cell-prices, jp-used-excavators',
				displayOptions: {
					show: {
						resource: ['marketPrices'],
					},
				},
			},
			{
				displayName: 'Include Flagship Summaries',
				name: 'includeFlagships',
				type: 'boolean',
				default: false,
				description:
					'Whether to prepend CloudMarketDB, TourPriceDB, and SLALedger flagship summary records',
				displayOptions: {
					show: {
						resource: ['marketPrices'],
					},
				},
			},

			// --- Warranty Cliffs filters ---
			{
				displayName: 'Category',
				name: 'warrantyCategory',
				type: 'options',
				displayOptions: {
					show: {
						resource: ['warrantyCliffs'],
					},
				},
				options: [
					{ name: 'All Categories', value: 'all' },
					{ name: 'Home Batteries', value: 'home_battery' },
					{ name: 'Solar Panels', value: 'solar_panel' },
					{ name: 'Mini-Split HVAC', value: 'minisplit_hvac' },
					{ name: 'Water Heaters', value: 'water_heater' },
					{ name: 'Med Marina Tariffs', value: 'med_marina' },
					{ name: 'Swiss Mountain Rail', value: 'mountain_rail' },
					{ name: 'US Timber Stumpage', value: 'timber_stumpage' },
					{ name: 'EU Boarding Schools', value: 'boarding_school' },
				],
				default: 'all',
			},

			// --- Full Catalog filters ---
			{
				displayName: 'Catalog Track',
				name: 'catalogTrack',
				type: 'options',
				displayOptions: {
					show: {
						resource: ['catalog'],
					},
				},
				options: [
					{ name: 'All Tracks', value: 'all' },
					{ name: '1. Dev & AI Supply Chain', value: '1_supply_chain' },
					{ name: '2. Cloud, SLA & Telco', value: '2_cloud_sla' },
					{ name: '3. Equipment & Assets', value: '3_equipment_assets' },
					{ name: '4. Travel & OEM Warranties', value: '4_travel_warranties' },
				],
				default: 'all',
			},

			// --- Shared Query & Limit ---
			{
				displayName: 'Search Query',
				name: 'query',
				type: 'string',
				default: '',
				description: 'Optional case-insensitive keyword filter',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: {
					minValue: 1,
					maxValue: 50,
				},
				default: 50,
				description: 'Max number of results to return (up to 50 per MCP call)',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			const resource = this.getNodeParameter('resource', i) as string;
			const query = (this.getNodeParameter('query', i, '') as string).trim();
			const queryLower = query.toLowerCase();
			const rawLimit = this.getNodeParameter('limit', i, 50) as number;

			if (resource === 'anomalies') {
				const vault = this.getNodeParameter('anomalyVault', i, 'all') as string;
				const severity = this.getNodeParameter('severity', i, 'all') as string;
				const kind = this.getNodeParameter('kind', i, 'all') as string;
				const effectiveLimit = clampLimit(rawLimit, 50);

				const args: IDataObject = {
					limit: severity !== 'all' || queryLower ? 50 : effectiveLimit,
				};
				if (vault !== 'all') args.radar = vault;
				if (kind !== 'all') args.kind = kind;

				const payload = await callMcpTool<AnomaliesPayload>(
					this,
					'list_verified_anomalies',
					args,
				);

				let results = (payload.items ?? []).map((r) => ({
					...r,
					vault: r.vault ?? r.radar,
					vault_label: r.vault_label ?? r.radar_label,
				}));

				if (severity !== 'all') {
					results = results.filter((r) => r.severity === severity);
				}
				if (queryLower) {
					results = results.filter((r) =>
						`${r.title} ${r.summary} ${r.entity_id} ${r.vault} ${r.delta_badge}`
							.toLowerCase()
							.includes(queryLower),
					);
				}

				for (const entry of results.slice(0, effectiveLimit)) {
					returnData.push({
						json: {
							...entry,
							latest_snapshot_utc: payload.latest_snapshot_utc,
						} as unknown as IDataObject,
						pairedItem: { item: i },
					});
				}
			} else if (resource === 'marketPrices') {
				const track = this.getNodeParameter('marketTrack', i, 'all') as string;
				const vault = (this.getNodeParameter('marketVault', i, '') as string).trim().toLowerCase();
				const includeFlagships = this.getNodeParameter('includeFlagships', i, false) as boolean;
				const effectiveLimit = clampLimit(rawLimit, 40);

				const args: IDataObject = { limit: effectiveLimit };
				if (track !== 'all') args.track = track;
				if (vault) args.vault = vault;
				if (query) args.query = query;

				const payload = await callMcpTool<MarketPricesPayload>(
					this,
					'query_market_prices',
					args,
				);

				if (includeFlagships && payload.flagships) {
					for (const flagship of Object.values(payload.flagships)) {
						if (track !== 'all' && flagship.track !== track) continue;
						returnData.push({
							json: {
								record_type: 'flagship',
								...flagship,
							},
							pairedItem: { item: i },
						});
					}
				}

				const results = payload.records ?? [];
				for (const entry of results.slice(0, effectiveLimit)) {
					returnData.push({
						json: {
							record_type: 'market_price',
							...entry,
							latest_snapshot_utc: payload.latest_snapshot_utc,
						} as unknown as IDataObject,
						pairedItem: { item: i },
					});
				}
			} else if (resource === 'warrantyCliffs') {
				const category = this.getNodeParameter('warrantyCategory', i, 'all') as string;
				const effectiveLimit = clampLimit(rawLimit, 40);

				const args: IDataObject = { limit: effectiveLimit };
				if (category !== 'all') args.category = category;
				if (query) args.query = query;

				const payload = await callMcpTool<WarrantyCliffsPayload>(
					this,
					'query_warranty_cliffs',
					args,
				);

				const results = payload.records ?? [];
				for (const entry of results.slice(0, effectiveLimit)) {
					returnData.push({
						json: {
							...entry,
							latest_snapshot_utc: payload.latest_snapshot_utc,
						} as unknown as IDataObject,
						pairedItem: { item: i },
					});
				}
			} else if (resource === 'catalog') {
				const track = this.getNodeParameter('catalogTrack', i, 'all') as string;
				const effectiveLimit = clampLimit(rawLimit, 50);

				const args: IDataObject = {};
				if (track !== 'all') args.track = track;

				const payload = await callMcpTool<CatalogPayload>(
					this,
					'list_timemoat_catalog',
					args,
				);

				let results = payload.datasets ?? [];
				if (queryLower) {
					results = results.filter((d) =>
						`${d.id} ${d.name} ${d.description} ${d.track}`
							.toLowerCase()
							.includes(queryLower),
					);
				}

				for (const entry of results.slice(0, effectiveLimit)) {
					returnData.push({
						json: {
							...entry,
							mcp_endpoint: MCP_ENDPOINT,
							latest_snapshot_utc: payload.latest_snapshot_utc,
						} as unknown as IDataObject,
						pairedItem: { item: i },
					});
				}
			}
		}

		return [returnData];
	}
}

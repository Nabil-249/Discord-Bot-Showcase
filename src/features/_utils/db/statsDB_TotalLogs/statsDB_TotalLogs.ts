import { DiscordWorkerContext } from '../../../..';
import { KVadapterSingle } from 'cloudflare-kv-adapter';

type statsDB_TotalLogs_DatabaseType = string;

const statsDB_TotalLogs_DatabaseDefaultData: statsDB_TotalLogs_DatabaseType = '0';

export function statsDB_TotalLogs(CTX: DiscordWorkerContext) {
	const database = new KVadapterSingle<statsDB_TotalLogs_DatabaseType>({
		KV: CTX.env.DB,
		key: 'statsDB_TotalLogs',
		default_data: statsDB_TotalLogs_DatabaseDefaultData
	});

	return database;
}

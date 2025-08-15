import { DiscordWorkerContext } from '../../../..';
import { KVadapterSingle } from 'cloudflare-kv-adapter';

type statsDB_TotalTickets_DatabaseType = string;

const statsDB_TotalTickets_DatabaseDefaultData: statsDB_TotalTickets_DatabaseType = '0';

export function statsDB_TotalTickets(CTX: DiscordWorkerContext) {
	const database = new KVadapterSingle<statsDB_TotalTickets_DatabaseType>({
		KV: CTX.env.DB,
		key: 'statsDB_TotalTickets',
		default_data: statsDB_TotalTickets_DatabaseDefaultData
	});

	return database;
}

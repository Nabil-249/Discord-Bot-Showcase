import { DiscordWorkerContext } from '../../../..';
import { KVadapterSingle } from 'cloudflare-kv-adapter';

type statsDB_NextTicketTimestamp_DatabaseType = string;

const statsDB_NextTicketTimestamp_DatabaseDefaultData: statsDB_NextTicketTimestamp_DatabaseType = '0';

export function statsDB_NextTicketTimestamp(CTX: DiscordWorkerContext) {
	const database = new KVadapterSingle<statsDB_NextTicketTimestamp_DatabaseType>({
		KV: CTX.env.DB,
		key: 'statsDB_NextTicketTimestamp',
		default_data: statsDB_NextTicketTimestamp_DatabaseDefaultData
	});

	return database;
}

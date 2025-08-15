import { DiscordWorkerContext } from '../../../..';
import { KVadapterSingle } from 'cloudflare-kv-adapter';

type statsDB_UsersRejected_DatabaseType = string;

const statsDB_UsersRejected_DatabaseDefaultData: statsDB_UsersRejected_DatabaseType = '0';

export function statsDB_UsersRejected(CTX: DiscordWorkerContext) {
	const database = new KVadapterSingle<statsDB_UsersRejected_DatabaseType>({
		KV: CTX.env.DB,
		key: 'statsDB_UsersRejected',
		default_data: statsDB_UsersRejected_DatabaseDefaultData
	});

	return database;
}

import { DiscordWorkerContext } from '../../../..';
import { KVadapterSingle } from 'cloudflare-kv-adapter';

type statsDB_UsersVerified_DatabaseType = string;

const statsDB_UsersVerified_DatabaseDefaultData: statsDB_UsersVerified_DatabaseType = '0';

export function statsDB_UsersVerified(CTX: DiscordWorkerContext) {
	const database = new KVadapterSingle<statsDB_UsersVerified_DatabaseType>({
		KV: CTX.env.DB,
		key: 'statsDB_UsersVerified',
		default_data: statsDB_UsersVerified_DatabaseDefaultData
	});

	return database;
}

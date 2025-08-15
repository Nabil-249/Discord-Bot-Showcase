import { DiscordWorkerContext } from '../../../..';
import { KVadapterSingle } from 'cloudflare-kv-adapter';

type statsDB_UsersDenied_DatabaseType = string;

const statsDB_UsersDenied_DatabaseDefaultData: statsDB_UsersDenied_DatabaseType = '0';

export function statsDB_UsersDenied(CTX: DiscordWorkerContext) {
	const database = new KVadapterSingle<statsDB_UsersDenied_DatabaseType>({
		KV: CTX.env.DB,
		key: 'statsDB_UsersDenied',
		default_data: statsDB_UsersDenied_DatabaseDefaultData
	});

	return database;
}

import { DiscordWorkerContext } from '../../../..';
import { KVadapterSingle } from 'cloudflare-kv-adapter';

type statsDB_TicketsClosedDueToOverDue_DatabaseType = string;

const statsDB_TicketsClosedDueToOverDue_DatabaseDefaultData: statsDB_TicketsClosedDueToOverDue_DatabaseType = '0';

export function statsDB_TicketsClosedDueToOverDue(CTX: DiscordWorkerContext) {
	const database = new KVadapterSingle<statsDB_TicketsClosedDueToOverDue_DatabaseType>({
		KV: CTX.env.DB,
		key: 'statsDB_TicketsClosedDueToOverDue',
		default_data: statsDB_TicketsClosedDueToOverDue_DatabaseDefaultData
	});

	return database;
}

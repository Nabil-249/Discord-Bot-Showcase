import { KVadapterMulti } from 'cloudflare-kv-adapter';
import { DiscordWorkerContext } from '../../../..';

interface openedTicketDB_DatabaseType {
	threadID: string;
	userID: string;
	lang: 'En' | 'Ar';
	closeTimestamp: string;
}

const openedTicketDB_DatabaseDefaultData: openedTicketDB_DatabaseType = {
	threadID: 'string',
	userID: 'string',
	lang: 'En',
	closeTimestamp: 'string'
};

export function openedTicketDB(CTX: DiscordWorkerContext) {
	const database = new KVadapterMulti<openedTicketDB_DatabaseType>({
		KV: CTX.env.DB,
		prefix: 'openedTicket_',
		default_data: openedTicketDB_DatabaseDefaultData
	});

	return database;
}

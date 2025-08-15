import { DiscordWorkerContext } from '../../../..';
import { KVadapterSingle } from 'cloudflare-kv-adapter';

interface archivedMonthlyStatsDB_DatabaseType {
	totalTickets: {
		timestamp: string;
		value: string;
	}[];
	ticketsClosedDueToOverDue: {
		timestamp: string;
		value: string;
	}[];
	usersVerified: {
		timestamp: string;
		value: string;
	}[];
	usersRejected: {
		timestamp: string;
		value: string;
	}[];
	usersDenied: {
		timestamp: string;
		value: string;
	}[];
}

const archivedMonthlyStatsDB_DatabaseDefaultData: archivedMonthlyStatsDB_DatabaseType = {
	totalTickets: [],
	ticketsClosedDueToOverDue: [],
	usersVerified: [],
	usersRejected: [],
	usersDenied: []
};

export function archivedMonthlyStatsDB(CTX: DiscordWorkerContext) {
	const database = new KVadapterSingle<archivedMonthlyStatsDB_DatabaseType>({
		KV: CTX.env.DB,
		key: 'archivedMonthlyStats',
		default_data: archivedMonthlyStatsDB_DatabaseDefaultData
	});

	return database;
}

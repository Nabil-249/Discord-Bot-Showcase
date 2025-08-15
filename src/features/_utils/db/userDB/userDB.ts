import { DiscordWorkerContext } from '../../../..';
import { KVadapterMulti, KVadapterSingle } from 'cloudflare-kv-adapter';

interface user_DatabaseType {
	nextTicketTimestamp: string;
	verified: {
		status: boolean;
		blameID: string;
		ticketID: string;
		timestamp: string;
	};
	tickets: {
		threadID: string;
		status: 'open' | 'closed' | 'verified' | 'rejected';
		reason: string;
		timestamp: string;
	}[];
	timesOpenedModalTimestamps: string[];
}

const user_DatabaseDefaultData: user_DatabaseType = {
	nextTicketTimestamp: '0',
	verified: {
		status: false,
		blameID: '',
		ticketID: '',
		timestamp: ''
	},
	tickets: [],
	timesOpenedModalTimestamps: []
};

export function userDB<T = 's'>(CTX: DiscordWorkerContext, userID?: string) {
	let database;

	if (userID) {
		database = new KVadapterSingle<user_DatabaseType>({
			KV: CTX.env.DB,
			key: `user_${userID}`,
			default_data: user_DatabaseDefaultData
		});
	} else {
		database = new KVadapterMulti<user_DatabaseType>({
			KV: CTX.env.DB,
			prefix: `user_`,
			default_data: user_DatabaseDefaultData
		});
	}

	return database as T extends 's' ? KVadapterSingle<user_DatabaseType> : KVadapterMulti<user_DatabaseType>;
}

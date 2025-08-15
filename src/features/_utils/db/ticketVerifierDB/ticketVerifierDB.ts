import { DiscordWorkerContext } from '../../../..';
import { KVadapterMulti, KVadapterSingle } from 'cloudflare-kv-adapter';

interface ticketVerifier_DatabaseType {
	usersVerified: {
		threadID: string;
		timestamp: string;
	}[];
	usersRejected: {
		threadID: string;
		timestamp: string;
	}[];
	usersDenied: {
		threadID: string;
		timestamp: string;
	}[];
}

const ticketVerifier_DatabaseDefaultData: ticketVerifier_DatabaseType = {
	usersVerified: [],
	usersRejected: [],
	usersDenied: []
};

export function ticketVerifierDB<T = 's'>(CTX: DiscordWorkerContext, userID?: string) {
	let database;

	if (userID) {
		database = new KVadapterSingle<ticketVerifier_DatabaseType>({
			KV: CTX.env.DB,
			key: `ticketVerifier_${userID}`,
			default_data: ticketVerifier_DatabaseDefaultData
		});
	} else {
		database = new KVadapterMulti<ticketVerifier_DatabaseType>({
			KV: CTX.env.DB,
			prefix: `ticketVerifier_`,
			default_data: ticketVerifier_DatabaseDefaultData
		});
	}

	return database as T extends 's' ? KVadapterSingle<ticketVerifier_DatabaseType> : KVadapterMulti<ticketVerifier_DatabaseType>;
}

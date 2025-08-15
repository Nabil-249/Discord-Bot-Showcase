import { DiscordWorkerContext } from '../../../..';
import { statsDB_UsersVerified } from './statsDB_UsersVerified';

export async function getStatsDB_UsersVerified(CTX: DiscordWorkerContext) {
	const statsDB_UsersVerified_DB = statsDB_UsersVerified(CTX);
	let statsDB_UsersVerified_Data = await statsDB_UsersVerified_DB.read();

	if (statsDB_UsersVerified_Data === null) {
		statsDB_UsersVerified_Data = statsDB_UsersVerified_DB.defaultData;
	}

	if (statsDB_UsersVerified_Data === false) {
		return false;
	}

	return statsDB_UsersVerified_Data;
}

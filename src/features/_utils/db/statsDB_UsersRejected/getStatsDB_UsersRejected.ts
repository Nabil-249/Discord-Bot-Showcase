import { DiscordWorkerContext } from '../../../..';
import { statsDB_UsersRejected } from './statsDB_UsersRejected';

export async function getStatsDB_UsersRejected(CTX: DiscordWorkerContext) {
	const statsDB_UsersRejected_DB = statsDB_UsersRejected(CTX);
	let statsDB_UsersRejected_Data = await statsDB_UsersRejected_DB.read();

	if (statsDB_UsersRejected_Data === null) {
		statsDB_UsersRejected_Data = statsDB_UsersRejected_DB.defaultData;
	}

	if (statsDB_UsersRejected_Data === false) {
		return false;
	}

	return statsDB_UsersRejected_Data;
}

import { DiscordWorkerContext } from '../../../..';
import { statsDB_UsersDenied } from './statsDB_UsersDenied';

export async function getStatsDB_UsersDenied(CTX: DiscordWorkerContext) {
	const statsDB_UsersDenied_DB = statsDB_UsersDenied(CTX);
	let statsDB_UsersDenied_Data = await statsDB_UsersDenied_DB.read();

	if (statsDB_UsersDenied_Data === null) {
		statsDB_UsersDenied_Data = statsDB_UsersDenied_DB.defaultData;
	}

	if (statsDB_UsersDenied_Data === false) {
		return false;
	}

	return statsDB_UsersDenied_Data;
}

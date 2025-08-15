import { DiscordWorkerContext } from '../../../..';
import { statsDB_TotalLogs } from './statsDB_TotalLogs';

export async function getStatsDB_TotalLogs(CTX: DiscordWorkerContext) {
	const statsDB_TotalLogs_DB = statsDB_TotalLogs(CTX);
	let statsDB_TotalLogs_Data = await statsDB_TotalLogs_DB.read();

	if (statsDB_TotalLogs_Data === null) {
		statsDB_TotalLogs_Data = statsDB_TotalLogs_DB.defaultData;
	}

	if (statsDB_TotalLogs_Data === false) {
		return false;
	}

	return statsDB_TotalLogs_Data;
}

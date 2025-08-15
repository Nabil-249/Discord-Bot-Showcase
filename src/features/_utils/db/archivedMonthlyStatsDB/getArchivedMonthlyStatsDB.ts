import { DiscordWorkerContext } from '../../../..';
import { archivedMonthlyStatsDB } from './archivedMonthlyStatsDB';

export async function getArchivedMonthlyStatsDB(CTX: DiscordWorkerContext) {
	const archivedMonthlyStats_DB = archivedMonthlyStatsDB(CTX);
	let archivedMonthlyStatsDB_Data = await archivedMonthlyStats_DB.read();

	if (archivedMonthlyStatsDB_Data === null) {
		archivedMonthlyStatsDB_Data = archivedMonthlyStats_DB.defaultData;
	}

	if (archivedMonthlyStatsDB_Data === false) {
		return false;
	}

	return archivedMonthlyStatsDB_Data;
}

import { DiscordWorkerContext } from '../../../..';
import { statsDB_TotalTickets } from './statsDB_TotalTickets';

export async function getStatsDB_TotalTickets(CTX: DiscordWorkerContext) {
	const statsDB_TotalTickets_DB = statsDB_TotalTickets(CTX);
	let statsDB_TotalTickets_Data = await statsDB_TotalTickets_DB.read();

	if (statsDB_TotalTickets_Data === null) {
		statsDB_TotalTickets_Data = statsDB_TotalTickets_DB.defaultData;
	}

	if (statsDB_TotalTickets_Data === false) {
		return false;
	}

	return statsDB_TotalTickets_Data;
}

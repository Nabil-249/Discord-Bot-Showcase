import { DiscordWorkerContext } from '../../../..';
import { statsDB_NextTicketTimestamp } from './statsDB_NextTicketTimestamp';

export async function getStatsDB_NextTicketTimestamp(CTX: DiscordWorkerContext) {
	const statsDB_NextTicketTimestamp_DB = statsDB_NextTicketTimestamp(CTX);
	let statsDB_NextTicketTimestamp_Data = await statsDB_NextTicketTimestamp_DB.read();

	if (statsDB_NextTicketTimestamp_Data === null) {
		statsDB_NextTicketTimestamp_Data = statsDB_NextTicketTimestamp_DB.defaultData;
	}

	if (statsDB_NextTicketTimestamp_Data === false) {
		return false;
	}

	return statsDB_NextTicketTimestamp_Data;
}

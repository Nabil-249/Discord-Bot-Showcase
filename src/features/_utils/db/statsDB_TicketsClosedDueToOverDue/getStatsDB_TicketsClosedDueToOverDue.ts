import { DiscordWorkerContext } from '../../../..';
import { statsDB_TicketsClosedDueToOverDue } from './statsDB_TicketsClosedDueToOverDue';

export async function getStatsDB_TicketsClosedDueToOverDue(CTX: DiscordWorkerContext) {
	const statsDB_TicketsClosedDueToOverDue_DB = statsDB_TicketsClosedDueToOverDue(CTX);
	let statsDB_TicketsClosedDueToOverDue_Data = await statsDB_TicketsClosedDueToOverDue_DB.read();

	if (statsDB_TicketsClosedDueToOverDue_Data === null) {
		statsDB_TicketsClosedDueToOverDue_Data = statsDB_TicketsClosedDueToOverDue_DB.defaultData;
	}

	if (statsDB_TicketsClosedDueToOverDue_Data === false) {
		return false;
	}

	return statsDB_TicketsClosedDueToOverDue_Data;
}

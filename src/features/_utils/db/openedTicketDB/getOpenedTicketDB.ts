import { DiscordWorkerContext } from '../../../..';
import { openedTicketDB } from './openedTicketDB';

export async function geOpenedTicketDB(CTX: DiscordWorkerContext, ticketID: string) {
	const openedTicket_DB = openedTicketDB(CTX);
	const ticketData = await openedTicket_DB.read(ticketID);

	if (!ticketData === false || ticketData === null) {
		return false;
	}

	return ticketData;
}

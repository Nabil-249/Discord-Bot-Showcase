import { DiscordWorkerContext } from '../../../..';
import { ticketVerifierDB } from './ticketVerifierDB';

export async function getTicketVerifierDB(CTX: DiscordWorkerContext, userID?: string) {
	const ticketVerifier_DB = ticketVerifierDB(CTX, userID);
	let ticketVerifier_Data = await ticketVerifier_DB.read();

	if (ticketVerifier_Data === null) {
		ticketVerifier_Data = ticketVerifier_DB.defaultData;
	}

	if (ticketVerifier_Data === false) {
		return false;
	}

	return ticketVerifier_Data;
}

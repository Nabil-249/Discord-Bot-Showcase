import { APIInteraction } from 'discord-api-types/v10';
import { interactionRespond } from 'discord-http-client';
import { DiscordWorkerContext } from '../../../..';
import { errorMsg, getStatsDB_NextTicketTimestamp, getUserDB } from '../../../_utils';

function openedTicket(lng: 'Ar' | 'En', ticketID: string) {
	if (lng === 'Ar') {
		return `❌ **| تم فتح تذكرة من قبل, الرجاء الضغط على هذا الرابط للمتابعة <#${ticketID}>**`;
	}

	return `❌ **| A ticket is already opened, click on this link to continue <#${ticketID}>**`;
}

function rateLimited(lng: 'Ar' | 'En', timestamp: string) {
	if (lng === 'Ar') {
		return `⏳ **| يمكنك فتح تذكرة <t:${timestamp}:R>**`;
	}

	return `⏳ **| You can open a ticket <t:${timestamp}:R>.**`;
}

export async function checkIfUserIsLimitedFromSubmitting(
	CTX: DiscordWorkerContext,
	Interaction: APIInteraction,
	userLng: 'Ar' | 'En'
) {
	// Getting the user data
	const userData = await getUserDB(CTX, Interaction.member?.user.id);

	if (userData === false) {
		return {
			result: false,
			response: await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg(userLng, 'CIUSLFS-1'),
				flags: ['Ephemeral']
			})
		} as const;
	}

	// Checking if the user has already a ticket opened already
	const latestTicket = userData.tickets[0];

	if (latestTicket?.status === 'open') {
		return {
			result: false,
			response: await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: openedTicket(userLng, latestTicket.threadID),
				flags: ['Ephemeral']
			})
		} as const;
	}

	// Checking if the user has to wait to open their next ticket
	const currentTime = Math.round(new Date().getTime() / 1000);

	if (userData.nextTicketTimestamp !== '0' && currentTime < Number(userData.nextTicketTimestamp)) {
		return {
			result: false,
			response: await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: rateLimited(userLng, userData.nextTicketTimestamp),
				flags: ['Ephemeral']
			})
		} as const;
	}

	// Getting the verificationStats data
	const statsDB_NextTicketTimestamp = await getStatsDB_NextTicketTimestamp(CTX);

	if (statsDB_NextTicketTimestamp === false) {
		return {
			result: false,
			response: await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg(userLng, 'CIUSLFS-2'),
				flags: ['Ephemeral']
			})
		} as const;
	}

	// Checking if enough time passed for the next ticket to be opened
	if (statsDB_NextTicketTimestamp !== '0' && currentTime < Number(statsDB_NextTicketTimestamp)) {
		return {
			result: false,
			response: await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: `${rateLimited(userLng, statsDB_NextTicketTimestamp)}`,
				flags: ['Ephemeral']
			})
		} as const;
	}

	return {
		result: true,
		response: null
	} as const;
}

import { createInteractionComponent, interactionRespond, messageDelete, messageSend } from 'discord-http-client';
import { DiscordWorkerContext, DiscordWorkerContextBindings } from '..';
import {
	errorMsg,
	getStatsDB_TicketsClosedDueToOverDue,
	getStatsDB_TotalTickets,
	getStatsDB_UsersDenied,
	getStatsDB_UsersRejected,
	getStatsDB_UsersVerified,
	getVerificationSettingsDB,
	statsDB_NextTicketTimestamp,
	statsDB_TicketsClosedDueToOverDue,
	statsDB_TotalTickets,
	statsDB_UsersDenied,
	statsDB_UsersRejected,
	statsDB_UsersVerified
} from '../features/_utils';

interface param {
	statsDBIssuesToFix: string[];
	CTX: DiscordWorkerContext;
	logsChannel?: string;
	ticketVerifierRole?: string;
}

export async function sendFixUpdatingStatsDBMsg({ statsDBIssuesToFix, CTX, logsChannel, ticketVerifierRole }: param) {
	// Checking if there are issues to fix
	if (statsDBIssuesToFix.length === 0) {
		return true;
	}

	// Setting the logsChannel incase it's undefined
	if (logsChannel === undefined) {
		const verificationSettings_Data = await getVerificationSettingsDB(CTX);

		if (verificationSettings_Data === false) {
			return false;
		}

		logsChannel = verificationSettings_Data.logsChannel;
		ticketVerifierRole = verificationSettings_Data.ticketVerifierRole;
	}

	// Sending a message for the ticket verifier to fix the issues
	const statsDBIssuesToFixString = statsDBIssuesString(statsDBIssuesToFix);

	statsDBIssuesToFix.forEach(issue => {
		fixUpdatingStatsDB_Button.data.custom_id += `|${issue}`;
	});

	const messageSendRes = await messageSend({
		token: CTX.env.DISCORD_BOT_TOKEN,
		channel_id: logsChannel,
		content: `<@&${ticketVerifierRole}>\n⚠️ __**Intervention Needed**__ ⚠️\n\nThe following issues has occured:\n${statsDBIssuesToFixString}`,
		components: [
			createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
				component_name: 'ACTION_ROW',
				data: {
					components: [fixUpdatingStatsDB_Button.data]
				}
			}).data
		]
	});

	return messageSendRes.result;
}

export const fixUpdatingStatsDB_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * FUSDBB|${databaseToBeUpdated}
		 * databaseToBeUpdated - the database that needs to be updated
		 */
		custom_id: 'FUSDBB|',
		style: 3,
		label: '🛠️ Fix'
	},
	run: async (Interaction, CTX) => {
		const verificationSettings_Data = await getVerificationSettingsDB(CTX);

		if (verificationSettings_Data === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'FIC-1'),
				flags: ['Ephemeral']
			});
		}

		const statsDBissuesToFix = Interaction.data.custom_id.split('|');
		const newStatsDBIssuesToFix: string[] = [];

		// ###########################
		// #- Next Ticket Timestamp -#
		// ###########################
		if (statsDBissuesToFix.includes('SDB1')) {
			const issueTimestamp = Math.round(new Date(Interaction.message.timestamp).getTime() / 1000);
			const minutesToAdd = 2.5;

			const statsDB_NextTicketTimestamp_WriteRes = await statsDB_NextTicketTimestamp(CTX).write(
				`${issueTimestamp + minutesToAdd * 60}`
			);

			if (statsDB_NextTicketTimestamp_WriteRes === false) {
				newStatsDBIssuesToFix.push('SDB1');
			}
		}
		// ###################
		// #- Total Tickets -#
		// ###################
		else if (statsDBissuesToFix.includes('SDB2')) {
			const statsDB_TotalTickets_Data = await getStatsDB_TotalTickets(CTX);

			if (statsDB_TotalTickets_Data === false) {
				newStatsDBIssuesToFix.push('SDB2');
			} else {
				const ticketNumber = Number(statsDB_TotalTickets_Data) + 1;
				const statsDB_TotalTickets_WriteRes = await statsDB_TotalTickets(CTX).write(`${ticketNumber}`);

				if (statsDB_TotalTickets_WriteRes === false) {
					newStatsDBIssuesToFix.push('SDB2');
				}
			}
		}
		// ###########################
		// #- Closed Opened Tickets -#
		// ###########################
		const thirdIssue = statsDBissuesToFix.find(issue => issue.startsWith('SDB3'));

		if (thirdIssue) {
			let ticketsCLosedDueToOverDue = NaN;
			const numberOfSuccessfullyClosedTickets = thirdIssue.split('_')[1]!;

			const statsDB_TicketsClosedDueToOverDue_Data = await getStatsDB_TicketsClosedDueToOverDue(CTX);
			if (statsDB_TicketsClosedDueToOverDue_Data) {
				ticketsCLosedDueToOverDue = Number(statsDB_TicketsClosedDueToOverDue_Data) + Number(numberOfSuccessfullyClosedTickets);
			}

			if (Number.isNaN(ticketsCLosedDueToOverDue) === false) {
				const statsDB_TicketsClosedDueToOverDue_WriteRes = await statsDB_TicketsClosedDueToOverDue(CTX).write(
					`${ticketsCLosedDueToOverDue}`
				);
				if (statsDB_TicketsClosedDueToOverDue_WriteRes === false) {
					newStatsDBIssuesToFix.push(`SDB3_${numberOfSuccessfullyClosedTickets}`);
				}
			}
		}
		// ####################
		// #- Users Rejected -#
		// ####################
		if (statsDBissuesToFix.includes('SDB4')) {
			let usersRejected = NaN;

			const statsDB_UsersRejected_Data = await getStatsDB_UsersRejected(CTX);
			if (statsDB_UsersRejected_Data) {
				usersRejected = Number(statsDB_UsersRejected_Data) + 1;
			}

			if (Number.isNaN(usersRejected) === false) {
				const statsDB_UsersRejected_WriteRes = await statsDB_UsersRejected(CTX).write(`${usersRejected}`);
				if (statsDB_UsersRejected_WriteRes === false) {
					newStatsDBIssuesToFix.push('SDB4');
				}
			}
		}
		// ####################
		// #- Users Verified -#
		// ####################
		else if (statsDBissuesToFix.includes('SDB5')) {
			let usersVerified = NaN;

			const statsDB_UsersVerified_Data = await getStatsDB_UsersVerified(CTX);
			if (statsDB_UsersVerified_Data) {
				usersVerified = Number(statsDB_UsersVerified_Data) + 1;
			}

			if (Number.isNaN(usersVerified) === false) {
				const statsDB_UsersVerified_WriteRes = await statsDB_UsersVerified(CTX).write(`${usersVerified}`);
				if (statsDB_UsersVerified_WriteRes === false) {
					newStatsDBIssuesToFix.push('SDB5');
				}
			}
		}
		// ####################
		// #- Users Denied -#
		// ####################
		else if (statsDBissuesToFix.includes('SDB6')) {
			let usersDenied = NaN;

			const statsDB_UsersDenied_Data = await getStatsDB_UsersDenied(CTX);
			if (statsDB_UsersDenied_Data) {
				usersDenied = Number(statsDB_UsersDenied_Data) + 1;
			}

			if (Number.isNaN(usersDenied) === false) {
				const statsDB_UsersDenied_WriteRes = await statsDB_UsersDenied(CTX).write(`${usersDenied}`);
				if (statsDB_UsersDenied_WriteRes === false) {
					newStatsDBIssuesToFix.push('SDB6');
				}
			}
		}

		// Deleting the message
		await messageDelete({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: Interaction.channel.id,
			message_id: Interaction.message.id
		});

		// Sending new issues to fix
		if (newStatsDBIssuesToFix.length > 0) {
			await sendFixUpdatingStatsDBMsg({
				statsDBIssuesToFix: newStatsDBIssuesToFix,
				CTX: CTX,
				logsChannel: verificationSettings_Data.logsChannel,
				ticketVerifierRole: verificationSettings_Data.ticketVerifierRole
			});

			return await interactionRespond({
				interaction_response_type: 'DeferredMessageUpdate'
			});
		}

		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: `✅ | **Issues has been fixed.**`,
			flags: ['Ephemeral']
		});
	}
});

function statsDBIssuesString(issuesToFix: string[]) {
	let statsDBIssuesToFixString = ``;

	issuesToFix.forEach((issue, index) => {
		if (issue === 'SDB1') {
			statsDBIssuesToFixString += '- Updating the timestamp to open the next ticket.';
		} else if (issue === 'SDB2') {
			statsDBIssuesToFixString += '- Updating the number of total tickets.';
		} else if (issue.startsWith('SDB3')) {
			statsDBIssuesToFixString += '- Updating the number of tickets closed due to overdue.';
		} else if (issue === 'SDB4') {
			statsDBIssuesToFixString += '- Updating the number of users that got rejected.';
		} else if (issue === 'SDB5') {
			statsDBIssuesToFixString += '- Updating the number of user that got verified.';
		} else if (issue === 'SDB6') {
			statsDBIssuesToFixString += '- Updating the number of users that denied verification.';
		}

		if (index !== issuesToFix.length - 1) {
			statsDBIssuesToFixString += '\n';
		}
	});

	return statsDBIssuesToFixString;
}

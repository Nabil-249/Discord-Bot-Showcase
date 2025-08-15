import { createInteractionComponent, interactionRespond, messageDelete, messageSend } from 'discord-http-client';
import { DiscordWorkerContext, DiscordWorkerContextBindings } from '..';
import { errorMsg, getTicketVerifierDB, getVerificationSettingsDB, ticketVerifierDB } from '../features/_utils';

interface param {
	ticketVerifierDBIssuesToFix: string[];
	CTX: DiscordWorkerContext;
	ticketVerifierID: string;
	threadID: string;
	logsChannel?: string;
	ticketVerifierRole?: string;
}

export async function sendFixUpdatingTicketVerifierDBMsg({
	ticketVerifierDBIssuesToFix,
	CTX,
	ticketVerifierID,
	threadID,
	logsChannel,
	ticketVerifierRole
}: param) {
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
	const ticketVerifierDBIssuesToFixString = ticketVerifierDBIssuesString(ticketVerifierDBIssuesToFix);
	fixUpdatingTicketVerifierDB_Button.data.custom_id += `${ticketVerifierID}|${threadID}`;

	ticketVerifierDBIssuesToFix.forEach(issue => {
		fixUpdatingTicketVerifierDB_Button.data.custom_id += `|${issue}`;
	});

	const messageSendRes = await messageSend({
		token: CTX.env.DISCORD_BOT_TOKEN,
		channel_id: logsChannel,
		content: `<@&${ticketVerifierRole}>\n⚠️ __**Intervention Needed**__ ⚠️\n\nThe following issues has occured:\n${ticketVerifierDBIssuesToFixString}`,
		components: [
			createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
				component_name: 'ACTION_ROW',
				data: {
					components: [fixUpdatingTicketVerifierDB_Button.data]
				}
			}).data
		]
	});

	return messageSendRes.result;
}

export const fixUpdatingTicketVerifierDB_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * FUTVDB|${ticketVerifierID}|${threadID}|${issueType}
		 * ticketVerifierID - the ID of the ticket verifier whose database needs to be fixed
		 * threadID - the ID of the thread ID that is involved with the database
		 * issueType - the issues type of the data that needs to be updated
		 */
		custom_id: 'FUTVDB|',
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

		statsDBissuesToFix.shift();
		const ticketVerifierID = statsDBissuesToFix.shift()!;
		const threadID = statsDBissuesToFix.shift()!;
		const issueTimestamp = Math.round(new Date(Interaction.message.timestamp).getTime() / 1000);

		const newTicketVerifierDBIssuesToFix: string[] = [];

		// ####################
		// #- Users Rejected -#
		// ####################
		if (statsDBissuesToFix.includes('TVDB1')) {
			const ticketVerifider_Data = await getTicketVerifierDB(CTX, ticketVerifierID);

			if (ticketVerifider_Data === false) {
				newTicketVerifierDBIssuesToFix.push('TVDB1');
			} else {
				ticketVerifider_Data.usersRejected.unshift({
					threadID: Interaction.channel!.id,
					timestamp: `${issueTimestamp}`
				});

				const ticketVerifiderDBRes = await ticketVerifierDB(CTX, ticketVerifierID).write(ticketVerifider_Data);

				if (ticketVerifiderDBRes === false) {
					newTicketVerifierDBIssuesToFix.push('TVDB1');
				}
			}
		}
		// ####################
		// #- Users Verified -#
		// ####################
		else if (statsDBissuesToFix.includes('TVDB2')) {
			const ticketVerifider_Data = await getTicketVerifierDB(CTX, ticketVerifierID);

			if (ticketVerifider_Data === false) {
				newTicketVerifierDBIssuesToFix.push('TVDB2');
			} else {
				ticketVerifider_Data.usersVerified.unshift({
					threadID: Interaction.channel!.id,
					timestamp: `${issueTimestamp}`
				});

				const ticketVerifiderDBRes = await ticketVerifierDB(CTX, ticketVerifierID).write(ticketVerifider_Data);

				if (ticketVerifiderDBRes === false) {
					newTicketVerifierDBIssuesToFix.push('TVDB2');
				}
			}
		}
		// ##################
		// #- Users Denied -#
		// ##################
		else if (statsDBissuesToFix.includes('TVDB3')) {
			const ticketVerifider_Data = await getTicketVerifierDB(CTX, ticketVerifierID);

			if (ticketVerifider_Data === false) {
				newTicketVerifierDBIssuesToFix.push('TVDB3');
			} else {
				ticketVerifider_Data.usersDenied.unshift({
					threadID: Interaction.channel!.id,
					timestamp: `${issueTimestamp}`
				});

				const ticketVerifiderDBRes = await ticketVerifierDB(CTX, ticketVerifierID).write(ticketVerifider_Data);

				if (ticketVerifiderDBRes === false) {
					newTicketVerifierDBIssuesToFix.push('TVDB3');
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
		if (newTicketVerifierDBIssuesToFix.length > 0) {
			await sendFixUpdatingTicketVerifierDBMsg({
				ticketVerifierDBIssuesToFix: newTicketVerifierDBIssuesToFix,
				threadID: threadID,
				ticketVerifierID: ticketVerifierID,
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

function ticketVerifierDBIssuesString(issuesToFix: string[]) {
	let statsDBIssuesToFixString = ``;

	issuesToFix.forEach((issue, index) => {
		if (issue === 'TVDB1') {
			statsDBIssuesToFixString += '- Updating the number of users rejected by the ticket verifier.';
		} else if (issue === 'TVDB2') {
			statsDBIssuesToFixString += '- Updating the number of users verified by the ticket verifier.';
		} else if (issue.startsWith('TVDB3')) {
			statsDBIssuesToFixString += '- Updating the number of users that denied verification on the hands of the ticket verifier.';
		}

		if (index !== issuesToFix.length - 1) {
			statsDBIssuesToFixString += '\n';
		}
	});

	return statsDBIssuesToFixString;
}

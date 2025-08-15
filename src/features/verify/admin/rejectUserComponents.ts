import { TextInputStyle } from 'discord-api-types/v10';
import { createInteractionComponent, interactionRespond, messageSend, threadLock } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { sendFixUpdatingStatsDBMsg } from '../../../_utils';
import {
	errorMsg,
	getStatsDB_UsersRejected,
	getTicketVerifierDB,
	getUserDB,
	getVerificationSettingsDB,
	openedTicketDB,
	parseMsg,
	sendLog,
	statsDB_UsersRejected,
	ticketVerifierDB,
	userDB
} from '../../_utils';
import { sendFixIssueMsg } from '../_utils';
import { sendFixUpdatingTicketVerifierDBMsg } from '../../../_utils/sendFixUpdatingTicketVerifierDBMsg';
import { fixClosingOpenedTicketsIssues_Button } from '../../../routes';

export const rejectUser_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * rejectUser_Button|${userID}|${userLng}
		 * userID - ID of the user that opened the ticket
		 * userLng - Language the user choose for verification
		 */
		custom_id: 'rejectUser_Button|',
		style: 4,
		label: 'Reject User'
	},
	run: async Interaction => {
		const userID = Interaction.data.custom_id.split('|')[1]!;
		const userLng = Interaction.data.custom_id.split('|')[2] as 'Ar' | 'En';

		rejectUser_Modal.data.custom_id += `${userID}|${userLng}`;

		return await interactionRespond({
			interaction_response_type: 'Modal',
			data: rejectUser_Modal.data
		});
	}
});

const rejectUser_TextInput = createInteractionComponent<DiscordWorkerContextBindings, 'TEXT_INPUT'>({
	component_name: 'TEXT_INPUT',
	data: {
		custom_id: 'rejectUser_TextInput',
		label: 'Reason For Rejection',
		style: TextInputStyle.Paragraph,
		required: true,
		placeholder: 'What is the reason for rejecting this user?'
	}
});

export const rejectUser_Modal = createInteractionComponent<DiscordWorkerContextBindings, 'MODAL'>({
	component_name: 'MODAL',
	data: {
		/**
		 * rejectUser_Modal|${userID}|${userLng}
		 * userID - ID of the user that opened the ticket
		 * userLng - Language the user choose for verification
		 */
		custom_id: 'rejectUser_Modal|',
		title: 'Reject User Reason',
		components: [
			createInteractionComponent<DiscordWorkerContextBindings, 'MODAL_ACTION_ROW'>({
				component_name: 'MODAL_ACTION_ROW',
				data: {
					components: [rejectUser_TextInput.data]
				}
			}).data
		]
	},
	run: async (Interaction, CTX) => {
		const userID = Interaction.data.custom_id.split('|')[1]!;
		const userLng = Interaction.data.custom_id.split('|')[2] as 'Ar' | 'En';

		// Getting the verificationSettings data
		const verificationSettings_Data = await getVerificationSettingsDB(CTX);

		if (verificationSettings_Data === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'RUC-1'),
				flags: ['Ephemeral']
			});
		}

    const { logsChannel, ticketVerifierRole } = verificationSettings_Data;

		const issuesToFix: string[] = [];

		// Sending the rejectionMessage
		const threadID = Interaction.channel!.id;
		const rejectionMessage = parseMsg(verificationSettings_Data[`rejectionMessage${userLng}`]);
		const rejectionMessageSendRes = await messageSend({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: threadID,
			...rejectionMessage,
			content: `<@${userID}> \n\n ${rejectionMessage.content ?? ''}`
		});

		if (rejectionMessageSendRes.result === false) {
			issuesToFix.push('3');
		}

		// Locking the thread
		const threadLockRes = await threadLock({
			token: CTX.env.DISCORD_BOT_TOKEN,
			thread_id: threadID
		});

		if (threadLockRes.result === false) {
			issuesToFix.push('1');
		}

		// Sending a message for the ticket verifier to fix the issues
		await sendFixIssueMsg({
			issuesToFix: issuesToFix,
			userID: userID,
			userLng: userLng,
			threadID: threadID,
			CTX: CTX,
			logsChannel: logsChannel,
			ticketVerifierRole: ticketVerifierRole
		});

    // Deleting the ticket from the openedTicketsDB
    const deleteOpenedTicketResult = await openedTicketDB(CTX).delete(threadID);
    
    if (deleteOpenedTicketResult === false) {
      const failedClosingTickets = `\n\`[<#${threadID}>|${threadID}|CLOT-DB]\``
      await messageSend({
        token: CTX.env.DISCORD_BOT_TOKEN,
        content: `<@&${ticketVerifierRole}>\n⚠️ __**Intervention Needed**__ ⚠️\n\nAn error happened with closing the following tickets:\n\n${failedClosingTickets}`,
        channel_id: logsChannel,
        components: [
          createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
            component_name: 'ACTION_ROW',
            data: {
              components: [fixClosingOpenedTicketsIssues_Button.data]
            }
          }).data
        ]
      });
    }

		// Updating the user's database
		const reason = Interaction.data.components[0]!.components[0]!.value!;

		const userData = await getUserDB(CTX, userID);
		if (userData === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'RUC-2'),
				flags: ['Ephemeral']
			});
		}

		userData.tickets[0]!.status = 'rejected';
		userData.tickets[0]!.reason = reason;

		const user_DB = userDB(CTX, userID);
		const userDBwriteRes = await user_DB.write(userData);

		if (userDBwriteRes === false) {
			await sendLog({
				CTX: CTX,
				title: 'Error',
				data: userDBwriteRes,
				errorID: 'RUC-3',
				logsChannel: logsChannel
			});

			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'RUC-3'),
				flags: ['Ephemeral']
			});
		}

		// Sending the log
		const ticketVerifierID = Interaction.member!.user.id;

		await sendLog({
			CTX: CTX,
			logsChannel: logsChannel,
			blameID: ticketVerifierID,
			title: 'Rejected User',
			data: `**User:** <@${userID}>\n**Ticket:** <#${threadID}>\n**Reason:**\n${reason}`,
			color: 13387334
		});

		// Updating the statsDB_UsersRejected
		let usersRejected = NaN;

		const statsDB_UsersRejected_Data = await getStatsDB_UsersRejected(CTX);
		if (statsDB_UsersRejected_Data) {
			usersRejected = Number(statsDB_UsersRejected_Data) + 1;
		}

		if (Number.isNaN(usersRejected) === false) {
			const statsDB_UsersRejected_WriteRes = await statsDB_UsersRejected(CTX).write(`${usersRejected}`);
			if (statsDB_UsersRejected_WriteRes === false) {
				await sendFixUpdatingStatsDBMsg({
					statsDBIssuesToFix: ['SDB4'],
					CTX: CTX,
					logsChannel: logsChannel,
					ticketVerifierRole: ticketVerifierRole
				});
			}
		}

		// Updating the ticketVerifiderDB
		const ticketVerifider_Data = await getTicketVerifierDB(CTX, ticketVerifierID);

		if (ticketVerifider_Data === false) {
			await sendFixUpdatingTicketVerifierDBMsg({
				ticketVerifierDBIssuesToFix: ['TVDB1'],
				threadID: threadID,
				ticketVerifierID: ticketVerifierID,
				CTX: CTX,
				logsChannel: logsChannel,
				ticketVerifierRole: ticketVerifierRole
			});
		} else {
			ticketVerifider_Data.usersRejected.unshift({
				threadID: threadID,
				timestamp: `${Math.round(new Date().getTime() / 1000)}`
			});

			const ticketVerifiderDBRes = await ticketVerifierDB(CTX, ticketVerifierID).write(ticketVerifider_Data);

			if (ticketVerifiderDBRes === false) {
				await sendFixUpdatingTicketVerifierDBMsg({
					ticketVerifierDBIssuesToFix: ['TVDB1'],
					threadID: threadID,
					ticketVerifierID: ticketVerifierID,
					CTX: CTX,
					logsChannel: logsChannel,
					ticketVerifierRole: ticketVerifierRole
				});
			}
		}

		return await interactionRespond({
			interaction_response_type: 'DeferredMessageUpdate'
		});
	}
});

export const rejectUserComponents = [rejectUser_Button, rejectUser_Modal];

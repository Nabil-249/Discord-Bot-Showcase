import { createInteractionComponent, interactionRespond, messageSend, threadLock } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { sendFixUpdatingStatsDBMsg } from '../../../_utils';
import {
	errorMsg,
	getStatsDB_UsersDenied,
	getTicketVerifierDB,
	getUserDB,
	getVerificationSettingsDB,
	openedTicketDB,
	sendLog,
	statsDB_UsersDenied,
	ticketVerifierDB,
	userDB
} from '../../_utils';
import { sendFixIssueMsg } from '../_utils';
import { sendFixUpdatingTicketVerifierDBMsg } from '../../../_utils/sendFixUpdatingTicketVerifierDBMsg';
import { fixClosingOpenedTicketsIssues_Button } from '../../../routes';

export const verificationReject_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * verificationReject_Button|${userID}|${userLng}|${ticketVerifierID}
		 * userID - ID of the user that opened the ticket
		 * userLng - Language the user choose for verification
		 * ticketVerifierID - ID of the ticket verifier that sent the button
		 */
		custom_id: 'verificationReject_Button|',
		style: 4,
		label: ''
	},
	run: async (Interaction, CTX) => {
		const userID = Interaction.data.custom_id.split('|')[1]!;
		const userLng = Interaction.data.custom_id.split('|')[2] as 'Ar' | 'En';
		const ticketVerifierID = Interaction.data.custom_id.split('|')[3]!;

		// Checking if the interaction is made by the user
		if (Interaction.member?.user.id !== userID) {
			return await interactionRespond({
				interaction_response_type: 'DeferredMessageUpdate'
			});
		}

		// Locking the thread
		const issuesToFix: string[] = [];
		const threadID = Interaction.channel.id;

		const threadLockRes = await threadLock({
			token: CTX.env.DISCORD_BOT_TOKEN,
			thread_id: threadID
		});

		if (threadLockRes.result === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg(userLng, 'VRC-1'),
				flags: ['Ephemeral']
			});
		}

    // Getting the verificationSettings data
    const verificationSettings_Data = await getVerificationSettingsDB(CTX);
    
    if (verificationSettings_Data === false) {
      return await interactionRespond({
        interaction_response_type: 'ChannelMessageWithSource',
        content: errorMsg('En', 'VAC-1'),
        flags: ['Ephemeral']
      });
    }

    const { logsChannel, ticketVerifierRole } = verificationSettings_Data;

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

		// Updating the user's ticket
		const userData = await getUserDB(CTX, Interaction.member!.user.id);

		if (userData === false) {
			issuesToFix.push('6');
		} else {
			userData.tickets[0]!.status = 'rejected';
			userData.tickets[0]!.reason = '- User denined the offer.';

			const user_DB = userDB(CTX, Interaction.member!.user.id);
			const userDBwriteRes = await user_DB.write(userData);

			if (userDBwriteRes === false) {
				issuesToFix.push('6');
			}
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

		// Sending the log
		await sendLog({
			CTX: CTX,
			blameID: ticketVerifierID,
			title: 'Rejected Verification',
			data: `**User:** <@${Interaction.member?.user.id}>\n**Ticket:** <#${threadID}>`,
			color: 13387334,
      logsChannel: logsChannel
		});

		// Updating statsDB_UsersDenied
		let usersDenied = NaN;

		const statsDB_UsersDenied_Data = await getStatsDB_UsersDenied(CTX);
		if (statsDB_UsersDenied_Data) {
			usersDenied = Number(statsDB_UsersDenied_Data) + 1;
		}

		if (Number.isNaN(usersDenied) === false) {
			const statsDB_UsersDenied_WriteRes = await statsDB_UsersDenied(CTX).write(`${usersDenied}`);
			if (statsDB_UsersDenied_WriteRes === false) {
				await sendFixUpdatingStatsDBMsg({
					statsDBIssuesToFix: ['SDB6'],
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
				ticketVerifierDBIssuesToFix: ['TVDB3'],
				threadID: threadID,
				ticketVerifierID: ticketVerifierID,
				CTX: CTX,
        logsChannel: logsChannel,
        ticketVerifierRole: ticketVerifierRole
			});
		} else {
			ticketVerifider_Data.usersDenied.unshift({
				threadID: threadID,
				timestamp: `${Math.round(new Date().getTime() / 1000)}`
			});

			const ticketVerifiderDBRes = await ticketVerifierDB(CTX, ticketVerifierID).write(ticketVerifider_Data);

			if (ticketVerifiderDBRes === false) {
				await sendFixUpdatingTicketVerifierDBMsg({
					ticketVerifierDBIssuesToFix: ['TVDB3'],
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

export const verificationRejectComponents = [verificationReject_Button];

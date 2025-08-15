import { createInteractionComponent, interactionRespond, messageSend, roleAddToMember, threadLock } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { sendFixUpdatingStatsDBMsg } from '../../../_utils';
import { sendFixUpdatingTicketVerifierDBMsg } from '../../../_utils/sendFixUpdatingTicketVerifierDBMsg';
import {
	errorMsg,
	getStatsDB_UsersVerified,
	getTicketVerifierDB,
	getUserDB,
	getVerificationSettingsDB,
	openedTicketDB,
	parseMsg,
	sendLog,
	statsDB_UsersVerified,
	ticketVerifierDB,
	userDB
} from '../../_utils';
import { sendFixIssueMsg } from '../_utils';
import { fixClosingOpenedTicketsIssues_Button } from '../../../routes';

export const verificationAccept_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * verificationAccept_Button|${userID}|${userLng}|${ticketVerifier}
		 * userID - ID of the user that opened the ticket
		 * userLng - Language the user choose for verification
		 * ticketVerifier - ID of the ticket verifier that sent the button
		 */
		custom_id: 'verificationAccept_Button|',
		style: 3,
		label: ''
	},
	run: async (Interaction, CTX) => {
		const issuesToFix: string[] = [];

		const userID = Interaction.data.custom_id.split('|')[1]!;
		const userLng = Interaction.data.custom_id.split('|')[2] as 'Ar' | 'En';
		const ticketVerifierID = Interaction.data.custom_id.split('|')[3]!;

		// Checking if the interaction is made by the user
		if (Interaction.member?.user.id !== userID) {
			return await interactionRespond({
				interaction_response_type: 'DeferredMessageUpdate'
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

    const { logsChannel, ticketVerifierRole, verifiedRole, welcomeChannel } = verificationSettings_Data;

		// Locking the thread
		const threadID = Interaction.channel.id;

		const threadLockRes = await threadLock({
			token: CTX.env.DISCORD_BOT_TOKEN,
			thread_id: threadID
		});

		if (threadLockRes.result === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'VAC-2'),
				flags: ['Ephemeral']
			});
		}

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

		// Updating user's ticket & verified status
		const userData = await getUserDB(CTX, userID);

		if (userData === false) {
			issuesToFix.push(`7_${ticketVerifierID}`);
		} else {
			userData.tickets[0]!.status = 'verified';
			userData.verified = {
				status: true,
				blameID: ticketVerifierID,
				ticketID: threadID,
				timestamp: `${Math.round(new Date().getTime() / 1000)}`
			};

			const user_DB = userDB(CTX, userID);
			const userDBwriteRes = await user_DB.write(userData);

			if (userDBwriteRes === false) {
				issuesToFix.push(`7_${ticketVerifierID}`);
			}
		}

		// Adding the verified role to the member
		const addVerifiedRoleRes = await roleAddToMember({
			token: CTX.env.DISCORD_BOT_TOKEN,
			guild_id: CTX.env.GUILD_ID,
			member_id: userID,
			role_id: verifiedRole
		});

		if (addVerifiedRoleRes.result === false) {
			issuesToFix.push('8');
		}

		// Adding the language role to the member
		const addLangRoleRes = await roleAddToMember({
			token: CTX.env.DISCORD_BOT_TOKEN,
			guild_id: CTX.env.GUILD_ID,
			member_id: userID,
			role_id: verificationSettings_Data[`lang${userLng}Role`]
		});

		if (addLangRoleRes.result === false) {
			issuesToFix.push('9');
		}

		// Send the welcome message
		const welcomeMessage = parseMsg(verificationSettings_Data[`welcomeMessage${userLng}`]);

		const sendMsgRes = await messageSend({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: welcomeChannel,
			...welcomeMessage,
			content: `<@${userID}> \n ${welcomeMessage.content ?? ''}`
		});

		if (sendMsgRes.result === false) {
			issuesToFix.push('2');
		}

		// Sending a message for the ticket verifier to fix any issues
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
			logsChannel: logsChannel,
			blameID: ticketVerifierID,
			title: 'Accepted Verification',
			data: `**User:** <@${userID}>\n**Ticket:** <#${threadID}>`,
			color: 4639836
		});

		// Updating statsDB_UsersVerified
		let usersVerified = NaN;

		const statsDB_UsersVerified_Data = await getStatsDB_UsersVerified(CTX);
		if (statsDB_UsersVerified_Data) {
			usersVerified = Number(statsDB_UsersVerified_Data) + 1;
		}

		if (Number.isNaN(usersVerified) === false) {
			const statsDB_UsersVerified_WriteRes = await statsDB_UsersVerified(CTX).write(`${usersVerified}`);
			if (statsDB_UsersVerified_WriteRes === false) {
				await sendFixUpdatingStatsDBMsg({
					statsDBIssuesToFix: ['SDB5'],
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
				ticketVerifierDBIssuesToFix: ['TVDB2'],
				threadID: threadID,
				ticketVerifierID: ticketVerifierID,
				CTX: CTX,
				logsChannel: logsChannel,
				ticketVerifierRole: ticketVerifierRole
			});
		} else {
			ticketVerifider_Data.usersVerified.unshift({
				threadID: threadID,
				timestamp: `${Math.round(new Date().getTime() / 1000)}`
			});

			const ticketVerifiderDBRes = await ticketVerifierDB(CTX, ticketVerifierID).write(ticketVerifider_Data);

			if (ticketVerifiderDBRes === false) {
				await sendFixUpdatingTicketVerifierDBMsg({
					ticketVerifierDBIssuesToFix: ['TVDB2'],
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

export const verificationAcceptComponents = [verificationAccept_Button];

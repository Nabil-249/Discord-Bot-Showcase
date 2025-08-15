import {
	checkUserHasRole,
	createInteractionComponent,
	interactionRespond,
	messageDelete,
	messageSend,
	roleAddToMember,
	threadLock
} from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { errorMsg, getUserDB, getVerificationSettingsDB, openedTicketDB, parseMsg, sendLog, userDB } from '../../_utils';
import { issuesString, sendFixIssueMsg } from '../_utils';

export const fixIssue_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * FIB|${userID}|${userLng}|${threadID}|${issueTypes}
		 * userID - the ID of the user that opened the ticket
		 * userLng - Language the user choose for verification
		 * threadID - the ID of the thread for the ticket
		 * issueTypes - the type of the issue that needs to be fixed
		 */
		custom_id: 'FIB|',
		style: 3,
		label: '🛠️ Fix'
	},
	run: async (Interaction, CTX) => {
		// Getting the verificationSettings data
		const verificationSettings_Data = await getVerificationSettingsDB(CTX);

		if (verificationSettings_Data === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'FIC-1'),
				flags: ['Ephemeral']
			});
		}

		const issuesToFix = Interaction.data.custom_id.split('|');
		const newIssuesToFix: string[] = [];

		issuesToFix.shift();
		const userID = issuesToFix.shift()!;
		const userLng = issuesToFix.shift() as 'Ar' | 'En';
		const threadID = issuesToFix.shift()!;
		const issueTimestamp = Math.round(new Date(Interaction.message.timestamp).getTime() / 1000);

		// Locking the thread
		if (issuesToFix.includes('1')) {
			// Locking the thread
			const threadLockRes = await threadLock({
				token: CTX.env.DISCORD_BOT_TOKEN,
				thread_id: threadID
			});

			if (threadLockRes.result === false) {
				newIssuesToFix.push('1');
			}
		}

		// Sending the welcome message for the user
		if (issuesToFix.includes('2')) {
			const welcomeMessage = parseMsg(verificationSettings_Data.welcomeChannel);

			const sendMsgRes = await messageSend({
				token: CTX.env.DISCORD_BOT_TOKEN,
				channel_id: verificationSettings_Data.welcomeChannel,
				...welcomeMessage,
				content: `<@${userID}> \n ${welcomeMessage.content ?? ''}`
			});

			if (sendMsgRes.result === false) {
				newIssuesToFix.push('2');
			}
		}

		// Sending the rejectionMessage to the user
		if (issuesToFix.includes('3')) {
			// Sending the rejectionMessage
			const rejectionMessage = parseMsg(verificationSettings_Data[`rejectionMessage${userLng}`]);
			const rejectionMessageSendRes = await messageSend({
				token: CTX.env.DISCORD_BOT_TOKEN,
				channel_id: threadID,
				...rejectionMessage,
				content: `<@${userID}> \n\n ${rejectionMessage.content ?? ''}`
			});

			if (rejectionMessageSendRes.result === false) {
				newIssuesToFix.push('3');
			}
		}

		// Inserting the ticket to the user's db
		if (issuesToFix.includes('4')) {
			const userData = await getUserDB(CTX, userID);

			if (userData === false) {
				newIssuesToFix.push('4');
			} else {
				const daysToAdd = 7;

				userData.nextTicketTimestamp = `${issueTimestamp + daysToAdd * 60 * 60 * 24}`;
				userData.tickets.unshift({
					threadID: threadID,
					status: 'open',
					reason: '',
					timestamp: `${issueTimestamp}`
				});

				const userDBwriteRes = await userDB(CTX, userID).write(userData);
				if (userDBwriteRes === false) {
					newIssuesToFix.push('4');
				}
			}
		}

		// Updating user's timesOpenedModalTimestamps
		if (issuesToFix.includes('5')) {
			const userData = await getUserDB(CTX, Interaction.member!.user.id);

			if (userData === false) {
				newIssuesToFix.push('5');
			} else {
				userData.timesOpenedModalTimestamps.push(`${issueTimestamp}`);

				const userDBwriteRes = await userDB(CTX, Interaction.member!.user.id).write(userData);
				if (userDBwriteRes === false) {
					newIssuesToFix.push('5');
				}
			}
		}

		// Updating user's ticket rejectedOffer
		if (issuesToFix.includes('6')) {
			const userData = await getUserDB(CTX, Interaction.member!.user.id);

			if (userData === false) {
				newIssuesToFix.push('6');
			} else {
				const i = userData.tickets.findIndex(ticket => ticket.threadID === threadID);

				userData.tickets[i]!.status = 'rejected';
				userData.tickets[i]!.reason = '- User turned down the offer.';

				const user_DB = userDB(CTX, Interaction.member!.user.id);
				const userDBwriteRes = await user_DB.write(userData);

				if (userDBwriteRes === false) {
					newIssuesToFix.push('6');
				}
			}
		}

		// Updating user's ticket & verified status
		const seventhIssue = issuesToFix.find(issue => issue.startsWith('7'));

		if (seventhIssue) {
			const userData = await getUserDB(CTX, Interaction.member!.user.id);
			const ticketVerifierID = seventhIssue.split('_')[1]!;

			if (userData === false) {
				newIssuesToFix.push(`7_${ticketVerifierID}`);
			} else {
				userData.tickets[0]!.status = 'verified';
				userData.verified = {
					status: true,
					blameID: ticketVerifierID,
					ticketID: Interaction.channel.id,
					timestamp: `${issueTimestamp}`
				};

				const user_DB = userDB(CTX, Interaction.member!.user.id);
				const userDBwriteRes = await user_DB.write(userData);

				if (userDBwriteRes === false) {
					newIssuesToFix.push(`7_${ticketVerifierID}`);
				}
			}
		}

		// Adding the verified role to the member
		if (issuesToFix.includes('8')) {
			const addVerifiedRoleRes = await roleAddToMember({
				token: CTX.env.DISCORD_BOT_TOKEN,
				guild_id: CTX.env.GUILD_ID,
				member_id: userID,
				role_id: verificationSettings_Data.verifiedRole
			});

			if (addVerifiedRoleRes.result === false) {
				newIssuesToFix.push('8');
			}
		}

		// Adding the language role to the member
		if (issuesToFix.includes('9')) {
			// Checking if the user has a language role already
			const hasLangRole = checkUserHasRole(Interaction.member!.roles, [
				verificationSettings_Data.langEnRole,
				verificationSettings_Data.langArRole
			]);

			// Adding the language role if the user doesn't have one
			if (hasLangRole.result === false) {
				const addLangRoleRes = await roleAddToMember({
					token: CTX.env.DISCORD_BOT_TOKEN,
					guild_id: CTX.env.GUILD_ID,
					member_id: userID,
					role_id: verificationSettings_Data[`lang${userLng}Role`]
				});

				if (addLangRoleRes.result === false) {
					newIssuesToFix.push('9');
				}
			}
		}

		// Adding the opened ticket to the opened ticket database
		if (issuesToFix.includes('10')) {
			const closingTimestamp = new Date(issueTimestamp * 1000 + 7 * 24 * 60 * 60 * 1000);

			const openedTicket_DB = openedTicketDB(CTX);
			const openedTicketDBwriteRes = await openedTicket_DB.write(
				{
					closeTimestamp: `${closingTimestamp.getTime()}`,
					lang: userLng,
					threadID: threadID,
					userID: userID
				},
				threadID
			);

			if (openedTicketDBwriteRes === false) {
				newIssuesToFix.push('10');
			}
		}

		// Sending the logs if there are issues fixed
		const fixedIssues = issuesToFix.filter(issue => !newIssuesToFix.includes(issue));

		if (fixedIssues.length > 0) {
			const fixedIssuesString = issuesString(fixedIssues);

			await sendLog({
				CTX: CTX,
				logsChannel: verificationSettings_Data.logsChannel,
				blameID: Interaction.member?.user.id,
				title: 'Fixed Issues',
				data: `**Ticket:** <#${threadID}>\n${fixedIssuesString}`
			});
		}

		// Deleting the message
		await messageDelete({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: Interaction.channel.id,
			message_id: Interaction.message.id
		});

		// Sending new issues to fix
		if (newIssuesToFix.length > 0) {
			await sendFixIssueMsg({
				issuesToFix: issuesToFix,
				userID: userID,
				userLng: userLng,
				threadID: threadID,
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
			content: `✅ | **Issues with <#${threadID}> has been fixed.**`,
			flags: ['Ephemeral']
		});
	}
});

export const fixIssueComponents = [fixIssue_Button];

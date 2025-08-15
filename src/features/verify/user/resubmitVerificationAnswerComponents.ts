import { createInteractionComponent, interactionRespond, messageDelete, messageSend } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { errorMsg, sendLog } from '../../_utils';

export const resubmitVerificationAnswer_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * resubmitVerificationAnswer_Button|${ticketThreadID}|${userLng}|${logsChannelID}
		 * ticketThreadID - The ID of the thread where the ticket the user opened
		 * userLng - - Language the user choose for verification
		 * logsChannelID - The ID of logs channel
		 */
		custom_id: 'resubmitVerificationAnswer_Button|',
		style: 3,
		label: '⬜'
	},
	run: async (Interaction, CTX) => {
		const ticketThreadID = Interaction.data.custom_id.split('|')[1]!;
		const userLng = Interaction.data.custom_id.split('|')[2] as 'Ar' | 'En';
		const logsChannelID = Interaction.data.custom_id.split('|')[3]!;

		const answersSendRes = await messageSend({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: ticketThreadID,
			embeds: Interaction.message.embeds
		});

		if (answersSendRes.result === false) {
			await sendLog({
				CTX: CTX,
				title: 'Error',
				data: answersSendRes,
				errorID: 'RVAC-1',
				logsChannel: logsChannelID
			});

			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg(userLng, 'RVAC-1'),
				flags: ['Ephemeral']
			});
		}

		// Sending the log
		await sendLog({
			CTX: CTX,
			logsChannel: logsChannelID,
			title: 'Answers Submit',
			data: `**User:** <@${Interaction.member?.user.id}>\n**Ticket:** <#${ticketThreadID}>`
		});

		// Deleting the message
		await messageDelete({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: Interaction.channel.id,
			message_id: Interaction.message.id
		});

		return await interactionRespond({
			interaction_response_type: 'DeferredMessageUpdate'
		});
	}
});

export const resubmitVerificationAnswerComponents = [resubmitVerificationAnswer_Button];

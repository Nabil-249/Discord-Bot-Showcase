import { EmbedBuilder } from '@discordjs/builders';
import { APIEmbed } from 'discord-api-types/v10';
import { createInteractionComponent, interactionRespond, messageSend } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { errorMsg, getVerificationSettingsDB, sendLog } from '../../_utils';

function questionString(lng: 'Ar' | 'En') {
	if (lng === 'Ar') {
		return 'السؤال';
	}
	return 'Question';
}

export const sendQuestions_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * sendQuestions_Button|${userLng}
		 * userLng - Language the user choose for verification
		 */
		custom_id: 'sendQuestions_Button|',
		style: 2,
		label: 'Send Questions'
	},
	run: async (Interaction, CTX) => {
		// Getting the verificationSettings data
		const verificationSettings_Data = await getVerificationSettingsDB(CTX);

		if (verificationSettings_Data === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'SQC-1'),
				flags: ['Ephemeral']
			});
		}

		const userLng = Interaction.data.custom_id.split('|')[1] as 'Ar' | 'En';

		const keys = Object.keys(verificationSettings_Data.verificationQuestions)
			.filter(key => key.includes(userLng))
			.sort((a, b) => {
				const numA = parseInt(/\d+/.exec(a)![0]);
				const numB = parseInt(/\d+/.exec(b)![0]);
				return numA - numB;
			});

		const questionsEmbed: APIEmbed[] = [];

		keys.forEach((key, index) => {
			// @ts-expect-error Safely ignore this error
			// eslint-disable-next-line
			const question = verificationSettings_Data.verificationQuestions[key];

			const embed = new EmbedBuilder({
				title: `__**${questionString(userLng)} #${index + 1}**__`,
				description: `${question}`,
				color: 5096359
			}).toJSON();

			questionsEmbed.push(embed);
		});

		const questionsSendRes = await messageSend({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: Interaction.channel.id,
			embeds: questionsEmbed
		});

		if (questionsSendRes.result === false) {
			await sendLog({
				CTX: CTX,
				title: 'Error',
				data: questionsSendRes,
				errorID: 'SQC-2',
				logsChannel: verificationSettings_Data.logsChannel
			});

			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'SQC-2'),
				flags: ['Ephemeral']
			});
		}

		return await interactionRespond({
			interaction_response_type: 'DeferredMessageUpdate'
		});
	}
});

export const sendQuestionsComponents = [sendQuestions_Button];

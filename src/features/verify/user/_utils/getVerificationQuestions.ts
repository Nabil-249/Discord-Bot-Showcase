import {
	APIActionRowComponent,
	APIMessageButtonInteractionData,
	APIMessageComponentButtonInteraction,
	APITextInputComponent,
	TextInputStyle
} from 'discord-api-types/v10';
import { createInteractionComponent, interactionRespond } from 'discord-http-client';
import { DiscordWorkerContext, DiscordWorkerContextBindings } from '../../../..';
import { errorMsg, getUserDB, getVerificationSettingsDB, sendLog, userDB } from '../../../_utils';
import { sendFixIssueMsg } from '../../_utils';

interface param {
	CTX: DiscordWorkerContext;
	Interaction: APIMessageComponentButtonInteraction & { data: APIMessageButtonInteractionData };
	userLng: 'Ar' | 'En';
}

function textInputLabel(lng: 'Ar' | 'En') {
	if (lng === 'Ar') {
		return 'إجابة السؤال رقم';
	}
	return 'Answer For Question No';
}

function textInputPlaceholder(lng: 'Ar' | 'En') {
	if (lng === 'Ar') {
		return 'ادخل اجابتك هنا.';
	}
	return 'Write your answer here.';
}

export async function getVerificationQuestions({ Interaction, CTX, userLng }: param) {
	// Getting the verificationSettings data
	const verificationSettings_Data = await getVerificationSettingsDB(CTX);

	if (verificationSettings_Data === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg('En', 'GVQ-1'),
			flags: ['Ephemeral']
		});
	}

	// Getting the questions
	const verificationQuestions: APIActionRowComponent<APITextInputComponent>[] = [];

	const keys = Object.keys(verificationSettings_Data.verificationQuestions)
		.filter(key => key.includes(userLng))
		.sort((a, b) => {
			const numA = parseInt(/\d+/.exec(a)![0]);
			const numB = parseInt(/\d+/.exec(b)![0]);
			return numA - numB;
		});

	keys.forEach((key, index) => {
		const verificationQuestion_TextInput = createInteractionComponent<DiscordWorkerContextBindings, 'TEXT_INPUT'>({
			component_name: 'TEXT_INPUT',
			data: {
				custom_id: key,
				label: `${textInputLabel(userLng)} #${index + 1}`,
				style: TextInputStyle.Paragraph,
				min_length: 1,
				max_length: 350,
				placeholder: textInputPlaceholder(userLng),
				required: true,
				// @ts-expect-error Safely ignore this error
				// eslint-disable-next-line
				value: verificationSettings_Data.verificationQuestions[key]
			}
		});

		const actionRow = createInteractionComponent<DiscordWorkerContextBindings, 'MODAL_ACTION_ROW'>({
			component_name: 'MODAL_ACTION_ROW',
			data: {
				components: [verificationQuestion_TextInput.data]
			}
		}).data;

		verificationQuestions.push(actionRow);
	});

	// Updating the user's database
	const issuesToFix: string[] = [];
	const userData = await getUserDB(CTX, Interaction.member!.user.id);

	if (userData === false) {
		issuesToFix.push('5');
	} else {
		const currentTime = Math.round(new Date().getTime() / 1000);
		userData.timesOpenedModalTimestamps.push(`${currentTime}`);

		const userDBwriteRes = await userDB(CTX, Interaction.member!.user.id).write(userData);
		if (userDBwriteRes === false) {
			issuesToFix.push('5');
		}
	}

	// Sending a message for the ticket verifier to fix the issues
	await sendFixIssueMsg({
		issuesToFix: issuesToFix,
		userID: Interaction.member!.user.id,
		userLng: userLng,
		threadID: Interaction.channel.id,
		CTX: CTX,
		logsChannel: verificationSettings_Data.logsChannel,
		ticketVerifierRole: verificationSettings_Data.ticketVerifierRole
	});

	// Sending the log
	await sendLog({
		CTX: CTX,
		logsChannel: verificationSettings_Data.logsChannel,
		title: 'Opened Modal',
		data: `**User:** <@${Interaction.member?.user.id}>`
	});

	// Injecting the questions into the modal
	return verificationQuestions;
}

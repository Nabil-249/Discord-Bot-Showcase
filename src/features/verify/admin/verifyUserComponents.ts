import { createInteractionComponent, interactionRespond } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { errorMsg, getVerificationSettingsDB, parseMsg } from '../../_utils';
import { verificationAccept_Button } from '../user/verificationAcceptComponents';
import { verificationReject_Button } from '../user/verificationRejectComponents';

function acceptButtonLabel(lng: 'Ar' | 'En') {
	if (lng === 'Ar') {
		return 'قبول';
	}
	return 'Accept';
}

function rejectButtonLabel(lng: 'Ar' | 'En') {
	if (lng === 'Ar') {
		return 'رفض';
	}
	return 'Reject';
}

export const verifyUser_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * verifyUser_Button|${userID}|${userLng}
		 * userID - ID of the user that opened the ticket
		 * userLng - Language the user choose for verification
		 */
		custom_id: 'verifyUser_Button|',
		style: 3,
		label: 'Verify User'
	},
	run: async (Interaction, CTX) => {
		const userID = Interaction.data.custom_id.split('|')[1]!;
		const userLng = Interaction.data.custom_id.split('|')[2] as 'Ar' | 'En';

		// Getting the verificationSettings data
		const verificationSettings_Data = await getVerificationSettingsDB(CTX);

		if (verificationSettings_Data === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'VUC-1'),
				flags: ['Ephemeral']
			});
		}

		// Sending the options to the user
		verificationAccept_Button.data.label = acceptButtonLabel(userLng);
		verificationAccept_Button.data.custom_id += `${userID}|${userLng}|${Interaction.member?.user.id}`;

		verificationReject_Button.data.label = rejectButtonLabel(userLng);
		verificationReject_Button.data.custom_id += `${userID}|${userLng}|${Interaction.member?.user.id}`;

		const verifyConfirmMessage = parseMsg(verificationSettings_Data[`verifyConfirmMessage${userLng}`]);

		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			...verifyConfirmMessage,
			content: `<@${userID}>\n\n${verifyConfirmMessage.content ?? ''}`,
			components: [
				createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
					component_name: 'ACTION_ROW',
					data: {
						components: [verificationAccept_Button.data, verificationReject_Button.data]
					}
				}).data
			]
		});
	}
});

export const verifyUserComponents = [verifyUser_Button];

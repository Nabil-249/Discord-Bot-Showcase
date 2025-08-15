import { createInteractionComponent, interactionRespond } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { checkIfUserIsMod } from '../../_utils';
import { rejectUser_Button } from './rejectUserComponents';
import { sendQuestions_Button } from './sendQuestionsComponents';
import { userInfo_Button } from './userInfoComponents';
import { verifyUser_Button } from './verifyUserComponents';

export const ticketVerifier_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		style: 1,
		/**
		 * ticketVerifier_Button|${userID}|${userLng}
		 * userID - ID of the user that opened the ticket
		 * userLng - Language the user choose for verification
		 */
		custom_id: 'ticketVerifier_Button|',
		label: '⚙️'
	},
	run: async (Interaction, CTX) => {
		// Checking if the user is a mod
		const checkIfUserIsModRes = await checkIfUserIsMod(Interaction, CTX);
		if (checkIfUserIsModRes !== true) return checkIfUserIsModRes;

		// Sending the ticket control buttons
		const userID = Interaction.data.custom_id.split('|')[1]!;
		const userLng = Interaction.data.custom_id.split('|')[2]!;

		verifyUser_Button.data.custom_id += `${userID}|${userLng}`;
		sendQuestions_Button.data.custom_id += `${userLng}`;
		rejectUser_Button.data.custom_id += `${userID}|${userLng}`;
		userInfo_Button.data.custom_id += `${userID}`;

		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: '__**Ticket Controls**__',
			components: [
				createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
					component_name: 'ACTION_ROW',
					data: {
						components: [userInfo_Button.data, sendQuestions_Button.data, rejectUser_Button.data, verifyUser_Button.data]
					}
				}).data
			],
			flags: ['Ephemeral']
		});
	}
});

export const ticketVerifierComponents = [ticketVerifier_Button];

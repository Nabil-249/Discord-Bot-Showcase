import { createInteractionComponent, interactionRespond } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { checkIfUserIsLimitedFromSubmitting, getVerificationQuestions, submitVerificationAnswers } from './_utils';

function verificationFormTitle(lng: 'Ar' | 'En') {
	if (lng === 'Ar') {
		return 'استمارة التوثيق';
	}
	return 'Verification Form';
}

export const openVerificationForm_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * openVerificationForm_Button|${userLng}
		 * userLng - Language the user choose for verification
		 */
		custom_id: 'openVerificationForm_Button|',
		style: 1,
		label: ''
	},
	run: async (Interaction, CTX) => {
		const userLng = Interaction.data.custom_id.split('|')[1] as 'Ar' | 'En';

		// Checking if the user is limited from submitting answers
		const userLimited = await checkIfUserIsLimitedFromSubmitting(CTX, Interaction, userLng);
		if (userLimited.result === false) return userLimited.response;

		// Injecting the questions into the modal
		const verificationQuestions = await getVerificationQuestions({
			Interaction: Interaction,
			CTX: CTX,
			userLng: userLng
		});

		if (verificationQuestions instanceof Response) {
			return verificationQuestions;
		}

		openVerificationForm_Modal.data.components = verificationQuestions;
		openVerificationForm_Modal.data.custom_id += userLng;
		openVerificationForm_Modal.data.title = verificationFormTitle(userLng);

		return await interactionRespond({
			interaction_response_type: 'Modal',
			data: openVerificationForm_Modal.data
		});
	}
});

const openVerificationForm_Modal = createInteractionComponent<DiscordWorkerContextBindings, 'MODAL'>({
	component_name: 'MODAL',
	data: {
		/**
		 * openVerificationForm_Modal|${userLng}
		 * userLng - Language the user choose for verification
		 */
		custom_id: 'openVerificationForm_Modal|',
		title: '',
		components: []
	},
	run: async (Interaction, CTX) => {
		const userLng = Interaction.data.custom_id.split('|')[1] as 'Ar' | 'En';

		// Checking if the user is limited from submitting answers
		const userLimited = await checkIfUserIsLimitedFromSubmitting(CTX, Interaction, userLng);
		if (userLimited.result === false) return userLimited.response;

		return await submitVerificationAnswers({
			CTX: CTX,
			Interaction: Interaction,
			userLng: userLng
		});
	}
});

export const openVerificationComponents = [openVerificationForm_Button, openVerificationForm_Modal];

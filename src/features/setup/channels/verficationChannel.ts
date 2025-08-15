import { TextInputStyle } from 'discord-api-types/v10';
import { createInteractionComponent, interactionRespond } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { checkIfUserIsMod } from '../../_utils';
import { modifyChannel } from './_utils';

export const verificationChannel_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		custom_id: 'verificationChannel_Button',
		style: 1,
		label: 'Modify Verification Channel'
	},
	run: async (Interaction, CTX) => {
		// Checking if the user is a mod
		const checkIfUserIsModRes = await checkIfUserIsMod(Interaction, CTX);
		if (checkIfUserIsModRes !== true) return checkIfUserIsModRes;

		return interactionRespond({
			interaction_response_type: 'Modal',
			data: verificationChannel_Modal.data
		});
	}
});

const verificationChannel_TextInput = createInteractionComponent<DiscordWorkerContextBindings, 'TEXT_INPUT'>({
	component_name: 'TEXT_INPUT',
	data: {
		custom_id: 'verificationChannel_ID',
		label: 'Verification Channel ID',
		placeholder: '1234567890',
		style: TextInputStyle.Short,
		required: true
	}
});

const verificationChannel_Modal = createInteractionComponent<DiscordWorkerContextBindings, 'MODAL'>({
	component_name: 'MODAL',
	data: {
		title: 'Modify Verification Channel',
		custom_id: 'verificationChannel_Modal',
		components: [
			createInteractionComponent<DiscordWorkerContextBindings, 'MODAL_ACTION_ROW'>({
				component_name: 'MODAL_ACTION_ROW',
				data: {
					components: [verificationChannel_TextInput.data]
				}
			}).data
		]
	},
	run: async (Interaction, CTX) => {
		return modifyChannel({
			CTX: CTX,
			Interaction: Interaction,
			channel: 'verificationChannel'
		});
	}
});

export const setupFeature_channels_verification = [verificationChannel_Button, verificationChannel_Modal];

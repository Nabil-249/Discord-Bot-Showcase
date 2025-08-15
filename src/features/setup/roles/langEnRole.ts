import { TextInputStyle } from 'discord-api-types/v10';
import { createInteractionComponent, interactionRespond } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { checkIfUserIsMod } from '../../_utils';
import { modifyRole } from './_utils';

export const langEnRole_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		custom_id: 'langEnRole_Button',
		style: 1,
		label: 'Modify English Language Role'
	},
	run: async (Interaction, CTX) => {
		// Checking if the user is a mod
		const checkIfUserIsModRes = await checkIfUserIsMod(Interaction, CTX);
		if (checkIfUserIsModRes !== true) return checkIfUserIsModRes;

		return interactionRespond({
			interaction_response_type: 'Modal',
			data: langEnRole_Modal.data
		});
	}
});

const langEnRole_TextInput = createInteractionComponent<DiscordWorkerContextBindings, 'TEXT_INPUT'>({
	component_name: 'TEXT_INPUT',
	data: {
		custom_id: 'langEnRole_ID',
		label: 'English Language Role ID',
		placeholder: '1234567890',
		style: TextInputStyle.Short,
		required: true
	}
});

const langEnRole_Modal = createInteractionComponent<DiscordWorkerContextBindings, 'MODAL'>({
	component_name: 'MODAL',
	data: {
		title: 'Modify English Language Role',
		custom_id: 'langEnRole_Modal',
		components: [
			createInteractionComponent<DiscordWorkerContextBindings, 'MODAL_ACTION_ROW'>({
				component_name: 'MODAL_ACTION_ROW',
				data: {
					components: [langEnRole_TextInput.data]
				}
			}).data
		]
	},
	run: async (Interaction, CTX) => {
		return modifyRole({
			CTX: CTX,
			Interaction: Interaction,
			role: 'langEnRole'
		});
	}
});

export const setupFeature_roles_langEn = [langEnRole_Button, langEnRole_Modal];

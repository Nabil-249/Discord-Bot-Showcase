import { TextInputStyle } from 'discord-api-types/v10';
import { createInteractionComponent, interactionRespond } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { checkIfUserIsMod } from '../../_utils';
import { modifyRole } from './_utils';

export const ticketVerifierRole_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		custom_id: 'ticketVerifierRole_Button',
		style: 1,
		label: 'Modify Ticket Verifier Role'
	},
	run: async (Interaction, CTX) => {
		// Checking if the user is a mod
		const checkIfUserIsModRes = await checkIfUserIsMod(Interaction, CTX);
		if (checkIfUserIsModRes !== true) return checkIfUserIsModRes;

		return interactionRespond({
			interaction_response_type: 'Modal',
			data: ticketVerifierRole_Modal.data
		});
	}
});

const ticketVerifierRole_TextInput = createInteractionComponent<DiscordWorkerContextBindings, 'TEXT_INPUT'>({
	component_name: 'TEXT_INPUT',
	data: {
		custom_id: 'ticketVerifierRole_ID',
		label: 'Ticket Verifier Role ID',
		placeholder: '1234567890',
		style: TextInputStyle.Short,
		required: true
	}
});

const ticketVerifierRole_Modal = createInteractionComponent<DiscordWorkerContextBindings, 'MODAL'>({
	component_name: 'MODAL',
	data: {
		title: 'Modify Ticket Verifier Role',
		custom_id: 'ticketVerifierRole_Modal',
		components: [
			createInteractionComponent<DiscordWorkerContextBindings, 'MODAL_ACTION_ROW'>({
				component_name: 'MODAL_ACTION_ROW',
				data: {
					components: [ticketVerifierRole_TextInput.data]
				}
			}).data
		]
	},
	run: async (Interaction, CTX) => {
		return modifyRole({
			CTX: CTX,
			Interaction: Interaction,
			role: 'ticketVerifierRole'
		});
	}
});

export const setupFeature_roles_ticketVerifier = [ticketVerifierRole_Button, ticketVerifierRole_Modal];

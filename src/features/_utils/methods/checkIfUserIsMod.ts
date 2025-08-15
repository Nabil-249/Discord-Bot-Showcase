import { APIInteraction, PermissionFlagsBits } from 'discord-api-types/v10';
import { checkUserHasRole, interactionRespond } from 'discord-http-client';
import { getVerificationSettingsDB } from '..';
import { DiscordWorkerContext } from '../../..';
import { errorMsg } from './errorMsg';

export async function checkIfUserIsMod(Interaction: APIInteraction, CTX: DiscordWorkerContext) {
	// Getting the verificationSettings data
	const verificationSettings_Data = await getVerificationSettingsDB(CTX);

	if (verificationSettings_Data === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg('En', 'CIUIM-1'),
			flags: ['Ephemeral']
		});
	}

	// Checking if the user has admin permissions
	if (BigInt(Interaction.member!.permissions) & PermissionFlagsBits.Administrator) {
		return true;
	}

	// Checking if the user has the ticketVerifierRole
	const checkRolesRes = checkUserHasRole(Interaction.member!.roles, verificationSettings_Data.ticketVerifierRole);

	if (checkRolesRes.result === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: `❌ **| <@${Interaction.member?.user.id}> You've no permission.**`
		});
	}

	return true;
}

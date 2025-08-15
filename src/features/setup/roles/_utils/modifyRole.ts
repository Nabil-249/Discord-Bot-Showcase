import { APIModalSubmission, APIModalSubmitInteraction } from 'discord-api-types/v10';
import { interactionRespond, roleGet } from 'discord-http-client';
import { DiscordWorkerContext } from '../../../..';
import { errorMsg, getVerificationSettingsDB, sendLog, verificationSettingsDB } from '../../../_utils';

interface param {
	CTX: DiscordWorkerContext;
	Interaction: APIModalSubmitInteraction & { data: APIModalSubmission };
	role: 'verifiedRole' | 'ticketVerifierRole' | 'langEnRole' | 'langArRole';
}

export async function modifyRole({ CTX, Interaction, role }: param) {
	const roleID = Interaction.data.components[0]!.components[0]!.value!;

	// Getting the verificationSettings data
	const verificationSettings_DB = verificationSettingsDB(CTX);
	const verificationSettings_Data = await getVerificationSettingsDB(CTX);

	if (verificationSettings_Data === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg('En', 'MR-1'),
			flags: ['Ephemeral']
		});
	}

	// Checking if the role is valid
	const roleGetRES = await roleGet({
		token: CTX.env.DISCORD_BOT_TOKEN,
		guild_id: CTX.env.GUILD_ID,
		type: 'SINGLE',
		role_id: roleID
	});

	if (roleGetRES.result === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: `❌ **| Please enter a valid role ID.**`,
			flags: ['Ephemeral']
		});
	}

	// Updating the verificationSettings data
	const previousRole = verificationSettings_Data[role];

	verificationSettings_Data[role] = roleID;
	const writeRes = await verificationSettings_DB.write(verificationSettings_Data);

	if (!writeRes) {
		await sendLog({
			CTX: CTX,
			title: 'Error',
			data: writeRes,
			errorID: 'MR-2',
			logsChannel: verificationSettings_Data.logsChannel
		});

		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg('En', 'MR-2'),
			flags: ['Ephemeral']
		});
	}

	// Sending the log
	await sendLog({
		CTX: CTX,
		logsChannel: verificationSettings_Data.logsChannel,
		blameID: Interaction.member?.user.id,
		title: 'Modified Role',
		data: `**Role:** \`${role}\`\n**Previous:** <@&${previousRole}>\n**New:** <@&${roleID}>`
	});

	return await interactionRespond({
		interaction_response_type: 'ChannelMessageWithSource',
		content: `✅ **| Updated the role to** <@&${roleID}>`,
		flags: ['Ephemeral']
	});
}

import { APIModalSubmission, APIModalSubmitInteraction, ChannelType } from 'discord-api-types/v10';
import { channelGet, createInteractionComponent, interactionRespond, messageSend } from 'discord-http-client';
import { DiscordWorkerContext, DiscordWorkerContextBindings } from '../../../..';
import { errorMsg, getVerificationSettingsDB, parseMsg, sendLog, verificationSettingsDB } from '../../../_utils';
import { openVerificationForm_Button } from '../../../verify/user/openVerificationComponents';

interface param {
	CTX: DiscordWorkerContext;
	Interaction: APIModalSubmitInteraction & { data: APIModalSubmission };
	channel:
		| 'logsChannel'
		| 'ticketsChannel'
		| 'verificationChannel'
		| 'welcomeChannel'
		| 'databaseChannel'
		| 'monthlyReportChannel';
}

function userVerifyButtonLabel(lng: 'Ar' | 'En') {
	if (lng === 'Ar') {
		return 'تقديم طلب توثيق';
	}
	return 'Apply For Verification';
}

export async function modifyChannel({ CTX, Interaction, channel }: param) {
	const channelID = Interaction.data.components[0]!.components[0]!.value!;

	// Getting the verificationSettings data
	const verificationSettings_DB = verificationSettingsDB(CTX);
	const verificationSettings_Data = await getVerificationSettingsDB(CTX);

	if (verificationSettings_Data === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg('En', 'MC-1'),
			flags: ['Ephemeral']
		});
	}

	// Checking if the channel is valid
	const channelGetRes = await channelGet({
		token: CTX.env.DISCORD_BOT_TOKEN,
		channel_id: channelID
	});

	if (channelGetRes.result === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: `❌ **| Please enter a valid channel ID.**`,
			flags: ['Ephemeral']
		});
	}

	if (
		channelGetRes.response.type !== ChannelType.GuildText &&
		channelGetRes.response.type !== ChannelType.GuildForum &&
		channelGetRes.response.type !== ChannelType.PrivateThread &&
		channelGetRes.response.type !== ChannelType.PublicThread
	) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: `❌ **| Please choose a text channel, a thread, or a forum.**`,
			flags: ['Ephemeral']
		});
	}

	// Updating the verificationSettings data
	const previousChannel = verificationSettings_Data[channel];

	verificationSettings_Data[channel] = channelID;
	const writeRes = await verificationSettings_DB.write(verificationSettings_Data);

	if (!writeRes) {
		await sendLog({
			CTX: CTX,
			title: 'Error',
			data: writeRes,
			errorID: 'MC-2',
			logsChannel: verificationSettings_Data.logsChannel
		});

		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg('En', 'MC-2'),
			flags: ['Ephemeral']
		});
	}

	// Sending the log
	await sendLog({
		CTX: CTX,
		logsChannel: verificationSettings_Data.logsChannel,
		blameID: Interaction.member?.user.id,
		title: 'Modified Channel',
		data: `**Channel:** \`${channel}\`\n**Previous:** <#${previousChannel}>\n**New:** <#${channelID}>`
	});

	// Sending the the new verificationMessage to the verification channel
	if (channel === 'verificationChannel') {
		const verificationMessage = parseMsg(verificationSettings_Data.verificationMessage);

		const openVerificationFormEn_Button = JSON.parse(
			JSON.stringify(openVerificationForm_Button.data)
		) as typeof openVerificationForm_Button.data;
		openVerificationFormEn_Button.label = userVerifyButtonLabel('En');
		openVerificationFormEn_Button.custom_id += 'En';

		const openVerificationFormAr_Button = JSON.parse(
			JSON.stringify(openVerificationForm_Button.data)
		) as typeof openVerificationForm_Button.data;
		openVerificationFormAr_Button.label = userVerifyButtonLabel('Ar');
		openVerificationFormAr_Button.custom_id += 'Ar';

		const messageEnSendRes = await messageSend({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: verificationSettings_Data.verificationChannel,
			...verificationMessage,
			components: [
				createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
					component_name: 'ACTION_ROW',
					data: {
						components: [openVerificationFormEn_Button, openVerificationFormAr_Button]
					}
				}).data
			]
		});

		if (messageEnSendRes.result === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: `✅ **| Updated the message but could not send the verification message to the verification channel.**`,
				flags: ['Ephemeral']
			});
		}
	}

	return await interactionRespond({
		interaction_response_type: 'ChannelMessageWithSource',
		content: `✅ **| Updated the channel to** <#${channelID}>`,
		flags: ['Ephemeral']
	});
}

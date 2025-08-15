import { DiscordSnowflake } from '@sapphire/snowflake';
import { createInteractionComponent, guildGetMember, interactionRespond } from 'discord-http-client';
import { DiscordWorkerContextBindings } from '../../..';
import { errorMsg, getUserDB } from '../../_utils';

export const userInfo_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		/**
		 * userInfo_Button|${userID}
		 * userID - the ID of the user that opened the ticket
		 */
		custom_id: 'userInfo_Button|',
		style: 2,
		label: 'User Info'
	},
	run: async (Interaction, CTX) => {
		const userID = Interaction.data.custom_id.split('|')[1]!;

		const getMemberRes = await guildGetMember({
			token: CTX.env.DISCORD_BOT_TOKEN,
			guild_id: CTX.env.GUILD_ID,
			member_id: userID
		});

		if (getMemberRes.result === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'UIC-1'),
				flags: ['Ephemeral']
			});
		}

		const userData = await getUserDB(CTX, userID);

		if (userData === false) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: errorMsg('En', 'UIC-2'),
				flags: ['Ephemeral']
			});
		}

		const member = getMemberRes.response;

		const joinServerTimestamp = Math.round(new Date(member.joined_at).getTime() / 1000);
		const joinDiscordTimestamp = Math.round(DiscordSnowflake.timestampFrom(member.user.id) / 1000);

		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			embeds: [
				{
					title: '__**User Info**__',
					description: `
          **User ID:** \`${member.user.id}\`
          **Username:** \`${member.user.username}\`
          **Global Name:** \`${member.user.global_name ? member.user.global_name : 'Unknown'}\`

          **Server Join Date:** <t:${joinServerTimestamp}:f> **[<t:${joinServerTimestamp}:R>]**
          **Discord Join Date:** <t:${joinDiscordTimestamp}:f> **[<t:${joinDiscordTimestamp}:R>]**

          **Email**: ${member.user.email ? `\`${member.user.email}\`` : '`Unknown`'}
          **Email Verified**: ${member.user.verified === true ? '`True`' : member.user.verified === false ? '`False`' : '`Unknown`'}
          **2FA Enabled:** ${member.user.mfa_enabled === true ? '`True`' : member.user.mfa_enabled === false ? '`False`' : '`Unknown`'}

          **Times Opened Modal:** ${userData.timesOpenedModalTimestamps.length}
          **Tickets Opened:** ${userData.tickets.length}
          `
				}
			],
			flags: ['Ephemeral']
		});
	}
});

export const userInfoComponents = [userInfo_Button];

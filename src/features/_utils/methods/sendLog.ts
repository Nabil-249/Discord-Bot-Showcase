import { messageSend } from 'discord-http-client';
import { getStatsDB_TotalLogs, getVerificationSettingsDB, statsDB_TotalLogs } from '..';
import { DiscordWorkerContext } from '../../..';

type param =
	| {
			CTX: DiscordWorkerContext;
			logsChannel?: string;
			blameID?: string;
			title:
				| 'Modified Channel'
				| 'Modified Role'
				| 'Modified Message'
				| 'Modified Verficiation Question'
				| 'Fixed Issues'
				| 'Opened Modal'
				| 'Answers Submit'
				| 'Rejected User'
				| 'Accepted Verification'
				| 'Rejected Verification'
				| 'Closed Opened Tickets';
			data: string;
			color?: number;
	  }
	| {
			CTX: DiscordWorkerContext;
			logsChannel?: string;
			blameID?: string;
			title: 'Error';
			data: unknown;
			errorID: string;
			color?: number;
	  };

export async function sendLog(PARAM: param) {
	const { CTX, color = 10001117, blameID, title, data } = PARAM;
	let { logsChannel } = PARAM;

	// Setting the logsChannel incase it's undefined
	if (logsChannel === undefined) {
		const verificationSettings_Data = await getVerificationSettingsDB(CTX);

		if (verificationSettings_Data === false) {
			return false;
		}

		logsChannel = verificationSettings_Data.logsChannel;
	}

	// Getting the log number and updating the database
	let logNumber = NaN;
	let failedToUpdate = '';

	const statsDB_TotalLogs_Data = await getStatsDB_TotalLogs(CTX);
	if (statsDB_TotalLogs_Data) {
		logNumber = Number(statsDB_TotalLogs_Data) + 1;
	}

	if (Number.isNaN(logNumber) === false) {
		const statsDB_TotalLogs_WriteRes = await statsDB_TotalLogs(CTX).write(`${logNumber}`);
		if (statsDB_TotalLogs_WriteRes === false) {
			failedToUpdate = '[FTU]';
		}
	}

	// Sending the log message to the log channel
	const blame = blameID ? `**Blame:** <@${blameID}>\n` : '';
	const timestamp = Math.round(new Date().getTime() / 1000);

	if (title === 'Error') {
		return await messageSend({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: logsChannel,
			embeds: [
				{
					color: 9054505,
					title: `__**${title}**__`,
					description: `**ERROR ID:** \`${PARAM.errorID}\`\n---\n\n\`\`\`\n${JSON.stringify(data)}\n\`\`\`\n\n---\n<t:${timestamp}:f> **[<t:${timestamp}:R>]**`,
					footer: {
						text: `Log #${logNumber} ${failedToUpdate}`
					}
				}
			]
		});
	} else {
		return await messageSend({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: logsChannel,
			embeds: [
				{
					color: color,
					title: `__**${title}**__`,
					description: `${blame}---\n\n${data}\n\n---\n<t:${timestamp}:f> **[<t:${timestamp}:R>]**`,
					footer: {
						text: `Log #${logNumber} ${failedToUpdate}`
					}
				}
			]
		});
	}
}

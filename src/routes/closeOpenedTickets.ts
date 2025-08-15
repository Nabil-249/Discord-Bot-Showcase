import { ButtonStyle } from 'discord-api-types/v10';
import { createInteractionComponent, interactionRespond, messageDelete, messageSend, threadLock } from 'discord-http-client';
import { DiscordWorkerContext, DiscordWorkerContextBindings } from '..';
import { sendFixUpdatingStatsDBMsg } from '../_utils';
import {
	getStatsDB_TicketsClosedDueToOverDue,
	getUserDB,
	getVerificationSettingsDB,
	openedTicketDB,
	sendLog,
	statsDB_TicketsClosedDueToOverDue,
	userDB
} from '../features/_utils';

const closingMessage = {
	En: `Closing this ticket due to no resolution being reached within 7 days.`,
	Ar: `يتم إغلاق هذه التذكرة لعدم التوصل إلى نتيجة خلال 7 أيام.`
};

export async function closeOpenedTickets(CTX: DiscordWorkerContext) {
	// Getting all of the opened tickets keys
	const openedTicket_DB = openedTicketDB(CTX);
  const openedTickets_Keys: KVNamespaceListKey<unknown, string>[] = [];

  let list_complete: boolean = false;
  let cursor: string | null = null;

  for (;list_complete === false;) {
    const listRes = await openedTicket_DB.list({ cursor: cursor })
      .then(res => {
        if (res === false) {
          return false
        }

        openedTickets_Keys.push(...res.keys)
        list_complete = res.list_complete

        if (res.list_complete === false) {
          cursor = res.cursor
        }
      });

    if (listRes === false) {
      return CTX.text('CLOT');
    }
  }

	// Passing the tickets through the runner
	let successfullyClosedTickets = ``;
	let failedClosingTickets = ``;

	for (const openedTickets_Key of openedTickets_Keys) {
		const runnerRes = await closeOpenedTicketsRunner(CTX, openedTickets_Key.name.split('_')[1]!, 'CLOT-1');

		if (runnerRes.result === true) {
			successfullyClosedTickets += runnerRes.data;
		} else if (runnerRes.result === false) {
			failedClosingTickets += runnerRes.data;
		}
	}

	return await sendResult(CTX, 'CRON', failedClosingTickets, successfullyClosedTickets);
}

export const fixClosingOpenedTicketsIssues_Button = createInteractionComponent<DiscordWorkerContextBindings, 'NORMAL_BUTTON'>({
	component_name: 'NORMAL_BUTTON',
	data: {
		custom_id: `FCOTIB`,
		style: ButtonStyle.Success,
		label: '🛠️ Fix'
	},
	run: async (Interaction, CTX) => {
		// Deleting the message
		await messageDelete({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: Interaction.channel.id,
			message_id: Interaction.message.id
		});

		const regex = /\[<#[0-9]+>\|[0-9]+\|[A-Za-z]+([+-]?(?=\.\d|\d)(?:\d+)?(?:\.?\d*))(?:[Ee]([+-]?\d+))?\]/g;

		const issuesTicketsOpened = Interaction.message.content.match(regex);

		if (issuesTicketsOpened === null) {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: `❌ | **Unexpected error has occured.**`,
				flags: ['Ephemeral']
			});
		}

		let fixedClosingOpenedTicketsIssues = ``;
		let failedFixingClosingOpenedTicketIssues = ``;

		for (const issuesTicketOpened of issuesTicketsOpened) {
			const ticketThreadID = issuesTicketOpened.split('|')[1]!;
			const error = issuesTicketOpened.split('|')[2] as keyof typeof ErrorCodeToStep;

			const runnerRes = await closeOpenedTicketsRunner(CTX, ticketThreadID, error);

			if (runnerRes.result === true) {
				fixedClosingOpenedTicketsIssues += runnerRes.data;
			} else if (runnerRes.result === false) {
				failedFixingClosingOpenedTicketIssues += runnerRes.data;
			}
		}
		return await sendResult(CTX, 'FIX', failedFixingClosingOpenedTicketIssues, fixedClosingOpenedTicketsIssues);
	}
});

const ErrorCodeToStep = {
	'CLOT-1': ['sendMessage', 'lockThread', 'deleteDB', 'updateUserDB'],
	'CLOT-2': ['sendMessage', 'lockThread', 'deleteDB', 'updateUserDB'],
	'CLOT-3': ['lockThread', 'deleteDB', 'updateUserDB'],
	'CLOT-4': ['deleteDB', 'updateUserDB'],
	'CLOT-5': ['updateUserDB'],
	'CLOT-DB': ['deleteDBOnly']
} as const;

const Steps = {
	sendMessage: async (CTX: DiscordWorkerContext, ticketData: ReturnType<typeof openedTicketDB>['defaultData']) => {
		// Sending a message in the thread
		const userMention = `<@${ticketData.userID}>`;

		const closingTicketMesssageSendRes = await messageSend({
			token: CTX.env.DISCORD_BOT_TOKEN,
			channel_id: ticketData.threadID,
			content: `${userMention}\n\n**${closingMessage[ticketData.lang]}**`
		});

		if (closingTicketMesssageSendRes.result === false) {
			return `\n\`[<#${ticketData.threadID}>|${ticketData.threadID}|CLOT-2]\``;
		}

		return true;
	},
	lockThread: async (CTX: DiscordWorkerContext, ticketData: ReturnType<typeof openedTicketDB>['defaultData']) => {
		// Locking the thread
		const threadLockRes = await threadLock({
			token: CTX.env.DISCORD_BOT_TOKEN,
			thread_id: ticketData.threadID
		});

		if (threadLockRes.result === false) {
			return `\n\`[<#${ticketData.threadID}>|${ticketData.threadID}|CLOT-3]\``;
		}

		return true;
	},
	deleteDB: async (CTX: DiscordWorkerContext, ticketData: ReturnType<typeof openedTicketDB>['defaultData']) => {
		// Deleting the ticket from the openedTicketsDB
		const deleteOpenedTicketResult = await openedTicketDB(CTX).delete(ticketData.threadID);

		if (deleteOpenedTicketResult === false) {
			return `\n\`[<#${ticketData.threadID}>|${ticketData.threadID}|CLOT-4]\``;
		}

		return true;
	},
	updateUserDB: async (CTX: DiscordWorkerContext, ticketData: ReturnType<typeof openedTicketDB>['defaultData']) => {
		// Removing the ticket from the user's DB
		const userData = await getUserDB(CTX, ticketData.userID);

		if (userData === false) {
			return `\n\`[<#${ticketData.threadID}>|${ticketData.threadID}|CLOT-5]\``;
		}

		userData.tickets[0]!.status = 'closed';
		userData.tickets[0]!.reason = '7 days passed without the ticket coming to a resolution.';

		const user_DB = userDB(CTX, ticketData.userID);
		const userDBwriteRes = await user_DB.write(userData);

		if (userDBwriteRes === false) {
			return `\n\`[<#${ticketData.threadID}>|${ticketData.threadID}|CLOT-5]\``;
		}

		return true;
	},
  deleteDBOnly: async (CTX: DiscordWorkerContext, ticketData: ReturnType<typeof openedTicketDB>['defaultData']) => {
		// Deleting the ticket from the openedTicketsDB
		const deleteOpenedTicketResult = await openedTicketDB(CTX).delete(ticketData.threadID);

		if (deleteOpenedTicketResult === false) {
			return `\n\`[<#${ticketData.threadID}>|${ticketData.threadID}|CLOT-DB]\``;
		}

		return true;
	}
};

async function closeOpenedTicketsRunner(
	CTX: DiscordWorkerContext,
	openedTicketKey: string,
	stepsToRun: keyof typeof ErrorCodeToStep
) {
	// Getting the opened ticket data
	const openedTicket_Data = await openedTicketDB(CTX).read(openedTicketKey);
	if (openedTicket_Data === false || openedTicket_Data === null) {
		const threadID = openedTicketKey.split('_')[1];
		return {
			result: false,
			data: `\n\`[<#${threadID}>|${threadID}|CLOT-1]\``
		};
	}

	// Checking if the currentTimestamp is greater than the closeTimestamp
	const currentTimestamp = new Date().getTime();
	if (currentTimestamp < Number(openedTicket_Data.closeTimestamp)) {
		return {
			result: null,
			data: null
		};
	}

	// Performing the steps
	for (const stepName of ErrorCodeToStep[stepsToRun]) {
		const stepResult = await Steps[stepName](CTX, openedTicket_Data);

		if (typeof stepResult === 'string') {
			return {
				result: false,
				data: stepResult
			};
		}
	}

	return {
		result: true,
		data: `\n <#${openedTicket_Data.threadID}>`
	};
}

async function sendResult(
	CTX: DiscordWorkerContext,
	type: 'CRON' | 'FIX',
	failedClosingTickets: string,
	successfullyClosedTickets: string
) {
	// Sending an error for the tickets that had errors with them
	const verificationSettings_Data = await getVerificationSettingsDB(CTX);

	if (verificationSettings_Data === false) {
		if (type === 'CRON') {
			return CTX.text('CLOT');
		} else {
			return await interactionRespond({
				interaction_response_type: 'ChannelMessageWithSource',
				content: `❌ | **Unexpected error has occured.**`,
				flags: ['Ephemeral']
			});
		}
	}

	const logsChannel = verificationSettings_Data.logsChannel;
	const ticketVerifierRole = verificationSettings_Data.ticketVerifierRole;

	if (failedClosingTickets.length > 0) {
		await messageSend({
			token: CTX.env.DISCORD_BOT_TOKEN,
			content: `<@&${ticketVerifierRole}>\n⚠️ __**Intervention Needed**__ ⚠️\n\nAn error happened with closing the following tickets:\n\n${failedClosingTickets}`,
			channel_id: logsChannel,
			components: [
				createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
					component_name: 'ACTION_ROW',
					data: {
						components: [fixClosingOpenedTicketsIssues_Button.data]
					}
				}).data
			]
		});
	}

	// Send a log of the tickets that has been closed due to not coming to a resolution
	if (successfullyClosedTickets.length > 0) {
		await sendLog({
			CTX: CTX,
			logsChannel: logsChannel,
			title: 'Closed Opened Tickets',
			data: `**The following tickets have been closed due to no resolution being reached within 7 days:**\n${successfullyClosedTickets}`
		});
	}

	// Updating statsDB_TicketsCLosedDueToOverDue
	let ticketsCLosedDueToOverDue = NaN;

	const statsDB_TicketsClosedDueToOverDue_Data = await getStatsDB_TicketsClosedDueToOverDue(CTX);
	if (statsDB_TicketsClosedDueToOverDue_Data) {
		ticketsCLosedDueToOverDue = Number(statsDB_TicketsClosedDueToOverDue_Data) + successfullyClosedTickets.length;
	}

	if (Number.isNaN(ticketsCLosedDueToOverDue) === false) {
		const statsDB_TicketsClosedDueToOverDue_WriteRes = await statsDB_TicketsClosedDueToOverDue(CTX).write(
			`${ticketsCLosedDueToOverDue}`
		);
		if (statsDB_TicketsClosedDueToOverDue_WriteRes === false) {
			await sendFixUpdatingStatsDBMsg({
				statsDBIssuesToFix: [`SDB3_${successfullyClosedTickets.length}`],
				CTX: CTX,
				logsChannel: verificationSettings_Data.logsChannel,
				ticketVerifierRole: verificationSettings_Data.ticketVerifierRole
			});
		}
	}

	if (type === 'CRON') {
		return CTX.text('Success');
	} else {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: `✅ | **Issues with closing the following opened tickets has been fixed:**\n${successfullyClosedTickets}`,
			flags: ['Ephemeral']
		});
	}
}

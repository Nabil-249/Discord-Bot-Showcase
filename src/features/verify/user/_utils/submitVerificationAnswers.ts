import { APIEmbed, APIModalSubmission, APIModalSubmitInteraction } from 'discord-api-types/v10';
import { createInteractionComponent, interactionRespond, messageSend, threadCreate } from 'discord-http-client';
import { DiscordWorkerContext, DiscordWorkerContextBindings } from '../../../..';
import { sendFixUpdatingStatsDBMsg } from '../../../../_utils';
import {
	errorMsg,
	getStatsDB_NextTicketTimestamp,
	getStatsDB_TotalTickets,
	getUserDB,
	getVerificationSettingsDB,
	openedTicketDB,
	parseMsg,
	sendLog,
	statsDB_NextTicketTimestamp,
	statsDB_TotalTickets,
	userDB
} from '../../../_utils';
import { sendFixIssueMsg } from '../../_utils';
import { ticketVerifier_Button } from '../../admin/ticketVerifierComponents';
import { resubmitVerificationAnswer_Button } from '../resubmitVerificationAnswerComponents';

function questionString(lng: 'Ar' | 'En') {
	if (lng === 'Ar') {
		return 'السؤال';
	}
	return 'Question';
}

function responseString(lng: 'Ar' | 'En') {
	if (lng === 'Ar') {
		return 'الرد';
	}
	return 'Response';
}

function result1(lng: 'Ar' | 'En', ticket_id: string) {
	if (lng === 'Ar') {
		return `✅ **| شكرًا لملء الإستمارة. للأسف، لم يتم إرسال إجاباتك بنجاح.\nانقر على الزر أسفل هذه الرسالة لحل المشكلة، ثم تابع عملية التوثيق بالنقر على هذا الرابط 👈 <#${ticket_id}>.**`;
	}
	return `✅ **| Thank you for filling the form. Unfortunately your answers were not successfully sent.\nClick on the button below this message to fix the issue and then proceed with the verification by clicking on this link 👉 <#${ticket_id}>.**`;
}

function result2(lng: 'Ar' | 'En', ticket_id: string) {
	if (lng === 'Ar') {
		return `✅ **| شكرًا لك على ملء الإستمارة، للمتابعة مع عملية التوثيق، انقر على هذا الرابط 👈 <#${ticket_id}>.**`;
	}
	return `✅ **| Thank you for filling the form, to continue with the verification click on this link 👉 <#${ticket_id}>.**`;
}

interface param {
	Interaction: APIModalSubmitInteraction & { data: APIModalSubmission };
	CTX: DiscordWorkerContext;
	userLng: 'Ar' | 'En';
}

export async function submitVerificationAnswers({ CTX, Interaction, userLng }: param) {
	// Getting the verificationSettings data
	const verificationSettings_Data = await getVerificationSettingsDB(CTX);

	if (verificationSettings_Data === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg('En', 'SFA-1'),
			flags: ['Ephemeral']
		});
	}

	// Getting the statsDB
	const statsDB_NextTicketTimestamp_Data = await getStatsDB_NextTicketTimestamp(CTX);
	if (statsDB_NextTicketTimestamp_Data === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg('En', 'SFA-2'),
			flags: ['Ephemeral']
		});
	}

	const statsDB_TotalTickets_Data = await getStatsDB_TotalTickets(CTX);
	if (statsDB_TotalTickets_Data === false) {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg('En', 'SFA-3'),
			flags: ['Ephemeral']
		});
	}

	// Opening Ticket
	const ticketNumber = Number(statsDB_TotalTickets_Data) + 1;
	const ticketName = `Ticket #${ticketNumber}`;
	const ticketsChannel = verificationSettings_Data.ticketsChannel;

	const threadCreateRes = await threadCreate({
		token: CTX.env.DISCORD_BOT_TOKEN,
		channel_id: ticketsChannel,
		name: ticketName,
		type: 'PrivateThread',
		auto_archive_duration: 'OneWeek',
		invitable: false
	});

	if (threadCreateRes.result === false) {
		await sendLog({
			CTX: CTX,
			title: 'Error',
			data: threadCreateRes,
			errorID: 'SFA-4',
			logsChannel: verificationSettings_Data.logsChannel
		});

		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg(userLng, 'SFA-4'),
			flags: ['Ephemeral']
		});
	}

	// Sending the ticketsMessage
	const ticketThread = threadCreateRes.response;
	const ticketsMessage = parseMsg(verificationSettings_Data[`ticketsMessage${userLng}`]);

	const userID = Interaction.member!.user.id;
	const userMention = `<@${userID}>`;
	const ticketVerifierRole = `<@&${verificationSettings_Data.ticketVerifierRole}>`;

	ticketVerifier_Button.data.custom_id += `${userID}|${userLng}`;

	const ticketMessageSendRes = await messageSend({
		token: CTX.env.DISCORD_BOT_TOKEN,
		channel_id: ticketThread.id,
		...ticketsMessage,
		content: `${ticketVerifierRole} ${userMention}\n\n${ticketsMessage.content ?? ''}`,
		components: [
			createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
				component_name: 'ACTION_ROW',
				data: {
					components: [ticketVerifier_Button.data]
				}
			}).data
		]
	});

	if (ticketMessageSendRes.result === false) {
		await sendLog({
			CTX: CTX,
			title: 'Error',
			data: ticketMessageSendRes.response,
			logsChannel: verificationSettings_Data.logsChannel,
			errorID: 'SFA-5'
		});

		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: errorMsg(userLng, 'SFA-5'),
			flags: ['Ephemeral']
		});
	}

	// Updating the user's database
	const issuesToFix: string[] = [];
	const statsDBissuesToFix: string[] = [];

	const userData = await getUserDB(CTX, userID);

	if (userData === false) {
		issuesToFix.push('4');
	} else {
		const daysToAdd = 7;
		const currentTime = Math.round(new Date().getTime() / 1000);

		userData.nextTicketTimestamp = `${currentTime + daysToAdd * 60 * 60 * 24}`;
		userData.tickets.unshift({
			threadID: ticketThread.id,
			status: 'open',
			reason: '',
			timestamp: `${currentTime}`
		});

		const userDBwriteRes = await userDB(CTX, userID).write(userData);
		if (userDBwriteRes === false) {
			issuesToFix.push('4');
		}
	}

	// Updating the stats database
	const minutesToAdd = 2.5;
	const currentTime = Math.round(new Date().getTime() / 1000);

	const statsDB_NextTicketTimestamp_WriteRes = await statsDB_NextTicketTimestamp(CTX).write(`${currentTime + minutesToAdd * 60}`);

	if (statsDB_NextTicketTimestamp_WriteRes === false) {
		statsDBissuesToFix.push('SDB1');
	}

	const statsDB_TotalTickets_WriteRes = await statsDB_TotalTickets(CTX).write(`${ticketNumber}`);
	if (statsDB_TotalTickets_WriteRes === false) {
		statsDBissuesToFix.push('SDB2');
	}

	// Updating the open tickets database
	const today = new Date();
	const closingTimestamp = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

	const openedTicket_DB = openedTicketDB(CTX);
	const openedTicketDBwriteRes = await openedTicket_DB.write(
		{
			closeTimestamp: `${closingTimestamp.getTime()}`,
			lang: userLng,
			threadID: ticketThread.id,
			userID: userID
		},
		ticketThread.id
	);

	if (openedTicketDBwriteRes === false) {
		issuesToFix.push('10');
	}

	// Sending a message for the ticket verifier to fix the issues
	await sendFixIssueMsg({
		issuesToFix: issuesToFix,
		userID: userID,
		userLng: userLng,
		threadID: Interaction.channel!.id,
		CTX: CTX,
		logsChannel: verificationSettings_Data.logsChannel,
		ticketVerifierRole: verificationSettings_Data.ticketVerifierRole
	});

	await sendFixUpdatingStatsDBMsg({
		statsDBIssuesToFix: statsDBissuesToFix,
		CTX: CTX,
		logsChannel: verificationSettings_Data.logsChannel,
		ticketVerifierRole: verificationSettings_Data.ticketVerifierRole
	});

	// Sending the log
	await sendLog({
		CTX: CTX,
		logsChannel: verificationSettings_Data.logsChannel,
		title: 'Answers Submit',
		data: `**User:** <@${userID}>\n**Ticket:** <#${ticketThread.id}>`
	});

	// Sending the user's answers to the ticket
	const keys = Object.keys(verificationSettings_Data.verificationQuestions)
		.filter(key => key.includes(userLng))
		.sort((a, b) => {
			const numA = parseInt(/\d+/.exec(a)![0]);
			const numB = parseInt(/\d+/.exec(b)![0]);
			return numA - numB;
		}) as (keyof (typeof verificationSettings_Data)['verificationQuestions'])[];

	const answersEmbeds: APIEmbed[] = [];

	for (let i = 0; keys.length > i; i++) {
		const question = verificationSettings_Data.verificationQuestions[keys[i]!];
		const answer = Interaction.data.components[i]?.components[0]?.value;

		answersEmbeds.push({
			title: `__**${questionString(userLng)} #${i + 1}**__`,
			description: `${question}`,
			color: 5096359,
			fields: [
				{
					name: `__**${responseString(userLng)}**__`,
					value: answer!
				}
			]
		});
	}

	const answersSendRes = await messageSend({
		token: CTX.env.DISCORD_BOT_TOKEN,
		channel_id: ticketThread.id,
		embeds: answersEmbeds
	});

	if (answersSendRes.result === false) {
		resubmitVerificationAnswer_Button.data.custom_id += `${ticketThread.id}|${userLng}|${verificationSettings_Data.logsChannel}`;

		await sendLog({
			CTX: CTX,
			title: 'Error',
			data: answersSendRes.response,
			logsChannel: verificationSettings_Data.logsChannel,
			errorID: 'SFA-6'
		});

		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			content: result1(userLng, ticketThread.id),
			embeds: answersEmbeds,
			components: [
				createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
					component_name: 'ACTION_ROW',
					data: {
						components: [resubmitVerificationAnswer_Button.data]
					}
				}).data
			],
			flags: ['Ephemeral']
		});
	}

	return await interactionRespond({
		interaction_response_type: 'ChannelMessageWithSource',
		content: result2(userLng, ticketThread.id),
		flags: ['Ephemeral']
	});
}

import { EmbedBuilder } from '@discordjs/builders';
import { messageSend } from 'discord-http-client';
import { DiscordWorkerContext } from '..';
import {
	archivedMonthlyStatsDB,
	getArchivedMonthlyStatsDB,
	getStatsDB_TicketsClosedDueToOverDue,
	getStatsDB_TotalTickets,
	getStatsDB_UsersDenied,
	getStatsDB_UsersRejected,
	getStatsDB_UsersVerified,
	getVerificationSettingsDB
} from '../features/_utils';

export async function monthlyReport(CTX: DiscordWorkerContext) {
	// Getting the statistics data
	let totalTickets = await getStatsDB_TotalTickets(CTX);
	let ticketsClosedDueToOverDue = await getStatsDB_TicketsClosedDueToOverDue(CTX);
	let usersVerified = await getStatsDB_UsersVerified(CTX);
	let usersRejected = await getStatsDB_UsersRejected(CTX);
	let usersDenied = await getStatsDB_UsersDenied(CTX);
	let previousMonthData = await getArchivedMonthlyStatsDB(CTX);
	let verificationSettingsData = await getVerificationSettingsDB(CTX);

	// Checking if any error happened
	if (
		totalTickets === false ||
		ticketsClosedDueToOverDue === false ||
		usersVerified === false ||
		usersRejected === false ||
		usersDenied === false ||
		previousMonthData === false ||
		verificationSettingsData === false
	) {
		return CTX.text('MR');
	}

	totalTickets = totalTickets as Exclude<typeof totalTickets, false>;
	ticketsClosedDueToOverDue = ticketsClosedDueToOverDue as Exclude<typeof ticketsClosedDueToOverDue, false>;
	usersVerified = usersVerified as Exclude<typeof usersVerified, false>;
	usersRejected = usersRejected as Exclude<typeof usersRejected, false>;
	usersDenied = usersDenied as Exclude<typeof usersDenied, false>;
	previousMonthData = previousMonthData as Exclude<typeof previousMonthData, false>;
	verificationSettingsData = verificationSettingsData as Exclude<typeof verificationSettingsData, false>;

	// Comparing the data
	const totalTicketsLastMonth = previousMonthData.totalTickets[0] ? Number(previousMonthData.totalTickets[0].value) : 0;
	const usersVerifiedLastMonth = previousMonthData.usersVerified[0] ? Number(previousMonthData.usersVerified[0].value) : 0;
	const usersRejectedLastMonth = previousMonthData.usersRejected[0] ? Number(previousMonthData.usersRejected[0].value) : 0;
	const usersDeniedLastMonth = previousMonthData.usersDenied[0] ? Number(previousMonthData.usersDenied[0].value) : 0;
	const ticketsClosedDueToOverDueLastMonth = previousMonthData.ticketsClosedDueToOverDue[0]
		? Number(previousMonthData.ticketsClosedDueToOverDue[0].value)
		: 0;

	const totalTicketsDifference = Number(totalTickets) - totalTicketsLastMonth;
	const usersVerifiedDifference = Number(usersVerified) - usersVerifiedLastMonth;
	const usersRejectedDifference = Number(usersRejected) - usersRejectedLastMonth;
	const usersDeniedDifference = Number(usersDenied) - usersDeniedLastMonth;
	const ticketsClosedDueToOverDueDifference = Number(ticketsClosedDueToOverDue) - ticketsClosedDueToOverDueLastMonth;

	const totalTicketsDifferencePercentage =
		totalTicketsDifference !== 0 ? (totalTicketsDifference / (totalTicketsLastMonth !== 0 ? totalTicketsLastMonth : 1)) * 100 : 0;

	const usersVerifiedDifferencePercentage =
		usersVerifiedDifference !== 0
			? (usersVerifiedDifference / (usersVerifiedLastMonth !== 0 ? usersVerifiedLastMonth : 1)) * 100
			: 0;

	const usersRejectedDifferencePercentage =
		usersRejectedDifference !== 0
			? (usersRejectedDifference / (usersRejectedLastMonth !== 0 ? usersRejectedLastMonth : 1)) * 100
			: 0;

	const usersDeniedDifferencePercentage =
		usersDeniedDifference !== 0 ? (usersDeniedDifference / (usersDeniedLastMonth !== 0 ? usersDeniedLastMonth : 1)) * 100 : 0;

	const ticketsClosedDueToOverDueDifferencePercentage =
		ticketsClosedDueToOverDueDifference !== 0
			? (ticketsClosedDueToOverDueDifference /
					(ticketsClosedDueToOverDueLastMonth !== 0 ? ticketsClosedDueToOverDueLastMonth : 1)) *
				100
			: 0;

	const currentTime = Math.round(new Date().getTime() / 1000);

	const monthlyReportEmbed = new EmbedBuilder({
		title: 'Verification Bot Monthly Report',
		description: `This month's summary of verified users and other verification stats.\n-# <t:${currentTime}:D>`,
		color: 5814783,
		fields: [
			{
				name: '__Total Tickets__',
				value: `This month: \`${totalTickets}\`\nNet increase/decrease from last month: \`${totalTicketsDifference > 0 ? '+' : '' }${totalTicketsDifference}\` | \`${totalTicketsDifferencePercentage > 0 ? '+' : ''}${totalTicketsDifferencePercentage}%\``
			},
			{
				name: '__Users Verified__',
				value: `This month: \`${usersVerified}\`\nNet increase/decrease from last month: \`${usersVerifiedDifference > 0 ? '+' : ''}${usersVerifiedDifference}\` | \`${usersVerifiedDifferencePercentage > 0 ? '+' : ''}${usersVerifiedDifferencePercentage}%\``
			},
			{
				name: '__Users Rejected__',
				value: `This month: \`${usersRejected}\`\nNet increase/decrease from last month: \`${usersRejectedDifference > 0 ? '+' : ''}${usersRejectedDifference}\` | \`${usersRejectedDifferencePercentage > 0 ? '+' : ''}${usersRejectedDifferencePercentage}%\``
			},
			{
				name: '__Users Denied__',
				value: `This month: \`${usersDenied}\`\nNet increase/decrease from last month: \`${usersDeniedDifference > 0 ? '+' : ''}${usersDeniedDifference}\` | \`${usersDeniedDifferencePercentage > 0 ? '+' : ''}${usersDeniedDifferencePercentage}%\``
			},
			{
				name: '__Tickets closed due to overdue__',
				value: `This month: \`${ticketsClosedDueToOverDue}\`\nNet increase/decrease from last month: \`${ticketsClosedDueToOverDueDifference > 0 ? '+' : ''}${ticketsClosedDueToOverDueDifference}\` | \`${ticketsClosedDueToOverDueDifferencePercentage > 0 ? '+' : ''}${ticketsClosedDueToOverDueDifferencePercentage}%\``
			}
		]
	}).toJSON();

	// Updating the archieved monthly stats database
	previousMonthData.totalTickets.unshift({
		value: totalTickets,
		timestamp: `${currentTime}`
	});

	previousMonthData.usersVerified.unshift({
		value: usersVerified,
		timestamp: `${currentTime}`
	});

	previousMonthData.usersRejected.unshift({
		value: usersRejected,
		timestamp: `${currentTime}`
	});

	previousMonthData.usersDenied.unshift({
		value: usersDenied,
		timestamp: `${currentTime}`
	});

	previousMonthData.ticketsClosedDueToOverDue.unshift({
		value: ticketsClosedDueToOverDue,
		timestamp: `${currentTime}`
	});

	const archivedMonthlyStatsDB_WriteRes = await archivedMonthlyStatsDB(CTX).write(previousMonthData);

	if (archivedMonthlyStatsDB_WriteRes === false) {
		monthlyReportEmbed.footer!.text += ` | [FTU]`;
	}

	// Sending the monthly report in the reports channel
	const messageSendRes = await messageSend({
		token: CTX.env.DISCORD_BOT_TOKEN,
		channel_id: verificationSettingsData.monthlyReportChannel,
		embeds: [monthlyReportEmbed]
	});

	if (messageSendRes.result === false) {
		return CTX.text('ERR');
	}

	return CTX.text('Success');
}

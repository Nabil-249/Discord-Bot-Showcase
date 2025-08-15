import { EmbedBuilder } from '@discordjs/builders';
import {
	createInteractionComponent,
	interactionComponentMapping,
	interactionComponent_MessageComponent_ActionRow,
	interactionRespond
} from 'discord-http-client';
import { DiscordWorkerContext, DiscordWorkerContextBindings } from '../..';
import { checkIfUserIsMod, verificationSettingsDB } from '../_utils';
import { setupFeature_channels } from './channels/_main';
import { logsChannel_Button } from './channels/logsChannel';
import { monthlyReport_Button } from './channels/monthlyReportChannel';
import { ticketsChannel_Button } from './channels/ticketsChannel';
import { verificationChannel_Button } from './channels/verficationChannel';
import { welcomeChannel_Button } from './channels/welcomeChannel';
import { setupFeature_messages } from './messages/_main';
import {
	rejectionCodeMessage_Button,
	rejectionMessageModify_Button,
	rejectionPreviewMessageAr_Button,
	rejectionPreviewMessageEn_Button
} from './messages/rejectionMessage';
import {
	ticketsCodeMessage_Button,
	ticketsMessageModify_Button,
	ticketsPreviewMessageAr_Button,
	ticketsPreviewMessageEn_Button
} from './messages/ticketsMessage';
import {
	verificationCodeMessage_Button,
	verificationMessageModify_Button,
	verificationPreviewMessage_Button
} from './messages/verficationMessage';
import {
	verifyConfirmCodeMessage_Button,
	verifyConfirmMessageModify_Button,
	verifyConfirmPreviewMessageAr_Button,
	verifyConfirmPreviewMessageEn_Button
} from './messages/verifyConfirmMessage';
import {
	welcomeCodeMessage_Button,
	welcomeMessageModify_Button,
	welcomePreviewMessageAr_Button,
	welcomePreviewMessageEn_Button
} from './messages/welcomeMessage';
import { setupFeature_questions } from './questions/_main';
import {
	verificationQuestion1Preview_Button,
	verificationQuestion1_Button,
	verificationQuestion2Preview_Button,
	verificationQuestion2_Button,
	verificationQuestion3Preview_Button,
	verificationQuestion3_Button,
	verificationQuestion4Preview_Button,
	verificationQuestion4_Button,
	verificationQuestion5Preview_Button,
	verificationQuestion5_Button
} from './questions/verificationQuestions';
import { setupFeature_roles } from './roles/_main';
import { langArRole_Button } from './roles/langArRole';
import { langEnRole_Button } from './roles/langEnRole';
import { ticketVerifierRole_Button } from './roles/ticketVerifierRole';
import { verifiedRole_Button } from './roles/verifiedRole';

interface param {
	CTX: DiscordWorkerContext;
	category?: 'channels' | 'messages_1' | 'messages_2' | 'questions' | 'roles';
}

async function getVerificationSettingsEmbed({ CTX, category }: param) {
	const verificationSettings_Data = await verificationSettingsDB(CTX).read();

	const verificationChannel = verificationSettings_Data ? `<#${verificationSettings_Data.verificationChannel}>` : '`null`';
	const ticketsChannel = verificationSettings_Data ? `<#${verificationSettings_Data.ticketsChannel}>` : '`null`';
	const logsChannel = verificationSettings_Data ? `<#${verificationSettings_Data.logsChannel}>` : '`null`';
	const welcomeChannel = verificationSettings_Data ? `<#${verificationSettings_Data.welcomeChannel}>` : '`null`';
	const monthlyReportChannel = verificationSettings_Data ? `<#${verificationSettings_Data.monthlyReportChannel}>` : '`null`';

	const ticketVerifierRole = verificationSettings_Data ? `<@&${verificationSettings_Data.ticketVerifierRole}>` : '`null`';
	const verifiedRole = verificationSettings_Data ? `<@&${verificationSettings_Data.verifiedRole}>` : '`null`';
	const langEnRole = verificationSettings_Data ? `<@&${verificationSettings_Data.langEnRole}>` : '`null`';
	const langArRole = verificationSettings_Data ? `<@&${verificationSettings_Data.langArRole}>` : '`null`';

	const categoriesFields = {
		channels: [
			{
				name: '__**Verification Channel**__',
				value: `The channel where users can apply for verification.\n\n*Currently set to:* ${verificationChannel}`
			},
			{
				name: '__**Tickets Channel**__',
				value: `The channel where tickets of unverified users are managed.\n\n*Currently set to:* ${ticketsChannel}`
			},
			{
				name: '__**Logs Channel**__',
				value: `The channel where any events regarding the verification bot are logged.\n\n*Currently set to:* ${logsChannel}`
			},
			{
        name: '__**Welcome Channel**__',
        value: `The channel where new users are welcomed.\n\n*Currently set to:* ${welcomeChannel}`
			},
			{
				name: '__**Monthly Report Channel**__',
				value: `The channel where the monthly stats are reported at.\n\n*Currently set to:* ${monthlyReportChannel}`
			}
		],
		roles: [
			{
				name: '__**Ticket Verifier Role**__',
				value: `Moderators that can verify users that applied for verification.\n\n*Currently set to:* ${ticketVerifierRole}`
			},
			{
				name: '__**Verified Role**__',
				value: `The role given to a user that has been verified.\n\n*Currently set to:* ${verifiedRole}`
			},
			{
				name: '__**English Language Role**__',
				value: `The role given to a user that has chosen english as their preferred language.\n\n*Currently set to:* ${langEnRole}`
			},
			{
				name: '__**Arabic Language Role**__',
				value: `The role given to a user that has chosen arabic as their preferred language.\n\n*Currently set to:* ${langArRole}`
			}
		],
		messages_1: [],
		messages_2: [],
		questions: []
	};

	const embed = new EmbedBuilder({
		title: 'Verification Setup',
		description: "B'Sarahahs' Discord Verification Bot Setup",
		color: 5814783,
		fields: category ? categoriesFields[category] : []
	});

	return embed.toJSON();
}

const setupVerification_Command = createInteractionComponent<DiscordWorkerContextBindings, 'APPLICATION_COMMAND_CHAT_INPUT'>({
	component_name: 'APPLICATION_COMMAND_CHAT_INPUT',
	data: {
		name: 'setup',
		description: "Sets up the bot's verification system.",
		default_member_permissions: '0'
	},
	permissions: [],
	run: async (_, CTX) => {
		return await interactionRespond({
			interaction_response_type: 'ChannelMessageWithSource',
			components: [
				createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
					component_name: 'ACTION_ROW',
					data: {
						components: [setupVerification_SelectMenu.data]
					}
				}).data
			],
			embeds: [await getVerificationSettingsEmbed({ CTX: CTX })]
		});
	}
});

const setupVerification_Categories = {
	channels: [
		[verificationChannel_Button.data, ticketsChannel_Button.data],
		[logsChannel_Button.data, welcomeChannel_Button.data],
		[monthlyReport_Button.data]
	],
	roles: [
		[ticketVerifierRole_Button.data, verifiedRole_Button.data],
		[langEnRole_Button.data, langArRole_Button.data]
	],
	messages_1: [
		[verificationMessageModify_Button.data, verificationPreviewMessage_Button.data, verificationCodeMessage_Button.data],
		[
			ticketsMessageModify_Button.data,
			ticketsPreviewMessageEn_Button.data,
			ticketsPreviewMessageAr_Button.data,
			ticketsCodeMessage_Button.data
		],
		[
			verifyConfirmMessageModify_Button.data,
			verifyConfirmPreviewMessageEn_Button.data,
			verifyConfirmPreviewMessageAr_Button.data,
			verifyConfirmCodeMessage_Button.data
		]
	],
	messages_2: [
		[
			rejectionMessageModify_Button.data,
			rejectionPreviewMessageEn_Button.data,
			rejectionPreviewMessageAr_Button.data,
			rejectionCodeMessage_Button.data
		],
		[
			welcomeMessageModify_Button.data,
			welcomePreviewMessageEn_Button.data,
			welcomePreviewMessageAr_Button.data,
			welcomeCodeMessage_Button.data
		]
	],
	questions: [
		[
			verificationQuestion1_Button.data,
			verificationQuestion1Preview_Button.data,
			verificationQuestion2_Button.data,
			verificationQuestion2Preview_Button.data
		],
		[
			verificationQuestion3_Button.data,
			verificationQuestion3Preview_Button.data,
			verificationQuestion4_Button.data,
			verificationQuestion4Preview_Button.data
		],
		[verificationQuestion5_Button.data, verificationQuestion5Preview_Button.data]
	]
};

const setupVerification_SelectMenu: interactionComponentMapping<DiscordWorkerContextBindings>['SELECT_MENU_TEXT'] =
	createInteractionComponent<DiscordWorkerContextBindings, 'SELECT_MENU_TEXT'>({
		component_name: 'SELECT_MENU_TEXT',
		data: {
			custom_id: 'setupVerification_SelectMenu',
			placeholder: 'Select a category.',
			options: [
				{
					label: 'Channels',
					value: 'channels'
				},
				{
					label: 'Roles',
					value: 'roles'
				},
				{
					label: 'Messages 1',
					value: 'messages_1'
				},
				{
					label: 'Messages 2',
					value: 'messages_2'
				},
				{
					label: 'Questions',
					value: 'questions'
				}
			]
		},
		run: async (Interaction, CTX) => {
			// Checking if the user is a mod
			const checkIfUserIsModRes = await checkIfUserIsMod(Interaction, CTX);
			if (checkIfUserIsModRes !== true) return checkIfUserIsModRes;

			const category = Interaction.data.values[0] as keyof typeof setupVerification_Categories;
			const rows = setupVerification_Categories[category];

			const components: interactionComponent_MessageComponent_ActionRow['data'][] = [];

			rows.forEach(row => {
				components.push(
					createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
						component_name: 'ACTION_ROW',
						data: {
							components: row
						}
					}).data
				);
			});

			return await interactionRespond({
				interaction_response_type: 'UpdateMessage',
				components: [
					createInteractionComponent<DiscordWorkerContextBindings, 'ACTION_ROW'>({
						component_name: 'ACTION_ROW',
						data: {
							components: [setupVerification_SelectMenu.data]
						}
					}).data,
					...components
				],
				embeds: [await getVerificationSettingsEmbed({ CTX: CTX, category: category })]
			});
		}
	});

export const setupFeature = [
	setupVerification_Command,
	setupVerification_SelectMenu,
	...setupFeature_channels,
	...setupFeature_messages,
	...setupFeature_questions,
	...setupFeature_roles
];

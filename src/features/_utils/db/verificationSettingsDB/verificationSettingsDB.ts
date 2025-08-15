import { DiscordWorkerContext } from '../../../..';
import { KVadapterSingle } from 'cloudflare-kv-adapter';

export interface verificationSettings_DatabaseType {
	verificationChannel: string;
	ticketsChannel: string;
	welcomeChannel: string;
	logsChannel: string;
	monthlyReportChannel: string;

	ticketVerifierRole: string;
	verifiedRole: string;
	langEnRole: string;
	langArRole: string;

	verificationMessage: string;

	ticketsMessageEn: string;
	ticketsMessageAr: string;

	welcomeMessageEn: string;
	welcomeMessageAr: string;

	rejectionMessageEn: string;
	rejectionMessageAr: string;

	verifyConfirmMessageEn: string;
	verifyConfirmMessageAr: string;

	verificationQuestions: {
		verificationEnQuestion1: string;
		verificationArQuestion1: string;

		verificationEnQuestion2: string;
		verificationArQuestion2: string;

		verificationEnQuestion3: string;
		verificationArQuestion3: string;

		verificationEnQuestion4: string;
		verificationArQuestion4: string;

		verificationEnQuestion5: string;
		verificationArQuestion5: string;
	};
}

const verificationSettings_DatabaseDefaultData: verificationSettings_DatabaseType = {
	verificationChannel: '',
	ticketsChannel: '',
	welcomeChannel: '',
	logsChannel: '',
	monthlyReportChannel: '',

	ticketVerifierRole: '',
	verifiedRole: '',
	langEnRole: '',
	langArRole: '',

	verificationMessage: '{}',

	ticketsMessageEn: '{}',
	ticketsMessageAr: '{}',

	welcomeMessageEn: '{}',
	welcomeMessageAr: '{}',

	rejectionMessageEn: '{}',
	rejectionMessageAr: '{}',

	verifyConfirmMessageEn: '{}',
	verifyConfirmMessageAr: '{}',

	verificationQuestions: {
		verificationEnQuestion1: '',
		verificationArQuestion1: '',
		verificationEnQuestion2: '',
		verificationArQuestion2: '',
		verificationEnQuestion3: '',
		verificationArQuestion3: '',
		verificationEnQuestion4: '',
		verificationArQuestion4: '',
		verificationEnQuestion5: '',
		verificationArQuestion5: ''
	}
};

export function verificationSettingsDB(CTX: DiscordWorkerContext) {
	const database = new KVadapterSingle<verificationSettings_DatabaseType>({
		KV: CTX.env.DB,
		key: 'verificationSettings',
		default_data: verificationSettings_DatabaseDefaultData
	});

	return database;
}

import { setupFeature_channels_logs } from './logsChannel';
import { setupFeature_channels_monthlyreport } from './monthlyReportChannel';
import { setupFeature_channels_tickets } from './ticketsChannel';
import { setupFeature_channels_verification } from './verficationChannel';
import { setupFeature_channels_welcome } from './welcomeChannel';

export const setupFeature_channels = [
	...setupFeature_channels_logs,
	...setupFeature_channels_monthlyreport,
	...setupFeature_channels_tickets,
	...setupFeature_channels_verification,
	...setupFeature_channels_welcome
];

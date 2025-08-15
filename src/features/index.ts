import { registerFeatures } from 'discord-http-client';

// Features
import { DiscordWorkerContextBindings } from '..';
import { utilsComponents } from '../_utils';
import { setupFeature } from './setup/_main';
import { ticketVerifierProfile_Feature } from './ticketVerifierProfile/_main';
import { userProfile_Feature } from './userProfile/_main';
import { verifyFeature } from './verify/_main';

const features = [setupFeature, verifyFeature, ticketVerifierProfile_Feature, userProfile_Feature, utilsComponents];

// Registering the features
const {
	ApplicationCommands_ChatInput,
	ApplicationCommands_ContextMenu_Message,
	ApplicationCommands_ContextMenu_User,
	ApplicationCommands_PrimaryEntryPoint,
	MessageComponents,
	Modals
} = registerFeatures<DiscordWorkerContextBindings>(features);

// Exporting the features for the handler
export {
	ApplicationCommands_ChatInput,
	ApplicationCommands_ContextMenu_Message,
	ApplicationCommands_ContextMenu_User,
	ApplicationCommands_PrimaryEntryPoint,
	MessageComponents,
	Modals
};

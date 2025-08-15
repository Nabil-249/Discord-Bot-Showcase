import { interactionHandler } from 'discord-http-client';
import { DiscordWorkerContext, DiscordWorkerContextBindings } from '..';
import {
	ApplicationCommands_ChatInput,
	ApplicationCommands_ContextMenu_Message,
	ApplicationCommands_ContextMenu_User,
	ApplicationCommands_PrimaryEntryPoint,
	MessageComponents,
	Modals
} from '../features';

export async function interactionsEndpoint(CTX: DiscordWorkerContext) {
	return await interactionHandler<DiscordWorkerContextBindings>({
		CTX: CTX,
		ApplicationCommands_ChatInput: ApplicationCommands_ChatInput,
		ApplicationCommands_ContextMenu_Message: ApplicationCommands_ContextMenu_Message,
		ApplicationCommands_ContextMenu_User: ApplicationCommands_ContextMenu_User,
		ApplicationCommands_PrimaryEntryPoint: ApplicationCommands_PrimaryEntryPoint,
		MessageComponents: MessageComponents,
		Modals: Modals,
		ErrorMsg: `❌ **\`[Interaction Handler Error]\`| Something went wrong, please try again.**`
	});
}

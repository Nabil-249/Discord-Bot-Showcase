import { registerCommands } from 'discord-http-client';
import { Hono } from 'hono';
import { DiscordWorkerContext, DiscordWorkerContextBindings, DiscordWorkerHonoContext } from '..';
import {
	ApplicationCommands_ChatInput,
	ApplicationCommands_ContextMenu_Message,
	ApplicationCommands_ContextMenu_User,
	ApplicationCommands_PrimaryEntryPoint
} from '../features';

const registerCommandsRoute = new Hono<DiscordWorkerHonoContext>();

registerCommandsRoute.get('/guild', async (CTX: DiscordWorkerContext) => {
	return await registerCommands<DiscordWorkerContextBindings>({
		CTX: CTX,
		scope: {
			type: 'GUILD',
			guild_id: CTX.env.GUILD_ID
		},
		applicationCommands: [
			...ApplicationCommands_ChatInput,
			...ApplicationCommands_ContextMenu_Message,
			...ApplicationCommands_ContextMenu_User,
			...ApplicationCommands_PrimaryEntryPoint
		]
	});
});

registerCommandsRoute.get('/global', async (CTX: DiscordWorkerContext) => {
	return await registerCommands<DiscordWorkerContextBindings>({
		CTX: CTX,
		scope: {
			type: 'GLOBAL'
		},
		applicationCommands: [
			...ApplicationCommands_ChatInput,
			...ApplicationCommands_ContextMenu_Message,
			...ApplicationCommands_ContextMenu_User,
			...ApplicationCommands_PrimaryEntryPoint
		]
	});
});

export { registerCommandsRoute };

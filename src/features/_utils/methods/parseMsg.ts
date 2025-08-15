import { RESTPostAPIChannelMessageJSONBody } from 'discord-api-types/v10';

export function parseMsg(msg = '{}') {
	return JSON.parse(msg) as Omit<RESTPostAPIChannelMessageJSONBody, 'attachments' | 'flags'>;
}

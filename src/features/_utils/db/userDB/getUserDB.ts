import { DiscordWorkerContext } from '../../../..';
import { userDB } from './userDB';

export async function getUserDB(CTX: DiscordWorkerContext, userID?: string) {
	const user_DB = userDB(CTX, userID);
	let user_Data = await user_DB.read();

	if (user_Data === null) {
		user_Data = user_DB.defaultData;
	}

	if (user_Data === false) {
		return false;
	}

	return user_Data;
}

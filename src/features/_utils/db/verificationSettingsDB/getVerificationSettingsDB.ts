import { DiscordWorkerContext } from '../../../..';
import { verificationSettingsDB } from './verificationSettingsDB';

export async function getVerificationSettingsDB(CTX: DiscordWorkerContext) {
	const verificationSettings_DB = verificationSettingsDB(CTX);
	let verificationSettings_Data = await verificationSettings_DB.read();

	if (verificationSettings_Data === null) {
		verificationSettings_Data = verificationSettings_DB.defaultData;
	}

	if (verificationSettings_Data === false) {
		return false;
	}

	return verificationSettings_Data;
}

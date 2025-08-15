import { fixIssueComponents } from './fixIssueComponents';
import { rejectUserComponents } from './rejectUserComponents';
import { sendQuestionsComponents } from './sendQuestionsComponents';
import { ticketVerifierComponents } from './ticketVerifierComponents';
import { userInfoComponents } from './userInfoComponents';
import { verifyUserComponents } from './verifyUserComponents';

export const verifyFeature_admin = [
	...fixIssueComponents,
	...rejectUserComponents,
	...sendQuestionsComponents,
	...ticketVerifierComponents,
	...verifyUserComponents,
	...userInfoComponents
];

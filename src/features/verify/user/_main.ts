import { openVerificationComponents } from './openVerificationComponents';
import { resubmitVerificationAnswerComponents } from './resubmitVerificationAnswerComponents';
import { verificationAcceptComponents } from './verificationAcceptComponents';
import { verificationRejectComponents } from './verificationRejectComponents';

export const verifyFeature_user = [
	...openVerificationComponents,
	...resubmitVerificationAnswerComponents,
	...verificationAcceptComponents,
	...verificationRejectComponents
];

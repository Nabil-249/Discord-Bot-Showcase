import { setupFeature_roles_langAr } from './langArRole';
import { setupFeature_roles_langEn } from './langEnRole';
import { setupFeature_roles_ticketVerifier } from './ticketVerifierRole';
import { setupFeature_roles_verified } from './verifiedRole';

export const setupFeature_roles = [
	...setupFeature_roles_ticketVerifier,
	...setupFeature_roles_verified,
	...setupFeature_roles_langEn,
	...setupFeature_roles_langAr
];

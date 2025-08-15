import { verifyFeature_admin } from './admin/_main';
import { verifyFeature_user } from './user/_main';

export const verifyFeature = [...verifyFeature_admin, ...verifyFeature_user];

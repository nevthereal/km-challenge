import type { LayoutServerLoad } from './$types';
import { requireCompletedProfile } from '#lib/server/request-user.ts';

export const load: LayoutServerLoad = ({ url }) => {
	requireCompletedProfile(url.pathname + url.search);
};

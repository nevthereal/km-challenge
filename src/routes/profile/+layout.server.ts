import type { LayoutServerLoad } from './$types';
import { requireUser } from '#lib/server/request-user.ts';

export const load: LayoutServerLoad = ({ url }) => {
	requireUser(url.pathname + url.search);
};

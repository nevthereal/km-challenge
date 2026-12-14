import { form, query } from '$app/server';
import { redirect } from '@sveltejs/kit';
import { auth } from '#lib/auth/index.ts';
import { getLocalReturnTo } from '#lib/auth/return-to.ts';
import { userSetup } from '#lib/zod.ts';
import { requireUser } from '#lib/server/request-user.ts';
import { getRequestEvent } from '$app/server';

export const getProfile = query(async () => {
	return {
		user: requireUser()
	};
});

export const updateProfile = form(userSetup, async ({ role, username: name, gender }) => {
	requireUser();
	const event = getRequestEvent();
	await auth.api.updateUser({
		headers: event.request.headers,
		body: { role, name, gender }
	});

	redirect(
		303,
		getLocalReturnTo(event.url.searchParams.get('redirect'), event.url.origin, '/profile')
	);
});

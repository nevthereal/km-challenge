import { verifyOAuthQueryParams } from '@better-auth/oauth-provider';
import { BETTER_AUTH_SECRET } from '$app/env/private';
import { error, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Carry the authorization request through Google's normal local return path.
// Re-enter Better Auth so it checks the client, scopes and consent after login.
export const GET: RequestHandler = async ({ url }) => {
	if (!(await verifyOAuthQueryParams(url.search.slice(1), BETTER_AUTH_SECRET))) {
		error(400, 'Invalid or expired authorization request');
	}
	const params = new URLSearchParams(url.search);
	for (const key of ['sig', 'exp', 'ba_iat', 'ba_param', 'ba_pl']) params.delete(key);
	const prompts = params
		.get('prompt')
		?.split(' ')
		.filter((p) => p !== 'login' && p !== 'create');
	if (prompts?.length) params.set('prompt', prompts.join(' '));
	else params.delete('prompt');
	params.delete('max_age');
	const resume = '/api/auth/oauth2/authorize?' + params.toString();
	redirect(303, '/signin?' + new URLSearchParams({ redirect: resume }));
};

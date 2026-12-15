/** Convert a same-origin destination to a path safe to pass to a redirect. */
export function getLocalReturnTo(value: string | null, origin: string, fallback: string): string {
	if (!value) return fallback;

	try {
		const target = new URL(value, origin);
		if (target.origin === origin && !target.pathname.startsWith('//')) {
			return target.pathname + target.search + target.hash;
		}
	} catch {
		// Fall back for malformed URLs.
	}

	return fallback;
}

/** Keep the same local destination through Google login and new-user onboarding. */
export function googleSignInOptions(url: {
	origin: string;
	searchParams: Pick<URLSearchParams, 'get'>;
}) {
	const returnTo = getLocalReturnTo(url.searchParams.get('redirect'), url.origin, '');
	const onboarding = new URL('/profile/edit', url.origin);
	if (returnTo) onboarding.searchParams.set('redirect', returnTo);
	return {
		provider: 'google' as const,
		callbackURL: returnTo || '/',
		newUserCallbackURL: onboarding.href
	};
}

// Kit 3 checks forms before handle(), with no per-path exceptions. Keep the
// same origin requirement for forms and allow only cookieless OAuth exchanges.
export function forbiddenForm(request: Request, url: URL) {
	if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) return false;
	const origin = request.headers.get('origin');
	if (origin === url.origin) return false;
	const type = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
	if (
		type &&
		![
			'application/x-www-form-urlencoded',
			'multipart/form-data',
			'text/plain',
			'application/x-sveltekit-formdata'
		].includes(type)
	)
		return false;
	const exchange =
		request.method === 'POST' &&
		url.pathname === '/api/auth/oauth2/token' &&
		type === 'application/x-www-form-urlencoded' &&
		origin === null &&
		!request.headers.has('cookie') &&
		!request.headers.has('sec-fetch-site');
	return !exchange;
}

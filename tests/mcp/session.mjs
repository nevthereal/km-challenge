import { googleSignInOptions, getLocalReturnTo } from '../../src/lib/auth/return-to.ts';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
const claude = process.argv[3] === 'claude';
const origin = process.env.BETTER_AUTH_URL,
	url = origin + '/api/auth/oauth2/',
	resource = origin + '/api/mcp',
	redirect_uri = claude
		? 'https://claude.ai/api/mcp/auth_callback'
		: 'https://chatgpt.com/connector_platform_oauth_redirect';
const cookie =
	'better-auth.session_token=' +
	encodeURIComponent(
		'fixture.' +
			createHmac('sha256', process.env.BETTER_AUTH_SECRET).update('fixture').digest('base64')
	);
const json = async (r) => {
	const s = await r.text();
	if (!r.ok) throw Error(r.status + ' ' + s.slice(0, 450));
	return JSON.parse(s);
};
const post = (path, body, headers = {}) =>
	fetch(url + path, {
		method: 'POST',
		headers: { 'content-type': 'application/json', origin, ...headers },
		body: JSON.stringify(body)
	}).then(json);
assert.equal(
	(await fetch(resource, { method: 'POST', headers: { 'content-type': 'application/json' } }))
		.status,
	401
);
// The OAuth exception must never apply to a browser form or another route.
for (const [path, headers] of [
	['token', { origin: 'https://other.example' }],
	['token', { cookie }],
	['token', { 'sec-fetch-site': 'cross-site' }],
	['consent', {}]
]) {
	const response = await fetch(url + path, {
		method: 'POST',
		headers,
		body: new URLSearchParams({ grant_type: 'authorization_code' })
	});
	assert.equal(response.status, 403);
}
const metadata = await fetch(origin + '/.well-known/oauth-protected-resource/api/mcp').then(json);
assert.equal(metadata.resource, resource);
const scope = process.argv[2] || 'challenge:read entries:write offline_access';
if (claude) {
	const root = await fetch(origin + '/.well-known/oauth-protected-resource').then(json);
	assert.deepEqual(root, metadata);
	const discovery = await fetch(origin + '/.well-known/oauth-authorization-server').then(json);
	assert.equal(discovery.issuer, root.authorization_servers[0]);
	assert.equal(discovery.registration_endpoint, url + 'register');
}
const { client_id, client_secret } = await post('register', {
	redirect_uris: [redirect_uri],
	client_name: claude ? 'Claude' : 'ChatGPT',
	token_endpoint_auth_method: claude ? 'client_secret_post' : 'none',
	grant_types: ['authorization_code', 'refresh_token'],
	response_types: ['code'],
	scope
});
const code_verifier = randomBytes(48).toString('base64url');
const initial = await fetch(
	url +
		'authorize?' +
		new URLSearchParams({
			client_id,
			scope,
			response_type: 'code',
			redirect_uri,
			resource,
			state: 'test123456789',
			code_challenge_method: 'S256',
			code_challenge: createHash('sha256').update(code_verifier).digest('base64url')
		}),
	{ headers: { 'sec-fetch-mode': 'navigate', accept: 'text/html' }, redirect: 'manual' }
);
const login = new URL(initial.headers.get('location') || (await initial.json()).url, origin);
assert.equal(login.pathname, '/mcp/login');
const altered = new URL(login);
altered.searchParams.set('state', 'changed');
assert.equal((await fetch(altered, { redirect: 'manual' })).status, 400);
const bridge = await fetch(login, { redirect: 'manual' });
assert.equal(bridge.status, 303);
const signin = new URL(bridge.headers.get('location'), origin);
assert.equal(signin.pathname, '/signin');
const options = googleSignInOptions(signin);
const onboarding = new URL(options.newUserCallbackURL);
assert.equal(onboarding.pathname, '/profile/edit');
const afterProfile = getLocalReturnTo(onboarding.searchParams.get('redirect'), origin, '/profile');
assert.equal(afterProfile, options.callbackURL);
const social = await fetch(origin + '/api/auth/sign-in/social', {
	method: 'POST',
	headers: { origin, 'content-type': 'application/json' },
	body: JSON.stringify({ ...options, disableRedirect: true })
}).then(json);
assert.equal(new URL(social.url).hostname, 'accounts.google.com');
// Simulate Google returning a signed-in session, covering both callback paths.
const resume = new URL(claude ? afterProfile : options.callbackURL, origin);
assert.equal(resume.pathname, '/api/auth/oauth2/authorize');
assert.equal(resume.searchParams.get('state'), 'test123456789');
const auth = await fetch(resume, {
	headers: { cookie, 'sec-fetch-mode': 'navigate', accept: 'text/html' },
	redirect: 'manual'
});
const next = new URL(auth.headers.get('location') || (await auth.clone().json()).url, origin);
if (next.pathname != '/mcp/consent')
	throw Error(
		next.pathname +
			' ' +
			next.searchParams.get('error_description') +
			' ' +
			(await auth.text()).slice(0, 200)
	);
const consent = await post(
	'consent',
	{ accept: true, oauth_query: next.search.slice(1) },
	{ cookie }
);
const code = new URL(consent.url).searchParams.get('code');
let token = await fetch(url + 'token', {
	method: 'POST',
	body: new URLSearchParams({
		code,
		...(claude ? { client_secret } : {}),
		client_id,
		redirect_uri,
		grant_type: 'authorization_code',
		code_verifier,
		resource
	})
}).then(json);
if (claude) {
	assert.ok(client_secret && token.refresh_token);
	token = await fetch(url + 'token', {
		method: 'POST',
		body: new URLSearchParams({
			grant_type: 'refresh_token',
			refresh_token: token.refresh_token,
			client_id,
			client_secret,
			resource
		})
	}).then(json);
	assert.ok(token.access_token);
}
const rpc = async (method, params = {}) => {
	const r = await fetch(resource, {
		method: 'POST',
		headers: {
			authorization: 'Bearer ' + token.access_token,
			'content-type': 'application/json',
			accept: 'application/json, text/event-stream'
		},
		body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
	}).then(json);
	if (r.error) throw Error(JSON.stringify(r.error));
	return r.result;
};
console.log(
	(
		await rpc('initialize', {
			protocolVersion: '2025-06-18',
			capabilities: {},
			clientInfo: { name: 'test', version: '1' }
		})
	).serverInfo
);
const tools = (await rpc('tools/list')).tools;
assert.equal(tools.length, scope.includes('write') ? 10 : 7);
const call = async (name, args = {}, fail = false) => {
	const r = await rpc('tools/call', {
		name,
		arguments: name === 'list_challenges' ? {} : { challengeId: 'c', ...args }
	});
	assert.equal(!!r.isError, fail);
	if (!fail) return JSON.parse(r.content[0].text);
};
await call('list_challenges');
await call('personal_stats', { challengeId: 'unknown' }, true);
if (!scope.includes('write')) {
	assert(!tools.some((t) => t.name === 'log_activity'));
	process.exit();
}
const activity = { date: new Date().toISOString().slice(0, 10), amount: 12, disciplineId: 'row' };
const { entryId } = await call('log_activity', activity);
assert.equal((await call('personal_stats')).points, 24);
assert.equal((await call('leaderboard')).gap, 6);
assert.equal((await call('activity_history')).entries[0].entryId, entryId);
assert.equal((await call('club_stats')).kilometres, 27);
assert.equal((await call('progress_forecast', { disciplineId: 'row' })).goalPoints, 30.01);
await call('delete_activity', { entryId, confirmed: false }, true);
await call('edit_activity', { ...activity, entryId: 'other', confirmed: true }, true);
assert.equal(
	(
		await call('convert_distance', {
			fromDisciplineId: 'row',
			toDisciplineId: 'bike',
			kilometres: 10
		})
	).equivalentKm,
	20
);
await call('edit_activity', { ...activity, entryId, confirmed: true, amount: 14 });
await call('delete_activity', { entryId: 'other', confirmed: true }, true);
await call('delete_activity', { entryId, confirmed: true });

import { dev } from '$app/env';
import { BETTER_AUTH_URL } from '$app/env/private';

export const origin = new URL(
	BETTER_AUTH_URL || (dev ? 'http://localhost:5173' : 'https://www.km-challenge.com')
).origin;
export const issuer = origin + '/api/auth';
export const resource = origin + '/api/mcp';
export const scopes = ['challenge:read', 'entries:write', 'offline_access'];

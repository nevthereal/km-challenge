import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { oauthProviderResourceClient } from '@better-auth/oauth-provider/resource-client';
import { auth } from '#lib/auth/index.ts';
import { issuer, origin, resource } from '#lib/server/mcp/config.ts';
import { createServer } from '#lib/server/mcp/tools.ts';
import type { RequestHandler } from './$types';

const verifier = oauthProviderResourceClient(auth).getActions();
export const POST: RequestHandler = async ({ request }) => {
	const claims = await verifier
		.verifyAccessTokenRequest(request, {
			verifyOptions: { audience: resource, issuer, requiredClaims: ['azp'] },
			requiredScopes: ['challenge:read']
		})
		.catch(() => null);
	if (!claims?.sub || typeof claims.scope !== 'string')
		return new Response(null, {
			status: 401,
			headers: {
				'WWW-Authenticate': `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource/api/mcp", scope="challenge:read entries:write offline_access"`
			}
		});
	const server = createServer(claims.sub, claims.scope.split(' ').includes('entries:write'));
	const transport = new WebStandardStreamableHTTPServerTransport({
		sessionIdGenerator: undefined,
		enableJsonResponse: true
	});
	await server.connect(transport);
	try {
		return await transport.handleRequest(request);
	} finally {
		await server.close();
	}
};

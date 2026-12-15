import { oauthProviderAuthServerMetadata } from '@better-auth/oauth-provider';
import { auth } from '#lib/auth/index.ts';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = ({ request }) => oauthProviderAuthServerMetadata(auth)(request);

import { auth } from '#lib/auth/index.ts';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = ({ request }) => auth.handler(request);

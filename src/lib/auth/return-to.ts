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

// Drizzle messages can contain SQL and bound parameters. Keep only source
// locations and machine-readable codes, including the underlying driver error.
export function diagnostics(error: unknown) {
	const failures = [];
	let current = error;
	while (current instanceof Error && failures.length < 3) {
		const code = 'code' in current ? current.code : undefined;
		const frames = current.stack
			?.split('\n')
			.flatMap((line) => {
				if (!/^\s+at /.test(line)) return [];
				const match = line.match(/(?:^|[\\/ (])([\w.-]+\.[cm]?[jt]s:\d+:\d+)\)?$/);
				return match ? [match[1]] : [];
			})
			.slice(0, 6);
		failures.push({
			type: current.constructor.name,
			code:
				typeof code === 'string' && /^(?:[A-Z0-9]{5}|E[A-Z_]{3,30})$/.test(code) ? code : undefined,
			frames
		});
		current = current.cause;
	}
	return failures;
}

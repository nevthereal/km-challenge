const entryNumber = new Intl.NumberFormat('de-CH', {
	maximumFractionDigits: 2,
	useGrouping: false
});

export function formatEntryNumber(value: string | number): string {
	return entryNumber.format(Number(value));
}

export function formatEntryPoints(amount: string, factor: string): string {
	// The database stores hundredths of a kilometre and tenths for the factor.
	// Multiply the scaled integers before rounding for display to avoid binary half-cent errors.
	const thousandths = Math.round(Number(amount) * 100) * Math.round(Number(factor) * 10);
	return entryNumber.format(thousandths / 1000);
}

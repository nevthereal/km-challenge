import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatEntryNumber, formatEntryPoints } from '../src/lib/entry-format.ts';

test('entry points display up to two decimals without floating-point tails', () => {
	for (const [amount, factor, expected] of [
		['10.30', '3.0', '30.9'],
		['17.00', '0.8', '13.6'],
		['7.40', '3.5', '25.9'],
		['2.30', '3.5', '8.05'],
		['16.70', '0.8', '13.36'],
		['5.00', '3.0', '15']
	]) {
		assert.equal(formatEntryPoints(amount, factor), expected);
	}
});

test('entry points round exact halves up, and distances omit trailing zeroes', () => {
	assert.equal(formatEntryPoints('1.15', '0.7'), '0.81');
	assert.equal(formatEntryPoints('0.01', '0.5'), '0.01');
	assert.equal(formatEntryNumber('10.30'), '10.3');
	assert.equal(formatEntryNumber('5.00'), '5');
	assert.equal(formatEntryNumber('5.01'), '5.01');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagnostics } from '../src/lib/server/mcp/diagnostics.ts';

test('MCP logs preserve driver codes and source locations without SQL, credentials or user paths', () => {
	const driver = Object.assign(new Error('private@example.test'), { code: '23505' });
	const wrapper = Object.assign(new Error('SQL params: secret', { cause: driver }), {
		code: 'Bearer secret'
	});
	wrapper.stack = 'Error: SQL params: secret\n    at save (/Users/private/project/tools.ts:101:9)';
	const report = diagnostics(wrapper);
	assert.equal(report[1].code, '23505');
	assert.deepEqual(report[0].frames, ['tools.ts:101:9']);
	assert.doesNotMatch(JSON.stringify(report), /private|secret|SQL|Bearer/);
});

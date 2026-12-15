import { diagnostics } from './diagnostics.ts';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { and, eq, gte, lte, desc, sql, getColumns } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#lib/db/index.ts';
import {
	challenge,
	challengeMember,
	clubMember,
	club,
	user,
	entry,
	discipline
} from '#lib/db/schema.ts';
import { canAddEntries } from '#lib/utils.ts';
import { newEntry } from '#lib/zod.ts';

const id = z.string().min(1).max(128);
const target = { challengeId: id };
const range = { ...target, from: z.iso.date().optional(), to: z.iso.date().optional() };
const distance = newEntry.shape.amount.max(1_000_000);
const activity = { ...target, ...newEntry.shape, amount: distance };
const removal = {
	...target,
	entryId: id,
	confirmed: z
		.literal(true)
		.describe('Only after explicit user confirmation of this specific change.')
};
const iso = (date: Date) => date.toISOString().slice(0, 10);
const round = (value: number) => Math.round(value * 100) / 100;
const read = { readOnlyHint: true, openWorldHint: false };
const write = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };
class InputError extends Error {}
async function result(run: () => Promise<unknown>) {
	try {
		const data = await run();
		return { content: [{ type: 'text' as const, text: JSON.stringify(data) }] };
	} catch (error) {
		if (!(error instanceof InputError)) console.error('MCP operation failed', diagnostics(error));
		return {
			isError: true,
			content: [
				{
					type: 'text' as const,
					text:
						error instanceof InputError
							? error.message
							: 'Operation failed. Check activity history before retrying a write.'
				}
			]
		};
	}
}

function memberships(userId: string, challengeId?: string) {
	return db
		.selectDistinct({ ...getColumns(challenge), clubName: club.name })
		.from(challenge)
		.innerJoin(club, eq(club.id, challenge.clubId))
		.innerJoin(clubMember, and(eq(clubMember.clubId, club.id), eq(clubMember.userId, userId)))
		.innerJoin(
			challengeMember,
			and(eq(challengeMember.challengeId, challenge.id), eq(challengeMember.userId, userId))
		)
		.innerJoin(user, eq(user.id, challengeMember.userId))
		.where(
			and(
				sql`${user.role} is not null and ${user.gender} is not null`,
				challengeId ? eq(challenge.id, challengeId) : undefined
			)
		)
		.orderBy(desc(challenge.startsAt));
}

const score = sql<number>`round(sum(${entry.amount} * coalesce(${discipline.factor},1)),2)`.mapWith(
	Number
);
const totals = {
	points: score,
	kilometres: sql<number>`sum(${entry.amount})`.mapWith(Number),
	activities: sql<number>`count(*)`.mapWith(Number)
};
function filters({ challengeId, from, to }: { challengeId: string; from?: string; to?: string }) {
	if (from && to && from > to) throw new InputError('Start date must precede end date.');
	return and(
		eq(entry.challengeId, challengeId),
		from ? gte(entry.date, new Date(from)) : undefined,
		to ? lte(entry.date, new Date(to)) : undefined
	);
}
async function standings(challengeId: string) {
	return db
		.select({ id: user.id, name: user.name, ...totals })
		.from(entry)
		.innerJoin(user, eq(entry.userId, user.id))
		.leftJoin(discipline, eq(entry.disciplineId, discipline.id))
		.where(eq(entry.challengeId, challengeId))
		.groupBy(user.id)
		.orderBy(desc(score), user.id);
}
export function createServer(userId: string, canWrite: boolean) {
	const server = new McpServer({ name: 'km-challenge', version: '1.0.0' });
	async function access(challengeId: string) {
		const [current] = await memberships(userId, challengeId);
		if (!current)
			throw new InputError(
				'Challenge unavailable. Check club membership and complete your profile.'
			);
		return current;
	}
	server.registerTool(
		'list_challenges',
		{
			description: 'List my challenges, club, dates and discipline IDs with points per kilometre.',
			inputSchema: {},
			annotations: read
		},
		() =>
			result(async () => {
				const rows = await memberships(userId);
				return Promise.all(
					rows.map(async (c) => ({
						...c,
						acceptsEntries: canAddEntries(c),
						disciplines: await db.query.discipline.findMany({ where: { challengeId: c.id } })
					}))
				);
			})
	);
	server.registerTool(
		'personal_stats',
		{
			description:
				'My kilometres, points, activity count and active days, optionally between inclusive dates.',
			inputSchema: range,
			annotations: read
		},
		(args) =>
			result(async () => {
				await access(args.challengeId);
				const [stats] = await db
					.select({
						...totals,
						activeDays: sql<number>`count(distinct ${entry.date})`.mapWith(Number)
					})
					.from(entry)
					.leftJoin(discipline, eq(entry.disciplineId, discipline.id))
					.where(and(filters(args), eq(entry.userId, userId)));
				return { ...stats, points: stats.points ?? 0, kilometres: stats.kilometres ?? 0 };
			})
	);
	server.registerTool(
		'activity_history',
		{
			description: 'List my entries newest first, with entry IDs for corrections. Dates inclusive.',
			inputSchema: { ...range, offset: z.int().min(0).default(0) },
			annotations: read
		},
		(args) =>
			result(async () => {
				await access(args.challengeId);
				const rows = await db
					.select({
						entryId: entry.id,
						date: entry.date,
						disciplineId: entry.disciplineId,
						discipline: discipline.name,
						kilometres: entry.amount
					})
					.from(entry)
					.leftJoin(discipline, eq(entry.disciplineId, discipline.id))
					.where(and(filters(args), eq(entry.userId, userId)))
					.orderBy(desc(entry.date), desc(entry.id))
					.limit(51)
					.offset(args.offset);
				return {
					entries: rows.slice(0, 50).map((row) => ({ ...row, date: iso(row.date) })),
					nextOffset: rows.length > 50 ? args.offset + 50 : null
				};
			})
	);
	server.registerTool(
		'leaderboard',
		{
			description: 'Top scorers, my rank and point gap to first place.',
			inputSchema: { ...target, limit: z.int().min(1).max(100).default(10) },
			annotations: read
		},
		(args) =>
			result(async () => {
				await access(args.challengeId);
				const rows = await standings(args.challengeId);
				let rank = 0;
				const ranked = rows.map(({ id, ...row }, i) => {
					if (row.points !== rows[i - 1]?.points) rank = i + 1;
					return { ...row, rank, me: id === userId };
				});
				const me = ranked.find((row) => row.me);
				return {
					leaders: ranked.slice(0, args.limit),
					me: me ?? null,
					gap: round((rows[0]?.points ?? 0) - (me?.points ?? 0))
				};
			})
	);
	server.registerTool(
		'club_stats',
		{
			description:
				'Club totals and breakdown by age group or coach for one challenge, optionally between inclusive dates.',
			inputSchema: range,
			annotations: read
		},
		(args) =>
			result(async () => {
				await access(args.challengeId);
				const groups = await db
					.select({
						role: user.role,
						...totals,
						participants: sql<number>`count(distinct ${user.id})`.mapWith(Number)
					})
					.from(entry)
					.innerJoin(user, eq(user.id, entry.userId))
					.leftJoin(discipline, eq(entry.disciplineId, discipline.id))
					.where(filters(args))
					.groupBy(user.role);
				return {
					groups,
					kilometres: round(groups.reduce((n, g) => n + g.kilometres, 0)),
					points: round(groups.reduce((n, g) => n + g.points, 0))
				};
			})
	);
	async function factor(challengeId: string, id: string) {
		const d = await db.query.discipline.findFirst({ where: { challengeId, id } });
		if (!d || Number(d.factor) <= 0)
			throw new InputError('Choose a valid discipline from this challenge.');
		return Number(d.factor);
	}
	server.registerTool(
		'convert_distance',
		{
			description: 'Convert kilometres between disciplines for equal points.',
			inputSchema: { ...target, fromDisciplineId: id, toDisciplineId: id, kilometres: distance },
			annotations: read
		},
		(args) =>
			result(async () => {
				await access(args.challengeId);
				const points = args.kilometres * (await factor(args.challengeId, args.fromDisciplineId));
				return {
					points: round(points),
					equivalentKm: round(points / (await factor(args.challengeId, args.toDisciplineId)))
				};
			})
	);
	server.registerTool(
		'progress_forecast',
		{
			description:
				'Estimate daily kilometres needed to beat the current best rival or reach a points goal. Assumes rivals add no points.',
			inputSchema: { ...target, disciplineId: id, goalPoints: z.number().positive().optional() },
			annotations: read
		},
		(args) =>
			result(async () => {
				const c = await access(args.challengeId);
				const multiplier = await factor(c.id, args.disciplineId);
				const rows = await standings(c.id);
				const current = rows.find((r) => r.id === userId)?.points ?? 0;
				const goal =
					args.goalPoints ?? round((rows.find((r) => r.id !== userId)?.points ?? 0) + 0.01);
				const days = Math.max(
					0,
					1 +
						(Date.parse(iso(c.endsAt)) -
							Math.max(Date.parse(iso(c.startsAt)), Date.parse(iso(new Date())))) /
							86400000
				);
				const needed = Math.max(0, round(goal - current));
				return {
					currentPoints: current,
					goalPoints: goal,
					remainingDaysIncludingToday: days,
					dailyKm: days ? Math.ceil((needed * 100) / multiplier / days) / 100 : null,
					assumption: 'UTC calendar days, no further points by rivals.'
				};
			})
	);
	if (!canWrite) return server;
	async function save(args: z.infer<typeof newEntry> & { challengeId: string }, entryId?: string) {
		const c = await access(args.challengeId);
		if (
			!canAddEntries(c) ||
			args.date < iso(c.startsAt) ||
			args.date > iso(c.endsAt) ||
			args.date > iso(new Date())
		)
			throw new InputError(
				'Check the activity date and entry deadline. Future activities are not allowed.'
			);
		await factor(c.id, args.disciplineId);
		const values = {
			date: new Date(args.date),
			amount: args.amount.toString(),
			disciplineId: args.disciplineId
		};
		const [saved] = entryId
			? await db
					.update(entry)
					.set(values)
					.where(owned(c.id, entryId))
					.returning({ entryId: entry.id })
			: await db
					.insert(entry)
					.values({ ...values, userId, challengeId: c.id })
					.returning({ entryId: entry.id });
		if (!saved) throw new InputError('Entry unavailable.');
		return { ...saved, date: args.date, kilometres: args.amount, disciplineId: args.disciplineId };
	}
	function owned(challengeId: string, entryId: string) {
		return and(eq(entry.id, entryId), eq(entry.challengeId, challengeId), eq(entry.userId, userId));
	}
	server.registerTool(
		'log_activity',
		{
			description: 'Add one activity. Amount is kilometres. Check history before retrying.',
			inputSchema: activity,
			annotations: { ...write, destructiveHint: false, idempotentHint: false }
		},
		(args) => result(() => save(args))
	);
	server.registerTool(
		'edit_activity',
		{
			description:
				'Replace my entry with complete corrected details in kilometres after confirming the change with me.',
			inputSchema: { ...activity, ...removal },
			annotations: write
		},
		(args) => result(() => save(args, args.entryId))
	);
	server.registerTool(
		'delete_activity',
		{
			description: 'Delete my specific entry only after confirming its details with me.',
			inputSchema: removal,
			annotations: write
		},
		(args) =>
			result(async () => {
				await access(args.challengeId);
				const [deleted] = await db
					.delete(entry)
					.where(owned(args.challengeId, args.entryId))
					.returning({ deletedEntryId: entry.id });
				if (!deleted) throw new InputError('Entry unavailable.');
				return deleted;
			})
	);
	return server;
}

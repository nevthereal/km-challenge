<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Table from '#lib/components/ui/table/index.ts';
	import { getLeaderboard } from '#lib/remote/challenges.remote.ts';
	import type { challenge } from '#lib/db/schema.ts';
	import { cn } from '#lib/utils.ts';
	import { Skeleton } from './ui/skeleton';

	let {
		currentChallenge,
		limit
	}: {
		currentChallenge: typeof challenge.$inferSelect & {
			clubId: string;
			id: string;
		};
		limit: number;
	} = $props();

	const leaderboard = $derived(getLeaderboard({ challengeId: currentChallenge.id, limit }));
</script>

<Table.Root
	class="max-md:[&_td:nth-child(2)]:wrap-anywhere max-md:[&_td:nth-child(2)]:whitespace-normal [&_tr>:nth-child(3)]:text-right max-md:[&_tr>:nth-child(n+4)]:hidden"
>
	<Table.Header>
		<Table.Row>
			<Table.Head>Rang</Table.Head>
			<Table.Head>Name</Table.Head>
			<Table.Head>Punkte</Table.Head>
			<Table.Head>Ges.</Table.Head>
			<Table.Head>Kat.</Table.Head>
			<Table.Head>Zuletzt aktiv</Table.Head>
		</Table.Row>
	</Table.Header>
	<svelte:boundary>
		<Table.Body>
			{@const rows = await leaderboard}
			{#each rows as competitor, idx (competitor.id)}
				<Table.Row
					class={cn(
						idx === 0 ? 'text-gold' : idx === 1 ? 'text-silver' : idx === 2 ? 'text-bronze' : ''
					)}
				>
					<Table.Cell>
						{idx + 1}
					</Table.Cell>
					<Table.Cell class="font-medium"
						><a
							class="flex items-center gap-1 font-bold hover:underline"
							href={resolve('/clubs/[clubId]/challenge/[challengeId]/members/[memberId]', {
								clubId: currentChallenge.clubId,
								challengeId: currentChallenge.id,
								memberId: competitor.id
							})}>{competitor.name}</a
						>
						<span class="text-muted-foreground mt-1 block text-xs md:hidden"
							>{competitor.gender} · {competitor.role} · {Intl.DateTimeFormat('de-CH').format(
								new Date(competitor.lastActivity)
							)}</span
						></Table.Cell
					>
					<Table.Cell>{competitor.score}</Table.Cell>
					<Table.Cell>{competitor.gender}</Table.Cell>
					<Table.Cell>{competitor.role}</Table.Cell>
					<Table.Cell
						>{Intl.DateTimeFormat('de', { dateStyle: 'medium' }).format(
							new Date(competitor.lastActivity)
						)}</Table.Cell
					>
				</Table.Row>
			{:else}
				<Table.Row>
					<Table.Cell colspan={6} class="text-center">
						<p class="text-destructive text-lg font-bold">Noch keine Einträge</p>
					</Table.Cell>
				</Table.Row>
			{/each}
		</Table.Body>

		{#snippet pending()}
			<Table.Body>
				{#each Array.from({ length: 4 }) as _, rowIndex (rowIndex)}
					<Table.Row>
						{#each Array.from({ length: 6 }) as _, cellIndex (cellIndex)}
							<Table.Cell class="text-center"><Skeleton class="h-4 w-full" /></Table.Cell>
						{/each}
					</Table.Row>
				{/each}
			</Table.Body>
		{/snippet}
	</svelte:boundary>
</Table.Root>

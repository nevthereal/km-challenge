<script lang="ts">
	import { resolve } from '$app/paths';
	import EntryForm from '#lib/components/EntryForm.svelte';
	import Leaderboard from '#lib/components/Leaderboard.svelte';
	import { page } from '$app/state';
	import { getChallengeOverview, getChallengePageContext } from '#lib/remote/challenges.remote.ts';
	import Badge from '#lib/components/ui/badge/badge.svelte';
	import { prettyDate } from '#lib/utils.ts';
	import { formatEntryNumber, formatEntryPoints } from '#lib/entry-format.ts';
	import EntryMetricsChart from '#lib/components/EntryMetricsChart.svelte';

	const clubId = $derived(page.params.clubId ?? '');
	const challengeId = $derived(page.params.challengeId ?? '');
	const challengePage = $derived(getChallengePageContext({ clubId, challengeId }));
	const challengeOverview = $derived(getChallengeOverview({ clubId, challengeId }));
	const challenge = $derived((await challengePage).challenge);
	const overview = $derived(await challengeOverview);
</script>

<main class="grow">
	<section class="bg-card mb-8 rounded-3xl border p-4 sm:p-7">
		<div
			class="mb-4 flex items-center justify-between gap-2 max-md:items-start max-md:portrait:flex-col"
		>
			<h1 class="h1">Rangliste</h1>
			<EntryForm {challenge} disciplines={challenge.disciplines} />
		</div>
		<Leaderboard currentChallenge={challenge} limit={challenge.members.length} />
	</section>
	<EntryMetricsChart
		title="Challenge Gesamtfortschritt (Kilometer, Punkte)"
		entries={challenge.entries ?? []}
	/>
	<section class="my-8">
		<h2 class="h2 mb-3">Auszeichnungen</h2>
		<div class="flex flex-col gap-3 md:flex-row">
			{#each overview.awards as award (award.title)}
				<div
					class="bg-card text-card-foreground hover:border-primary/50 flex-1 rounded-3xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
				>
					<div class="mb-2 flex items-center justify-between gap-2">
						<p class="text-foreground font-semibold">{award.title}</p>
					</div>
					<p class="text-muted-foreground text-sm">{award.subtitle}</p>
					<p class="mt-3 text-sm">
						<span class="text-muted-foreground">Sieger:in:</span>
						<span class="text-primary font-semibold">{award.winner}</span>
					</p>
					<p class="mt-1 text-sm">
						<span class="text-muted-foreground">Runner-up:</span>
						<span class="text-foreground font-medium">{award.runnerUp}</span>
					</p>
				</div>
			{/each}
		</div>
	</section>
	<section>
		<h2 class="h2 mb-2">Neuste Aktivitäten</h2>
		<ul class="space-y-2">
			{#each overview.lastActivities as activity (activity.id)}
				<li class="mx-2">
					<Badge class="mr-2 font-mono"
						>{Intl.DateTimeFormat('de', { dateStyle: 'short', timeStyle: 'short' }).format(
							activity.createdAt
						)}</Badge
					>
					<span class="font-medium"
						><a
							class="underline"
							href={resolve('/clubs/[clubId]/challenge/[challengeId]/members/[memberId]', {
								clubId,
								challengeId,
								memberId: activity.userId
							})}>{activity.user?.name ?? 'Unbekannter/Gelöschter Benutzer'}</a
						></span
					>
					{formatEntryNumber(activity.amount)}km
					{#if activity.discipline}
						({formatEntryPoints(activity.amount, activity.discipline.factor)}p)
					{/if}
					in {activity.discipline ? activity.discipline.name : 'gelöschte Disziplin'} am {prettyDate(
						activity.date
					)}
				</li>
			{:else}
				<p>Noch keine Aktivitäten</p>
			{/each}
		</ul>
	</section>
</main>

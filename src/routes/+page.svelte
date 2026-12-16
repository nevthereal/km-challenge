<script>
	import EntryForm from '#lib/components/EntryForm.svelte';
	import Leaderboard from '#lib/components/Leaderboard.svelte';
	import { getHomeDashboard } from '#lib/remote/challenges.remote.ts';

	import Button from '#lib/components/ui/button/button.svelte';
	import * as Card from '#lib/components/ui/card/index.ts';
	import { resolve } from '$app/paths';

	import { SquareArrowOutUpRight } from '@lucide/svelte';
	import { prettyDate } from '#lib/utils.ts';

	const homeDashboard = getHomeDashboard();
	const data = $derived(await homeDashboard);
</script>

{#if data.user}
	<div class="flex flex-col gap-8">
		<div>
			<p class="text-muted-foreground mb-2">Willkommen, {data.user.name}</p>
			<h1 class="h1">Aktive Challenges</h1>
		</div>
		{#each data.activeChallenges as currentChallenge (currentChallenge.id)}
			<div class="bg-card rounded-3xl border p-4 shadow-sm sm:p-7">
				<div class="mb-2 flex justify-between gap-4 max-md:flex-col">
					<a
						href={resolve(`clubs/${currentChallenge.clubId}/challenge/${currentChallenge.id}`)}
						class="hover:text-primary flex items-center gap-2"
					>
						<span class="w-fit text-2xl font-extrabold">
							{currentChallenge.name}
						</span>
						<SquareArrowOutUpRight />
					</a>
					<EntryForm challenge={currentChallenge} disciplines={currentChallenge.disciplines} />
				</div>
				<Leaderboard {currentChallenge} limit={5} />
				<Button
					variant="link"
					class="mt-2"
					href={resolve(`clubs/${currentChallenge.clubId}/challenge/${currentChallenge.id}`)}
					>Komplette Rangliste</Button
				>
			</div>
		{:else}
			<div class="mt-4 text-center">
				<h2 class="h2 mb-2">Keine aktiven Challenges</h2>
				<p>
					Du bist momentan in keinen aktiven Challenges. Zeige alle
					<a href={resolve('clubs')} class="link">Clubs und Challenges</a>
					hier an.
				</p>
			</div>
		{/each}

		{#if data.openForEntriesChallenges.length > 0}
			<div>
				<h2 class="mb-4 text-2xl font-bold">Offen für Einträge</h2>
				<div class="grid gap-4 md:grid-cols-3">
					{#each data.openForEntriesChallenges as openChallenge (openChallenge.id)}
						<a href={resolve(`clubs/${openChallenge.clubId}/challenge/${openChallenge.id}`)}>
							<Card.Root>
								<Card.Header>
									<Card.Title>{openChallenge.name}</Card.Title>
									<Card.Description
										>{prettyDate(new Date(openChallenge.startsAt))} - {prettyDate(
											new Date(openChallenge.endsAt)
										)}</Card.Description
									>
								</Card.Header>
								<Card.Footer>
									<p class="text-primary mt-4">
										{openChallenge.daysRemaining}
										{openChallenge.daysRemaining === 1 ? 'Tag' : 'Tage'} noch
									</p>
								</Card.Footer>
							</Card.Root>
						</a>
					{/each}
				</div>
			</div>
		{/if}
	</div>
{:else}
	<section
		class="bg-card relative isolate overflow-hidden rounded-4xl border px-6 pt-12 pb-48 sm:px-14 sm:pt-20 sm:pb-64"
	>
		<p class="font-heading text-primary text-xs font-bold tracking-[.2em] uppercase">
			Kilometer Challenge
		</p>
		<h1 class="mt-5 text-4xl font-black tracking-tight sm:text-7xl">Jeder Kilometer<br />zählt.</h1>
		<p class="text-muted-foreground mt-5 max-w-md sm:text-lg">
			Sammle Kilometer für deinen Club und verfolge deinen Platz in der Rangliste.
		</p>
		<div class="mt-7 flex flex-wrap gap-3">
			<Button size="lg" href={resolve('signin')}>Anmelden</Button><Button
				size="lg"
				variant="outline"
				href={resolve('clubs')}>Clubs</Button
			>
		</div>
		<svg
			aria-hidden="true"
			viewBox="0 0 1100 280"
			preserveAspectRatio="none"
			class="text-primary absolute inset-x-0 bottom-0 -z-10 h-44 w-full sm:h-64"
		>
			<path
				fill="currentColor"
				opacity=".09"
				d="M0 180 170 102 330 160 520 72 680 110 885 10 1100 130V280H0Z"
			/>
			<path
				fill="currentColor"
				opacity=".19"
				d="M0 204 245 125 430 198 695 85 770 110 1000 49 1100 100V280H0Z"
			/>
			<path fill="currentColor" d="M0 225Q220 135 400 216T810 173L1100 93V280H0Z" />
			<path
				stroke="var(--primary-foreground)"
				stroke-width="3"
				stroke-dasharray="9 7"
				fill="none"
				d="M180 280Q180 194 420 245T815 200L955 158"
			/>
			<circle cx="955" cy="158" r="8" fill="var(--primary-foreground)" />
		</svg>
	</section>
{/if}

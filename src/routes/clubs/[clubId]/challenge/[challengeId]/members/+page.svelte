<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getChallengeMembers } from '#lib/remote/challenges.remote.ts';

	const clubId = $derived(page.params.clubId ?? '');
	const challengeId = $derived(page.params.challengeId ?? '');
	const membersPage = $derived(getChallengeMembers({ clubId, challengeId }));
</script>

<svelte:boundary>
	{@const data = await membersPage}
	<main>
		<h1 class="h1 mb-4">Mitglieder</h1>
		<ul class="bg-card divide-y rounded-3xl border px-5">
			{#each data.members as member (member.id)}
				{@const { user } = member}
				{#if user}
					<li>
						<a
							class="font-heading hover:text-primary block py-4 font-semibold wrap-anywhere"
							href={resolve('/clubs/[clubId]/challenge/[challengeId]/members/[memberId]', {
								clubId,
								challengeId,
								memberId: user.id
							})}
						>
							{user.name}
							{#if data.admins.some((admin) => admin.userId === user.id)}
								<span class="bg-muted ml-2 rounded-full px-3 py-1 text-xs">Admin</span>
							{/if}
						</a>
					</li>
				{/if}
			{/each}
		</ul>
	</main>

	{#snippet pending()}
		<p class="text-muted-foreground font-mono italic">Mitglieder werden geladen...</p>
	{/snippet}
</svelte:boundary>

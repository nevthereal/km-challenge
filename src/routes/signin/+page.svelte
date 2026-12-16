<script lang="ts">
	import { page } from '$app/state';
	import { authClient } from '#lib/auth/client.ts';
	import { googleSignInOptions } from '#lib/auth/return-to.ts';
	import GoogleLogo from '#lib/components/GoogleLogo.svelte';

	import { Button } from '#lib/components/ui/button/index.ts';
	import { Spinner } from '#lib/components/ui/spinner/index.ts';

	let loading = $state(false);
</script>

<main
	class="bg-card mx-auto mt-10 max-w-md rounded-4xl border p-7 text-center shadow-sm sm:mt-24 sm:p-12"
>
	<h1 class="h2">Willkommen</h1>
	<p class="text-muted-foreground my-5">
		Melde dich an, um deine Challenges und Einträge zu sehen.
	</p>
	<Button
		class="w-full"
		variant="outline"
		size="lg"
		onclick={async () => {
			loading = true;
			await authClient.signIn.social(googleSignInOptions(page.url));
		}}
	>
		{#if loading}
			<Spinner />
		{:else}
			<GoogleLogo />
		{/if}
		Mit Google anmelden</Button
	>
</main>

<script lang="ts">
	import { page } from '$app/state';
	import { authClient } from '#lib/auth/client.ts';
	import { googleSignInOptions } from '#lib/auth/return-to.ts';
	import GoogleLogo from '#lib/components/GoogleLogo.svelte';

	import { Button } from '#lib/components/ui/button/index.ts';
	import { Spinner } from '#lib/components/ui/spinner/index.ts';

	let loading = $state(false);
</script>

<main class="flex h-[80vh] items-center justify-center">
	<Button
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

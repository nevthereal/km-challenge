<script lang="ts">
	import { page } from '$app/state';
	import { authClient } from '#lib/auth/client.ts';
	import { getLocalReturnTo } from '#lib/auth/return-to.ts';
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
			const returnTo = getLocalReturnTo(page.url.searchParams.get('redirect'), page.url.origin, '');
			const onboarding = new URL('/profile/edit', page.url.origin);
			if (returnTo) onboarding.searchParams.set('redirect', returnTo);
			await authClient.signIn.social({
				provider: 'google',
				callbackURL: returnTo || '/',
				newUserCallbackURL: onboarding.href
			});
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

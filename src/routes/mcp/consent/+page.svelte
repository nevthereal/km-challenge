<script lang="ts">
	import { page } from '$app/state';
	import { authClient } from '#lib/auth/client.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	let pending = $state(false);
	let failed = $state(false);
	const params = $derived(page.url.searchParams);
	async function decide(accept: boolean) {
		pending = true;
		try {
			const { data, error } = await authClient.oauth2.consent({ accept });
			if (error || !data?.url) throw new Error();
			window.location.assign(data.url);
		} catch {
			failed = true;
			pending = false;
		}
	}
</script>

<svelte:head
	><title>Zugriff erlauben · KM Challenge</title><meta
		name="referrer"
		content="no-referrer"
	/></svelte:head
>
<main class="mx-auto max-w-md space-y-5 px-5 py-16">
	<h1 class="text-2xl font-semibold">Zugriff erlauben?</h1>
	<p>
		Die Anwendung mit der Rücksprungadresse <strong class="break-all"
			>{params.get('redirect_uri')}</strong
		> möchte auf dein Konto zugreifen.
	</p>
	<ul class="list-disc space-y-2 pl-5">
		<li>Challenges, Aktivitäten, Ranglisten und Vereinsstatistiken lesen</li>
		{#if !params.has('scope') || params.get('scope')?.split(' ').includes('entries:write')}<li>
				Deine Aktivitäten erfassen, ändern und löschen
			</li>{/if}
		{#if !params.has('scope') || params.get('scope')?.split(' ').includes('offline_access')}<li>
				Auch nach dem Schliessen dieser Seite zugreifen
			</li>{/if}
	</ul>
	<p>
		Erlaube den Zugriff nur, wenn du die Verbindung selbst gestartet hast und der Anwendung
		vertraust.
	</p>
	{#if failed}<p role="alert">Verbindung fehlgeschlagen. Bitte starte die Anfrage erneut.</p>{/if}
	<div class="flex gap-3">
		<Button disabled={pending} variant="outline" onclick={() => decide(false)}>Ablehnen</Button
		><Button disabled={pending} onclick={() => decide(true)}>Erlauben</Button>
	</div>
</main>

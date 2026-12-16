<script lang="ts">
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
	import { Button, buttonVariants } from '#lib/components/ui/button/index.ts';
	import { getSessionState } from '#lib/remote/session.remote.ts';
	import { LogOut, User, MountainSnow } from '@lucide/svelte';
	import '../app.css';
	import { ModeWatcher } from 'mode-watcher';
	import { authClient } from '#lib/auth/client.ts';
	import { Toaster } from '#lib/components/ui/sonner/index.ts';
	import { resolve } from '$app/paths';
	import { dev } from '$app/env';

	let { children } = $props();

	const sessionState = getSessionState();
	const sessionData = $derived(await sessionState);
	const session = $derived(sessionData.session);
	const user = $derived(sessionData.user);

	async function signOut() {
		await authClient.signOut();
		location.reload();
	}
</script>

<Toaster />
<ModeWatcher defaultMode="system" />
{#if dev}
	<div class="bg-muted text-muted-foreground font-heading py-1 text-center text-xs">
		Entwicklungsmodus
	</div>
{/if}
<header class="bg-card border-b">
	<nav class="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
		<div class="flex items-center gap-4 sm:gap-9">
			<a
				href={resolve('/')}
				class="flex items-center gap-2 font-extrabold tracking-tight sm:text-xl"
				aria-label="KM Challenge – Start"
				><MountainSnow class="bg-primary text-primary-foreground size-9 rounded-full p-2" />
				<span>KM<span class="max-sm:hidden"> Challenge</span></span></a
			>
			<div class="flex">
				<a href={resolve('clubs')} class="hover:text-primary my-auto text-sm font-semibold">Clubs</a
				>
			</div>
		</div>
		{#if !session || !user}
			<Button href={resolve('signin')}>Anmelden</Button>
		{:else}
			<div class="flex gap-2">
				<DropdownMenu.Root>
					<DropdownMenu.Trigger
						aria-label="Profil öffnen"
						class={buttonVariants({ variant: 'default' })}
					>
						<User /><span class="max-md:hidden">
							{user.name}
						</span>
					</DropdownMenu.Trigger>
					<DropdownMenu.Content>
						<DropdownMenu.Group>
							<DropdownMenu.GroupHeading>Profil</DropdownMenu.GroupHeading>
							<DropdownMenu.Separator />
							<DropdownMenu.Item
								><a class="w-full" href={resolve('profile')}>Übersicht</a></DropdownMenu.Item
							>
							<DropdownMenu.Item
								><a class="w-full" href={resolve('profile/edit')}>Bearbeiten</a></DropdownMenu.Item
							>
							<Button class="m-2" variant="destructive" onclick={signOut}
								><LogOut /><span>Ausloggen</span></Button
							>
						</DropdownMenu.Group>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>
		{/if}
	</nav>
</header>
<div class="mx-auto max-w-6xl min-w-0 px-4 py-7 sm:px-8 sm:py-12">
	{@render children()}
</div>

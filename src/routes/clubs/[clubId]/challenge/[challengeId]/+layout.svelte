<script lang="ts">
	import DateRangePicker from '#lib/components/DateRangePicker.svelte';
	import { toUtcDateInputValue } from '#lib/date-input.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
	import * as Dialog from '#lib/components/ui/dialog/index.ts';
	import * as Field from '#lib/components/ui/field/index.ts';
	import Button, { buttonVariants } from '#lib/components/ui/button/button.svelte';
	import {
		deleteChallengeCommand,
		editChallengeForm,
		getChallengePageContext,
		joinChallengeCommand,
		leaveChallengeCommand
	} from '#lib/remote/challenges.remote.ts';
	import { ArrowLeft, DoorOpen, LogOut, Pencil, Trash2 } from '@lucide/svelte';
	import ClubAdmin from '#lib/components/ClubAdmin.svelte';
	import {
		cn,
		getDaysRemainingForEntry,
		isChallengeActive,
		canAddEntries,
		prettyDate
	} from '#lib/utils.ts';
	import Badge from '#lib/components/ui/badge/badge.svelte';
	import Input from '#lib/components/ui/input/input.svelte';

	let { children } = $props();

	const clubId = $derived(page.params.clubId ?? '');
	const challengeId = $derived(page.params.challengeId ?? '');
	const challengePage = $derived(getChallengePageContext({ clubId, challengeId }));
	const challengeEditForm = $derived(editChallengeForm.for(challengeId));

	let deleteDialogOpen = $state(false);
	let editDialogOpen = $state(false);
	let leaveDialogOpen = $state(false);
	let primedChallengeId = $state<string | null>(null);

	$effect(() => {
		if (challengePage.current && primedChallengeId !== challengePage.current.challenge.id) {
			challengeEditForm.fields.set({
				name: challengePage.current.challenge.name,
				startsAt: toUtcDateInputValue(challengePage.current.challenge.startsAt),
				endsAt: toUtcDateInputValue(challengePage.current.challenge.endsAt)
			});
			primedChallengeId = challengePage.current.challenge.id;
		}
	});

	const paths = $derived([
		{
			name: 'Übersicht',
			href: resolve('/clubs/[clubId]/challenge/[challengeId]', { clubId, challengeId })
		},
		{
			name: 'Disziplinen',
			href: resolve('/clubs/[clubId]/challenge/[challengeId]/disciplines', { clubId, challengeId })
		},
		{
			name: 'Mitglieder',
			href: resolve('/clubs/[clubId]/challenge/[challengeId]/members', { clubId, challengeId })
		},
		{
			name: 'Deine Aktivität',
			href: resolve('/clubs/[clubId]/challenge/[challengeId]/activity', { clubId, challengeId })
		}
	]);

	async function onEditSubmit(
		form: Parameters<Parameters<typeof editChallengeForm.enhance>[0]>[0]
	) {
		await form.submit();

		if ((challengeEditForm.fields.allIssues()?.length ?? 0) === 0) {
			editDialogOpen = false;
		}
	}

	async function onDeleteChallenge() {
		const result = await deleteChallengeCommand({ clubId, challengeId });

		await goto(resolve('/clubs/[clubId]', { clubId: result.clubId }));
	}

	async function onLeaveChallenge() {
		await leaveChallengeCommand({ clubId, challengeId });
	}

	async function onJoinChallenge() {
		await joinChallengeCommand({ clubId, challengeId });
	}
	const data = $derived(await challengePage);
	const { challenge, currentUserChallenge, clubAdmin: isAdmin } = $derived(data);
	const active = $derived(isChallengeActive(challenge));
	const daysRemaining = $derived(
		canAddEntries(challenge) ? getDaysRemainingForEntry(challenge) : 0
	);
</script>

<nav class="mb-4 flex gap-4">
	<a
		href={resolve('/clubs/[clubId]', { clubId: challenge.clubId })}
		class="text-muted-foreground flex items-center gap-2 text-xl font-bold"
		><ArrowLeft strokeWidth={3} /> Zum Club</a
	>
</nav>
<div class="flex items-center justify-between gap-4 max-md:flex-col max-md:items-start">
	<div>
		<h1 class="h1 mb-4">{challenge.name}</h1>
		<div class="flex flex-wrap items-center gap-3">
			<p class={cn(active && 'text-muted-foreground my-2')}>
				{prettyDate(challenge.startsAt)} - {prettyDate(challenge.endsAt)}
			</p>
			{#if daysRemaining > 0}
				<Badge variant="secondary">
					{daysRemaining}
					{daysRemaining === 1 ? 'Tag' : 'Tage'} offen
				</Badge>
			{/if}
		</div>
	</div>
	<div class="flex justify-between max-md:flex-col max-md:gap-4">
		<div class="flex flex-wrap items-center gap-2">
			<ClubAdmin {isAdmin}>
				<AlertDialog.Root bind:open={deleteDialogOpen}>
					<AlertDialog.Trigger class={cn(buttonVariants({ variant: 'destructive' }), 'my-auto')}>
						<Trash2 /><span class="max-md:sr-only">Challenge löschen</span>
					</AlertDialog.Trigger>
					<AlertDialog.Content>
						<AlertDialog.Header>
							<AlertDialog.Title>Challenge "{challenge.name}" löschen?</AlertDialog.Title>
							<AlertDialog.Description>
								Diese Aktion wird die Challenge mit allen Einträgen und Disziplinen löschen. Diese
								Aktion kann nicht rückgängig gemacht werden.
							</AlertDialog.Description>
						</AlertDialog.Header>
						<AlertDialog.Footer>
							<AlertDialog.Cancel>Abbrechen</AlertDialog.Cancel>
							<AlertDialog.Action
								class={buttonVariants({ variant: 'destructive' })}
								onclick={onDeleteChallenge}
							>
								Löschen
							</AlertDialog.Action>
						</AlertDialog.Footer>
					</AlertDialog.Content>
				</AlertDialog.Root>

				<Dialog.Root bind:open={editDialogOpen}>
					<Dialog.Trigger class={buttonVariants({ variant: 'secondary' })}
						><Pencil /> <span class="max-md:sr-only">Challenge bearbeiten</span></Dialog.Trigger
					>
					<Dialog.Content>
						<Dialog.Header>
							<Dialog.Title>Challenge bearbeiten</Dialog.Title>
						</Dialog.Header>
						<form {...challengeEditForm.enhance(onEditSubmit)} class="flex max-w-xl flex-col gap-4">
							<Field.Field>
								<Field.Label for="edit-challenge-name">Name</Field.Label>
								<Input id="edit-challenge-name" {...challengeEditForm.fields.name.as('text')} />
								{#each challengeEditForm.fields.name.issues() as issue, index (`edit-challenge-name-${index}-${issue.message}`)}
									<Field.Error>{issue.message}</Field.Error>
								{/each}
							</Field.Field>

							<Field.Field>
								<Field.Label for="edit-challenge-range">Zeitraum</Field.Label>
								<DateRangePicker
									id="edit-challenge-range"
									start={challengeEditForm.fields.startsAt}
									end={challengeEditForm.fields.endsAt}
								/>
								{#each challengeEditForm.fields.startsAt.issues() as issue, index (`edit-challenge-start-${index}-${issue.message}`)}
									<Field.Error>{issue.message}</Field.Error>
								{/each}
								{#each challengeEditForm.fields.endsAt.issues() as issue, index (`edit-challenge-end-${index}-${issue.message}`)}
									<Field.Error>{issue.message}</Field.Error>
								{/each}</Field.Field
							>

							<Button type="submit">Bearbeiten</Button>
						</form>
					</Dialog.Content>
				</Dialog.Root>
			</ClubAdmin>
			{#if currentUserChallenge}
				<AlertDialog.Root bind:open={leaveDialogOpen}>
					<AlertDialog.Trigger class={buttonVariants({ variant: 'outline' })}>
						<LogOut />Verlassen
					</AlertDialog.Trigger>
					<AlertDialog.Content>
						<AlertDialog.Header>
							<AlertDialog.Title>Challenge "{challenge.name}" verlassen?</AlertDialog.Title>
						</AlertDialog.Header>
						<AlertDialog.Footer>
							<AlertDialog.Cancel>Abbrechen</AlertDialog.Cancel>
							<AlertDialog.Action
								class={buttonVariants({ variant: 'destructive' })}
								onclick={onLeaveChallenge}
							>
								Verlassen
							</AlertDialog.Action>
						</AlertDialog.Footer>
					</AlertDialog.Content>
				</AlertDialog.Root>
			{:else}
				<Button onclick={onJoinChallenge}><DoorOpen />Beitreten</Button>
			{/if}
		</div>
	</div>
</div>

{#if !currentUserChallenge}
	<p class="text-muted-foreground">Du bist kein Mitglied dieser Challenge.</p>
{:else}
	<nav class="bg-muted my-6 rounded-3xl p-1">
		<ul class="grid grid-cols-2 text-center sm:flex sm:flex-wrap">
			{#each paths as path (path.href)}
				<!-- href was already resolved when constructing paths. -->
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<li>
					<a
						class={cn(
							'block rounded-full px-3 py-3 text-sm font-semibold',
							page.url.pathname === path.href && 'bg-card text-foreground shadow-sm'
						)}
						aria-current={page.url.pathname === path.href ? 'page' : undefined}
						href={path.href}>{path.name}</a
					>
				</li>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/each}
		</ul>
	</nav>
	<div class="mt-2 pt-2">
		{@render children()}
	</div>
{/if}

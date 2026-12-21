<script lang="ts">
	import { formatEntryNumber, formatEntryPoints } from '#lib/entry-format.ts';
	import { refreshAll } from '$app/navigation';
	import { entry as dbEntry, discipline as dbDiscipline } from '#lib/db/schema.ts';
	import { deleteEntryCommand } from '#lib/remote/challenges.remote.ts';
	import * as Card from '#lib/components/ui/card/index.ts';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
	import { buttonVariants } from './ui/button/button.svelte';
	import { Trash } from '@lucide/svelte';

	interface Props {
		entry: typeof dbEntry.$inferSelect;
		discipline: typeof dbDiscipline.$inferSelect | null;
		edit: boolean;
	}

	let { entry, discipline, edit }: Props = $props();

	let open = $state(false);

	async function onDelete() {
		await deleteEntryCommand({
			challengeId: entry.challengeId,
			entryId: entry.id
		});

		await refreshAll();

		open = false;
	}
</script>

<Card.Root>
	<Card.Header>
		<Card.Title
			>{discipline?.name ?? 'Aktivität'} am {Intl.DateTimeFormat('de', {
				dateStyle: 'medium'
			}).format(entry.date)}</Card.Title
		>
	</Card.Header>
	<Card.Content class="flex items-center justify-between gap-3">
		<p>
			{formatEntryPoints(entry.amount, discipline?.factor ?? '1')} Punkte
			<span class="text-muted-foreground font-mono">({formatEntryNumber(entry.amount)}km)</span>
		</p>
		{#if edit}
			{@render deleteDialog()}
		{/if}
	</Card.Content>
</Card.Root>

{#snippet deleteDialog()}
	<AlertDialog.Root bind:open>
		<AlertDialog.Trigger
			aria-label="Eintrag löschen"
			class={buttonVariants({ variant: 'destructive', size: 'icon' })}
		>
			<Trash />
		</AlertDialog.Trigger>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Eintrag löschen?</AlertDialog.Title>
				<AlertDialog.Description
					>Diese Aktion kann nicht rückgängig gemacht werden.</AlertDialog.Description
				>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel>Abbrechen</AlertDialog.Cancel>
				<AlertDialog.Action class={buttonVariants({ variant: 'destructive' })} onclick={onDelete}
					>Löschen</AlertDialog.Action
				>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
{/snippet}

<script lang="ts">
	import FormSelect from '#lib/components/FormSelect.svelte';
	import DatePicker from '#lib/components/DatePicker.svelte';
	import { getEntryDefaultDate, toUtcDateInputValue } from '#lib/date-input.ts';
	import { PlusCircle } from '@lucide/svelte';
	import { createEntryForm } from '#lib/remote/challenges.remote.ts';
	import { challenge as challengeTable, discipline as disciplineTable } from '#lib/db/schema.ts';
	import { Button, buttonVariants } from './ui/button';
	import * as Dialog from './ui/dialog';
	import * as Field from './ui/field';
	import { Input } from './ui/input';
	import { canAddEntries, cn } from '#lib/utils.ts';

	type ChallengeLike = typeof challengeTable.$inferSelect & {
		members?: unknown[];
	};

	interface Props {
		disciplines: Array<typeof disciplineTable.$inferSelect>;
		challenge: ChallengeLike;
		classNames?: string;
	}

	let { disciplines, challenge, classNames }: Props = $props();

	let dialogOpen = $state(false);
	let primedChallengeId = $state<string | null>(null);

	const entryForm = $derived(createEntryForm.for(challenge.id));

	function resetDefaults() {
		entryForm.fields.challengeId.set(challenge.id);
		entryForm.fields.disciplineId.set(disciplines[0]?.id ?? '');
		entryForm.fields.date.set(getEntryDefaultDate(challenge.startsAt, challenge.endsAt));
	}

	$effect(() => {
		if (primedChallengeId !== challenge.id) {
			resetDefaults();
			primedChallengeId = challenge.id;
		}
	});

	const active = $derived(canAddEntries(challenge));
	async function onsubmit(form: Parameters<Parameters<typeof createEntryForm.enhance>[0]>[0]) {
		await form.submit();

		if ((entryForm.fields.allIssues()?.length ?? 0) === 0) {
			dialogOpen = false;
			form.element.reset();
			resetDefaults();
		}
	}
</script>

<Dialog.Root bind:open={dialogOpen}>
	<Dialog.Trigger
		disabled={!active}
		class={cn(
			buttonVariants({ variant: active ? 'default' : 'secondary' }),
			'disabled:cursor-not-allowed max-md:my-auto',
			classNames
		)}
	>
		<PlusCircle />
		{active ? 'Neuer Eintrag' : 'Challenge Inaktiv'}
	</Dialog.Trigger>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title class="h2">Neuer Eintrag</Dialog.Title>
		</Dialog.Header>

		<form {...entryForm.enhance(onsubmit)} class="space-y-4 text-left">
			<input {...entryForm.fields.challengeId.as('hidden', challenge.id)} />

			<p class="text-muted-foreground text-sm text-balance max-md:text-center">
				Bitte Kilometer roh eintragen, die Punkte werden später verrechnet.
			</p>

			<div class="flex gap-4 max-sm:flex-col">
				<Field.Field class="w-full sm:w-32">
					<Field.Label for="entry-amount-{challenge.id}">Kilometer</Field.Label>
					<Input
						id="entry-amount-{challenge.id}"
						step="0.01"
						{...entryForm.fields.amount.as('number')}
					/>
					{#each entryForm.fields.amount.issues() as issue, index (`entry-amount-${challenge.id}-${index}-${issue.message}`)}
						<Field.Error>{issue.message}</Field.Error>
					{/each}
				</Field.Field>

				<Field.Field class="min-w-0 flex-1">
					<Field.Label for="entry-discipline-{challenge.id}">Disziplin</Field.Label>
					<FormSelect
						id="entry-discipline-{challenge.id}"
						field={entryForm.fields.disciplineId}
						options={disciplines.map((d) => ({ value: d.id, label: `${d.name} (x${d.factor})` }))}
						placeholder="Disziplin wählen"
					/>
					{#each entryForm.fields.disciplineId.issues() as issue, index (`entry-discipline-${challenge.id}-${index}-${issue.message}`)}
						<Field.Error>{issue.message}</Field.Error>
					{/each}
				</Field.Field>
			</div>

			<Field.Field>
				<Field.Label for="entry-date-{challenge.id}">Datum der Aktivität</Field.Label>
				<DatePicker
					id="entry-date-{challenge.id}"
					min={toUtcDateInputValue(challenge.startsAt)}
					max={toUtcDateInputValue(challenge.endsAt)}
					field={entryForm.fields.date}
				/>
				{#each entryForm.fields.date.issues() as issue, index (`entry-date-${challenge.id}-${index}-${issue.message}`)}
					<Field.Error>{issue.message}</Field.Error>
				{/each}
			</Field.Field>

			<Button type="submit" disabled={disciplines.length === 0}>Hinzufügen</Button>
		</form>
	</Dialog.Content>
</Dialog.Root>

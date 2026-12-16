<script lang="ts">
	import { MinusCircle, PlusCircle } from '@lucide/svelte';
	import { addDisciplinesForm } from '#lib/remote/challenges.remote.ts';
	import { Button, buttonVariants } from './ui/button';
	import * as Field from './ui/field';
	import { Input } from './ui/input';
	import * as Sheet from './ui/sheet';

	let { challengeId }: { challengeId: string; clubId: string } = $props();

	let sheetOpen = $state(false);
	let primedChallengeId = $state<string | null>(null);

	const disciplineForm = $derived(addDisciplinesForm.for(challengeId));

	function resetDefaults() {
		disciplineForm.fields.set({
			discipline: [
				{
					name: '',
					multiplier: 1
				}
			]
		});
	}

	$effect(() => {
		if (primedChallengeId !== challengeId) {
			resetDefaults();
			primedChallengeId = challengeId;
		}
	});

	const disciplines = $derived(disciplineForm.fields.discipline.value() ?? []);

	async function onsubmit(form: Parameters<Parameters<typeof addDisciplinesForm.enhance>[0]>[0]) {
		if (await form.submit()) {
			sheetOpen = false;
			form.element.reset();
			resetDefaults();
		}
	}
</script>

<Sheet.Root bind:open={sheetOpen}>
	<Sheet.Trigger class={buttonVariants({ variant: 'outline', class: 'mt-2' })}
		>Disziplin hinzufügen
	</Sheet.Trigger>
	<Sheet.Content>
		<Sheet.Header>
			<Sheet.Title>Disziplin hinzufügen</Sheet.Title>
		</Sheet.Header>

		<form {...disciplineForm.enhance(onsubmit)} class="space-y-4 px-6 pb-6">
			{#each disciplines as _, i (i)}
				<div class="flex items-end gap-4">
					<div class="grid min-w-0 flex-1 gap-4 md:grid-cols-2">
						<Field.Field>
							<Field.Label for="discipline-name-{challengeId}-{i}">Name</Field.Label>
							<Input
								id="discipline-name-{challengeId}-{i}"
								{...disciplineForm.fields.discipline[i].name.as('text')}
							/>
							{#each disciplineForm.fields.discipline[i].name.issues() as issue, index (`discipline-name-${challengeId}-${i}-${index}-${issue.message}`)}
								<Field.Error>{issue.message}</Field.Error>
							{/each}
						</Field.Field>

						<Field.Field>
							<Field.Label for="discipline-multiplier-{challengeId}-{i}">Multiplikator</Field.Label>
							<Input
								id="discipline-multiplier-{challengeId}-{i}"
								step="0.1"
								{...disciplineForm.fields.discipline[i].multiplier.as('number')}
							/>
							{#each disciplineForm.fields.discipline[i].multiplier.issues() as issue, index (`discipline-multiplier-${challengeId}-${i}-${index}-${issue.message}`)}
								<Field.Error>{issue.message}</Field.Error>
							{/each}
						</Field.Field>
					</div>

					<Button
						type="button"
						variant="destructive"
						aria-label="Disziplin entfernen"
						onclick={() => {
							disciplineForm.fields.discipline.set(disciplines.filter((_, index) => index !== i));
						}}
					>
						<MinusCircle />
					</Button>
				</div>
			{/each}

			{#each disciplineForm.fields.discipline.issues() as issue, index (index)}
				<Field.Error>{issue.message}</Field.Error>
			{/each}
			{#if disciplines.length === 0}
				<p role="status" class="text-muted-foreground text-sm">
					Füge mindestens eine Disziplin hinzu.
				</p>
			{/if}

			<div class="flex flex-wrap gap-3">
				<Button
					type="button"
					variant="outline"
					onclick={() => {
						disciplineForm.fields.discipline.set([...disciplines, { multiplier: 1, name: '' }]);
					}}
				>
					<PlusCircle /> Eine mehr
				</Button>
				<Button type="submit" disabled={disciplines.length === 0 || disciplineForm.pending > 0}>
					Speichern
				</Button>
			</div>
		</form>
	</Sheet.Content>
</Sheet.Root>

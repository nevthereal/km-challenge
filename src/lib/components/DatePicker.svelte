<script lang="ts">
	import type { RemoteFormField } from '$app/server';
	import { parseDate } from '@internationalized/date';
	import { CalendarDays } from '@lucide/svelte';
	import { Calendar } from './ui/calendar';
	import * as Popover from './ui/popover';
	import { buttonVariants } from './ui/button';

	let {
		id,
		field,
		min,
		max
	}: {
		id: string;
		field: RemoteFormField<string>;
		min?: string;
		max?: string;
	} = $props();

	let open = $state(false);
	const date = $derived(field.value());
	const selected = $derived(date ? parseDate(date) : undefined);
	const format = new Intl.DateTimeFormat('de-CH', { dateStyle: 'medium', timeZone: 'UTC' });
</script>

<input {...field.as('hidden', date ?? '')} />
<Popover.Root bind:open>
	<Popover.Trigger
		{id}
		type="button"
		class={buttonVariants({ variant: 'outline', class: 'h-11 w-full justify-start gap-2 px-4' })}
	>
		<CalendarDays />{selected ? format.format(selected.toDate('UTC')) : 'Datum wählen'}
	</Popover.Trigger>
	<Popover.Content
		align="start"
		collisionPadding={8}
		class="max-h-(--bits-popover-content-available-height) w-auto overflow-auto p-0"
	>
		<Calendar
			type="single"
			locale="de-CH"
			weekStartsOn={1}
			captionLayout="dropdown"
			initialFocus
			preventDeselect
			class="[--cell-size:min(10vw,2.5rem)]"
			value={selected}
			minValue={min ? parseDate(min) : undefined}
			maxValue={max ? parseDate(max) : undefined}
			onValueChange={(day) => {
				if (day) {
					field.set(day.toString());
					open = false;
				}
			}}
		/>
	</Popover.Content>
</Popover.Root>

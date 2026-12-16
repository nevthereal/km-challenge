<script lang="ts">
	import type { RemoteFormField } from '$app/server';
	import { parseDate } from '@internationalized/date';
	import { CalendarDays } from '@lucide/svelte';
	import { RangeCalendar } from './ui/range-calendar';
	import * as Popover from './ui/popover';
	import { buttonVariants } from './ui/button';

	let {
		id,
		start,
		end
	}: { id: string; start: RemoteFormField<string>; end: RemoteFormField<string> } = $props();
	let open = $state(false);
	const from = $derived(start.value() || '');
	const to = $derived(end.value() || '');
	const range = $derived({
		start: from ? parseDate(from) : undefined,
		end: to ? parseDate(to) : undefined
	});
	const format = new Intl.DateTimeFormat('de-CH', { dateStyle: 'medium', timeZone: 'UTC' });
</script>

<input {...start.as('hidden', from)} />
<input {...end.as('hidden', to)} />
<Popover.Root bind:open>
	<Popover.Trigger
		{id}
		type="button"
		class={buttonVariants({
			variant: 'outline',
			class: 'h-auto min-h-11 w-full justify-start gap-2 whitespace-normal'
		})}
	>
		<CalendarDays />
		{#if range.start}
			{format.format(range.start.toDate('UTC'))} – {range.end
				? format.format(range.end.toDate('UTC'))
				: 'Ende wählen'}
		{:else}
			Start und Ende wählen
		{/if}
	</Popover.Trigger>
	<Popover.Content
		align="start"
		collisionPadding={8}
		class="max-h-(--bits-popover-content-available-height) w-auto overflow-auto p-0"
	>
		<RangeCalendar
			locale="de-CH"
			weekStartsOn={1}
			captionLayout="dropdown"
			class="[--cell-size:min(10vw,2.5rem)]"
			value={range}
			onValueChange={(next) => {
				start.set(next.start?.toString() ?? '');
				end.set(next.end?.toString() ?? '');
				if (next.start && next.end) open = false;
			}}
		/>
	</Popover.Content>
</Popover.Root>

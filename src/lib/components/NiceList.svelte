<script module lang="ts">
	export type ListItems = {
		name: string;
		content: string;
	}[];
</script>

<script lang="ts">
	interface Props {
		listItems: ListItems;
		className?: string;
	}

	let { listItems, className }: Props = $props();
</script>

<ul class={['bg-card mt-4 divide-y rounded-3xl border px-5', className]}>
	{#each listItems as item (item.name)}
		<li class="flex flex-col gap-1 py-4 sm:flex-row sm:justify-between sm:gap-4">
			<span class="text-muted-foreground font-medium">{item.name}:</span>
			<span class="font-medium wrap-anywhere">{item.content}</span>
		</li>
	{/each}
</ul>

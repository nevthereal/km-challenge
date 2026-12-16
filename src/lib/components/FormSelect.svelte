<script lang="ts" generics="T extends string">
	import * as Select from './ui/select';

	let {
		id,
		field,
		options,
		placeholder
	}: {
		id: string;
		field: {
			value: () => T | undefined;
			set: (value: NoInfer<T>) => void;
			as(type: 'select'): { name: string };
			issues(): unknown[] | undefined;
		};
		options: { value: NoInfer<T>; label: string }[];
		placeholder: string;
	} = $props();
	const selected = $derived(options.find((option) => option.value === field.value()));
</script>

<Select.Root
	type="single"
	name={field.as('select').name}
	value={selected?.value ?? ''}
	disabled={!options.length}
	onValueChange={(value) => {
		const option = options.find((item) => item.value === value);
		if (option) field.set(option.value);
	}}
>
	<Select.Trigger
		{id}
		class="w-full min-w-0 max-sm:min-h-11"
		aria-invalid={!!field.issues()?.length}
	>
		<span class="truncate">{selected?.label ?? placeholder}</span>
	</Select.Trigger>
	<Select.Content class="w-(--bits-select-anchor-width) max-w-[calc(100vw-2rem)]">
		{#each options as option (option.value)}
			<Select.Item {...option}
				><span class="wrap-anywhere whitespace-normal">{option.label}</span></Select.Item
			>
		{/each}
	</Select.Content>
</Select.Root>

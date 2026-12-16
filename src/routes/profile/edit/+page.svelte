<script lang="ts">
	import FormSelect from '#lib/components/FormSelect.svelte';
	import * as Field from '#lib/components/ui/field/index.ts';
	import { Input } from '#lib/components/ui/input//index.ts';
	import { gender, roles } from '#lib/db/schema.ts';
	import { Button } from '#lib/components/ui/button//index.ts';
	import { getProfile, updateProfile } from '#lib/remote/profile.remote.ts';

	type RoleValue = (typeof roles.enumValues)[number];
	type GenderValue = (typeof gender.enumValues)[number];

	const profile = getProfile();
	const profileData = await profile;
	updateProfile.fields.set({
		username: profileData.user.name,
		role: (profileData.user.role ?? 'Coach') as RoleValue,
		gender: (profileData.user.gender ?? 'M') as GenderValue
	});
</script>

<h1 class="h1">Profil bearbeiten</h1>

<form {...updateProfile} class="max-w-sm space-y-4">
	<Field.Field>
		<Field.Label for="username">Username</Field.Label>
		<Input id="username" {...updateProfile.fields.username.as('text')} />
		{#each updateProfile.fields.username.issues() as issue, index (`profile-username-${index}-${issue.message}`)}
			<Field.Error>{issue.message}</Field.Error>
		{/each}
	</Field.Field>

	<Field.Field>
		<Field.Label for="role">Kategorie</Field.Label>
		<FormSelect
			id="role"
			field={updateProfile.fields.role}
			options={roles.enumValues.map((value) => ({ value, label: value }) as const)}
			placeholder="Kategorie wählen"
		/>
		{#each updateProfile.fields.role.issues() as issue, index (`profile-role-${index}-${issue.message}`)}
			<Field.Error>{issue.message}</Field.Error>
		{/each}
	</Field.Field>

	<Field.Field>
		<Field.Label for="gender">Geschlecht</Field.Label>
		<FormSelect
			id="gender"
			field={updateProfile.fields.gender}
			options={gender.enumValues.map((value) => ({ value, label: value }) as const)}
			placeholder="Geschlecht wählen"
		/>
		{#each updateProfile.fields.gender.issues() as issue, index (`profile-gender-${index}-${issue.message}`)}
			<Field.Error>{issue.message}</Field.Error>
		{/each}
	</Field.Field>

	<Button type="submit">Abschicken</Button>
</form>

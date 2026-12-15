import { generateCode, generateNumber } from '@nevthereal/random-utils';
import {
	pgTableCreator,
	text,
	timestamp,
	boolean,
	integer,
	jsonb,
	pgEnum,
	numeric,
	date,
	index
} from 'drizzle-orm/pg-core';

// Keep the existing database column names with Drizzle's table-level casing API.
const pgTable = pgTableCreator((name) => name, 'snake_case');

export const challenge = pgTable(
	'challenge',
	{
		id: text()
			.primaryKey()
			.$defaultFn(() => generateCode(6)),
		name: text().notNull(),
		startsAt: timestamp().notNull(),
		endsAt: timestamp().notNull(),
		clubId: text()
			.references(() => club.id, { onDelete: 'cascade' })
			.notNull()
	},
	(table) => [
		index('club_id_idx').on(table.clubId),
		index('date_range_idx').on(table.startsAt, table.endsAt)
	]
);

export const discipline = pgTable(
	'discipline',
	{
		id: text()
			.primaryKey()
			.$defaultFn(() => generateCode(10)),
		name: text().notNull(),
		factor: numeric({ scale: 1 }).notNull(),
		challengeId: text()
			.references(() => challenge.id, { onDelete: 'cascade' })
			.notNull()
	},
	(table) => [index('discipline_challenge_id_idx').on(table.challengeId)]
);

export const roles = pgEnum('role', ['Coach', 'U15', 'U17', 'U19']);
export const gender = pgEnum('gender', ['M', 'F']);

export const entry = pgTable(
	'entry',
	{
		id: text()
			.primaryKey()
			.$defaultFn(() => generateCode(16)),
		disciplineId: text().references(() => discipline.id, { onDelete: 'set null' }),
		challengeId: text()
			.references(() => challenge.id, { onDelete: 'cascade' })
			.notNull(),
		userId: text()
			.references(() => user.id, { onDelete: 'cascade' })
			.notNull(),
		date: date({ mode: 'date' }).notNull(),
		amount: numeric({ scale: 2 }).notNull(),
		createdAt: timestamp()
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => [
		index('entry_discipline_id_idx').on(table.disciplineId),
		index('entry_challenge_id_idx').on(table.challengeId),
		index('entry_user_id_idx').on(table.userId),
		index('entry_date_idx').on(table.date)
	]
);

export const user = pgTable(
	'user',
	{
		id: text().primaryKey(),
		name: text().notNull(),
		email: text().notNull().unique(),
		emailVerified: boolean().notNull(),
		image: text(),
		createdAt: timestamp().notNull(),
		updatedAt: timestamp().notNull(),
		role: roles(),
		gender: gender(),
		admin: boolean().default(false)
	},
	(table) => [index('user_email_idx').on(table.email)]
);

export const session = pgTable(
	'session',
	{
		id: text().primaryKey(),
		expiresAt: timestamp().notNull(),
		token: text().notNull().unique(),
		createdAt: timestamp().notNull(),
		updatedAt: timestamp().notNull(),
		ipAddress: text(),
		userAgent: text(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' })
	},
	(table) => [
		index('session_user_id_idx').on(table.userId),
		index('session_token_idx').on(table.token)
	]
);

export const account = pgTable(
	'account',
	{
		id: text().primaryKey(),
		accountId: text().notNull(),
		providerId: text().notNull(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		accessToken: text(),
		refreshToken: text(),
		idToken: text(),
		accessTokenExpiresAt: timestamp(),
		refreshTokenExpiresAt: timestamp(),
		scope: text(),
		password: text(),
		createdAt: timestamp().notNull(),
		updatedAt: timestamp().notNull()
	},
	(table) => [index('account_user_id_idx').on(table.userId)]
);

export const verification = pgTable(
	'verification',
	{
		id: text().primaryKey(),
		identifier: text().notNull(),
		value: text().notNull(),
		expiresAt: timestamp().notNull(),
		createdAt: timestamp(),
		updatedAt: timestamp()
	},
	(table) => [
		index('verification_identifier_idx').on(table.identifier),
		index('verification_value_idx').on(table.value)
	]
);

export const inviteCode = pgTable('invite_code', {
	code: text()
		.primaryKey()
		.$defaultFn(() => generateNumber(6)),
	clubId: text()
		.notNull()
		.references(() => club.id, { onDelete: 'cascade' })
});

export const club = pgTable('club', {
	id: text()
		.primaryKey()
		.$defaultFn(() => generateCode(6)),
	name: text().notNull()
});

export const clubAdmin = pgTable(
	'club_admin',
	{
		id: text()
			.notNull()
			.primaryKey()
			.$defaultFn(() => generateCode(20)),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		clubId: text()
			.notNull()
			.references(() => club.id, { onDelete: 'cascade' }),
		grantedAt: timestamp().defaultNow()
	},
	(table) => [
		index('club_admin_user_id_idx').on(table.userId),
		index('club_admin_club_id_idx').on(table.clubId)
	]
);

export const clubMember = pgTable(
	'club_member',
	{
		id: text()
			.notNull()
			.primaryKey()
			.$defaultFn(() => generateCode(20)),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		clubId: text()
			.notNull()
			.references(() => club.id, { onDelete: 'cascade' }),
		joinedAt: timestamp().defaultNow()
	},
	(table) => [
		index('club_member_user_id_idx').on(table.userId),
		index('club_member_club_id_idx').on(table.clubId)
	]
);

export const challengeMember = pgTable(
	'challenge_member',
	{
		id: text()
			.notNull()
			.primaryKey()
			.$defaultFn(() => generateCode(20)),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		challengeId: text()
			.notNull()
			.references(() => challenge.id, { onDelete: 'cascade' }),
		joinedAt: timestamp().defaultNow()
	},
	(table) => [
		index('challenge_member_user_id_idx').on(table.userId),
		index('challenge_member_challenge_id_idx').on(table.challengeId)
	]
);
export const jwks = pgTable('jwks', {
	id: text().primaryKey(),
	publicKey: text().notNull(),
	privateKey: text().notNull(),
	createdAt: timestamp().notNull(),
	expiresAt: timestamp(),
	alg: text(),
	crv: text()
});
export const oauthClient = pgTable('oauth_client', {
	id: text().primaryKey(),
	clientId: text().notNull().unique(),
	clientSecret: text(),
	clientDiscoveryId: text(),
	disabled: boolean(),
	skipConsent: boolean(),
	enableEndSession: boolean(),
	subjectType: text(),
	scopes: text().array(),
	clientCredentialsScopes: text().array(),
	userId: text().references(() => user.id, { onDelete: 'cascade' }),
	createdAt: timestamp(),
	updatedAt: timestamp(),
	name: text(),
	uri: text(),
	icon: text(),
	contacts: text().array(),
	tos: text(),
	policy: text(),
	softwareId: text(),
	softwareVersion: text(),
	softwareStatement: text(),
	redirectUris: text().array().notNull(),
	postLogoutRedirectUris: text().array(),
	backchannelLogoutUri: text(),
	backchannelLogoutSessionRequired: boolean(),
	tokenEndpointAuthMethod: text(),
	applicationType: text(),
	jwks: text(),
	jwksUri: text(),
	grantTypes: text().array(),
	responseTypes: text().array(),
	requirePKCE: boolean(),
	dpopBoundAccessTokens: boolean(),
	referenceId: text(),
	metadata: jsonb()
});
export const oauthResource = pgTable('oauth_resource', {
	id: text().primaryKey(),
	identifier: text().notNull().unique(),
	name: text().notNull(),
	accessTokenTtl: integer(),
	refreshTokenTtl: integer(),
	signingAlgorithm: text(),
	signingKeyId: text(),
	allowedScopes: text().array(),
	customClaims: jsonb(),
	dpopBoundAccessTokensRequired: boolean(),
	disabled: boolean(),
	createdAt: timestamp(),
	updatedAt: timestamp(),
	policyVersion: integer(),
	metadata: jsonb()
});
export const oauthClientResource = pgTable('oauth_client_resource', {
	id: text().primaryKey(),
	clientId: text()
		.notNull()
		.references(() => oauthClient.clientId, { onDelete: 'cascade' }),
	resourceId: text()
		.notNull()
		.references(() => oauthResource.identifier, { onDelete: 'cascade' }),
	metadata: jsonb(),
	createdAt: timestamp()
});
export const oauthRefreshToken = pgTable('oauth_refresh_token', {
	id: text().primaryKey(),
	token: text().notNull().unique(),
	clientId: text()
		.notNull()
		.references(() => oauthClient.clientId, { onDelete: 'cascade' }),
	sessionId: text().references(() => session.id, { onDelete: 'set null' }),
	userId: text()
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	referenceId: text(),
	authorizationCodeId: text(),
	resources: text().array(),
	requestedUserInfoClaims: text().array(),
	expiresAt: timestamp().notNull(),
	createdAt: timestamp().notNull(),
	revoked: timestamp(),
	rotatedAt: timestamp(),
	rotationReplayResponse: text(),
	rotationReplayExpiresAt: timestamp(),
	authTime: timestamp(),
	confirmation: jsonb(),
	scopes: text().array().notNull()
});
export const oauthAccessToken = pgTable('oauth_access_token', {
	id: text().primaryKey(),
	token: text().notNull().unique(),
	clientId: text()
		.notNull()
		.references(() => oauthClient.clientId, { onDelete: 'cascade' }),
	sessionId: text().references(() => session.id, { onDelete: 'set null' }),
	userId: text().references(() => user.id, { onDelete: 'cascade' }),
	referenceId: text(),
	authorizationCodeId: text(),
	resources: text().array(),
	requestedUserInfoClaims: text().array(),
	refreshId: text().references(() => oauthRefreshToken.id, { onDelete: 'cascade' }),
	expiresAt: timestamp().notNull(),
	createdAt: timestamp().notNull(),
	revoked: timestamp(),
	confirmation: jsonb(),
	scopes: text().array().notNull()
});
export const oauthConsent = pgTable('oauth_consent', {
	id: text().primaryKey(),
	clientId: text()
		.notNull()
		.references(() => oauthClient.clientId, { onDelete: 'cascade' }),
	userId: text().references(() => user.id, { onDelete: 'cascade' }),
	referenceId: text(),
	resources: text().array(),
	requestedUserInfoClaims: text().array(),
	scopes: text().array().notNull(),
	createdAt: timestamp().notNull(),
	updatedAt: timestamp().notNull()
});
export const oauthClientAssertion = pgTable('oauth_client_assertion', {
	id: text().primaryKey(),
	expiresAt: timestamp().notNull()
});

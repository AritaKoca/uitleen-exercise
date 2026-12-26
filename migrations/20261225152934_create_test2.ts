import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
	await knex.schema.alterTable("tools", function (table) {
		table
			.increments("categoryId")
			.references("id")
			.inTable("category")
			.nullable();
	});
}

export async function down(knex: Knex): Promise<void> {
	await knex.schema.alterTable("tools", function (table) {
		table.dropColumn("categoryId");
	});
}

import { knex, type Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
	await knex.schema.createTable("roles", function (table) {
		table.increments("id");
		table.string("name").unique().notNullable();
	});
}

export async function down(knex: Knex): Promise<void> {}

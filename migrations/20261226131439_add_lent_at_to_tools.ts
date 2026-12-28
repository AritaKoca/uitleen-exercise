import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
	knex.schema.createTable("tools", function (table) {
		table.increments("id");
		table.integer("toolsId");
	});
}

export async function down(knex: Knex): Promise<void> {
	knex.schema.dropTable("tools");
}

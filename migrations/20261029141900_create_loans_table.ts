import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
	await knex.schema.createTable("loans", function (table) {
		table.increments();
		table.increments("id");
		table
			.integer("toolId")
			.references("id")
			.inTable("tools")
			.unsigned() // not a - number
			.onDelete("CASCADE"); //if one tool is deleted, all the info abt that tool like the lent at, student id ect is deleted too
		table.integer("studentId").references("id").inTable("students"); // references("students.id") is also correct
		table.string("lentAt").notNullable();
		table.string("returnedAt").nullable();
		// + .unsigned: cant be a - number and .string("returnedAt", 100): the maximum intended length of the text is 100 characters
	});
}

export async function down(knex: Knex): Promise<void> {
	await knex.schema.dropTable("loans");
}

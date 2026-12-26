import express, { Request, Response } from "express";
import knex from "knex";
import knexfile from "./knexfile.js";

const db = knex(knexfile);

const app = express();
const port = 3000;

// parse JSON request bodies into req.body
app.use(express.json());

// serve the frontend (index.html, script.js, ...) from the public folder
app.use(express.static("public"));

// GET all tools. lentToStudentId is null when the tool is available.
app.get("/api/tools", (req: Request, res: Response) => {
	db.select("*")
		.table("tools")
		.then((data) => {
			res.send(data);
		})
		.catch((e) => {
			console.error(e);
			res.status(500).send({ error: "Something went wrong" });
		});
});

// POST a new tool
app.post("/api/tools", (req: Request, res: Response) => {
	// only pick the fields we allow to be set, never pass req.body straight to the database
	const toolInstance = {
		name: req.body.name,
		description: req.body.description,
	};

	if (!toolInstance.name) {
		res.status(400).send({ error: "A tool needs a name" });
		return;
	}

	db.insert(toolInstance)
		.table("tools")
		.returning("*")
		.then((data) => {
			res.status(201).send(data);
		})
		.catch((e) => {
			console.error(e);
			res.status(500).send({ error: "Something went wrong" });
		});
});

// PATCH (partially update) one tool, e.g. to change its name or description
app.patch("/api/tools/:id", (req: Request, res: Response) => {
	const id = req.params.id;
	// only pick the fields we allow to be changed, never pass req.body straight to the database
	const changes = {
		name: req.body.name,
		description: req.body.description,
	};

	if (changes.name === undefined && changes.description === undefined) {
		res.status(400).send({ error: "Send a name and/or a description" });
		return;
	}

	db.update(changes)
		.table("tools")
		.where({ id: id })
		.then((updatedRows) => {
			if (updatedRows === 0) {
				res.status(404).send({ error: "Tool not found" });
				return;
			}
			res.send({ updated: updatedRows });
		})
		.catch((e) => {
			console.error(e);
			res.status(500).send({ error: "Something went wrong" });
		});
});

// DELETE one tool
app.delete("/api/tools/:id", (req: Request, res: Response) => {
	const id = req.params.id;

	db.delete()
		.table("tools")
		.where({ id: id })
		.then((deletedRows) => {
			if (deletedRows === 0) {
				res.status(404).send({ error: "Tool not found" });
				return;
			}
			res.send({ deleted: deletedRows });
		})
		.catch((e) => {
			console.error(e);
			res.status(500).send({ error: "Something went wrong" });
		});
});

// POST: a student lends out a tool.
// The student proves who they are with their student number and first name.
// These endpoints do several steps after each other, so they use async/await instead of .then()
app.post("/api/tools/:id/lend", async (req: Request, res: Response) => {
	try {
		const studentNumber = String(req.body.studentNumber ?? "").trim();
		const firstName = String(req.body.firstName ?? "").trim();

		// the student number must exist AND belong to this first name (upper or lower case does not matter)
		const student = await db
			.select("*")
			.table("students")
			.where({ studentNumber: studentNumber })
			.first(); //"we only want one matching student"
		if (
			!student ||
			student.firstName.toLowerCase() !== firstName.toLowerCase()
		) {
			res
				.status(401)
				.send({ error: "Student number and first name do not match" });
			return;
		}

		const tool = await db
			.select("*")
			.table("tools")
			.where({ id: req.params.id })
			.first();
		if (!tool) {
			res.status(404).send({ error: "Tool not found" });
			return;
		}

		// whereNull makes sure two students cannot lend the same tool at the same time
		const updatedRows = await db
			.update({ lentToStudentId: student.id }) // "Change the lentToStudentId column to the student's ID."
			.table("tools") // "Make this change in the tools table."
			.where({ id: tool.id }) // "Only update the tool whose ID matches tool.id."
			.whereNull("lentToStudentId");
		if (updatedRows === 0) {
			res.status(409).send({ error: "This tool is already lent out" });
			return;
		}
		const toInsert = {
			toolId: tool.id, // -> We need to know which tool was borrowed. So we use its ID.
			studentId: student.id, // -> We need to know who borrowed it. So we use their ID.
			lentAt: new Date().toISOString(), // -> when tool was borrowed. new Date() gets the current date and time. .toISOString() converts it into a standard text format.
			returnedAt: null, // -> The tool has just been borrowed. It hasn't been returned yet. So the return date is empty (null).
		};
		const insertedLoans = await db.insert(toInsert).into("loans"); // -> Wait until the database finishes saving the information. Adds a row to loans. Adds a row. Insert it into loans, which is the table we created in our migrations.

		res.send({ ...tool, lentToStudentId: student.id });
	} catch (e) {
		console.error(e);
		res.status(500).send({ error: "Something went wrong" });
	}
});

// POST: a tool is returned, so it is available again
app.post("/api/tools/:id/return", async (req: Request, res: Response) => {
	try {
		const tool = await db
			.select("*")
			.table("tools")
			.where({ id: req.params.id })
			.first();
		if (!tool) {
			res.status(404).send({ error: "Tool not found" });
			return;
		}

		const updatedRows = await db
			.update({ lentToStudentId: null }) // → Returns the number of rows changed. Mark the tool as available again.
			.table("tools")
			.where({ id: tool.id }) // → Only change this tool.
			.whereNotNull("lentToStudentId"); // → Only change it if someone currently has it. If its not null -> if its given back -> we write the student Id -> nul = not yet returned
		if (updatedRows === 0) {
			res.status(409).send({ error: "This tool is not lent out" });
			return;
		}

		const updatedLoansRows = await db
			.update({
				returnedAt: new Date().toISOString(),
			}) // Save the current date and time
			.table("loans")
			.where({ toolId: tool.id }) // Find loans for this tool
			.whereNull("returnedAt"); // where returned at date is null -> where not yet returned -> Only find loans that are still open/ haven't been returned
		if (updatedLoansRows === 0) {
			res.status(409).send({ error: "No record updated in Loans table" });
			return;
		}

		res.send({ ...tool, lentToStudentId: null });
	} catch (e) {
		console.error(e);
		res.status(500).send({ error: "Something went wrong" });
	}
});

app.get("/api/tools/:id/history", async (req: Request, res: Response) => {
	const history = await db
		.select("*")
		.table("loans")
		.where("toolId", req.params.id)
		.first();

	res.send(history);
	if (!history) res.status(404).send({ error: "Tool not found" });
	return;

	// We want information from three different database tables, but want to return it as one result.
	// We want to combine information from these three tables: loans, students, tools
	// Return the loans of one tool, newest first, with firstName, lentAt and returnedAt.
	// The code is a database query: A query is simply a question you ask your database. -> "Can you give me the borrowing history of this tool, including who borrowed it and when?"
	db.select([
		"loans.id",
		"students.firstName",
		"tools.name",
		"loans.lentAt",
		"loans.returnedAt",
	]) // -> "These are the columns I want to get back.": Get loan history
		.join("students", "students.id", "loans.studentId") // -> "Connect each loan to the student who borrowed it.": Student's first name
		.join("tools", "tools.id", "loans.toolId") // -> But now we're connecting loans to tools.: Tool's name
		.table("loans") // -> "Start by looking in the loans table." Because we're trying to find loan history.
		.where({ toolId: req.params.id }) // -> "Only return loans belonging to the requested tool.": One specific tool
		.orderBy("loans.id", "DESC") // -> "Sort the loans by their ID, from highest to lowest.": Newest first
		.then((data) => {
			console.log(data);
			res.send(data);
		})
		.catch((e) => {
			console.error(e);
			res.status(500).send({ error: "Something went wrong" });
		});
});

app.listen(port, () => {
	console.log(`Media Lab tools is running on http://localhost:${port}`);
});

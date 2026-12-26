export default class Loan {
	id: number;
	firstName: string;
	toolName: string;
	lentAt: Date;
	returnedAt: Date;

	loanLength: string; // For how long?

	constructor(
		id: number,
		firstName: string,
		toolName: string,
		lentAt: Date,
		returnedAt: Date,
	) {
		this.id = id;
		this.firstName = firstName;
		this.toolName = toolName;
		this.lentAt = new Date(lentAt);
		this.returnedAt = new Date(returnedAt);
		this.loanLength = "";
	}

	renderHTMLString(): string {
		const htmlString = `
      <tr><td>${this.firstName}</td><td>${this.lentAt}</td><td>${this.loanLength}</td></tr>
    `;

		return htmlString;
	}
}

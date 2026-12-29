import Tool from "./Tool.js";
import Loan from "./loans.js";

const API_URI = "http://localhost:3000";

function init() {
	document
		.getElementById("submitAddToolForm")
		?.addEventListener("click", (event) => {
			event.preventDefault();
			addTool();
		});
	getToolListAndDisplay();
}

function getToolListAndDisplay() {
	const container = document.getElementById("toolList") as HTMLDivElement;
	container.innerHTML = "";

	fetch(API_URI + "/api/tools")
		.then((response) => response.json())
		.then((data) => {
			// turn every plain object from the API into a Tool instance and render it
			data.forEach((element: Tool) => {
				const toolInstance = new Tool(
					element.id,
					element.name,
					element.description,
					element.lentToStudentId,
				);
				container.insertAdjacentHTML(
					"beforeend",
					toolInstance.renderHtmlString(),
				);
			});

			// the buttons only exist after rendering, so add the listeners now
			addClickListeners("lend-button", "tool-lend-", lendTool);
			addClickListeners("return-button", "tool-return-", returnTool);
			addClickListeners("delete-button", "tool-delete-", deleteTool);
			addClickListeners("history-button", "tool-history-", toolHistory);
		})
		.catch((e) => {
			console.error(e);
		});
}

// gives every button with this class a click listener that calls the handler with the tool id
function addClickListeners(
	className: string,
	idPrefix: string,
	handler: (id: string) => void,
) {
	document.querySelectorAll("." + className).forEach((button) => {
		button.addEventListener("click", () => {
			const id = button.id.replace(idPrefix, "");
			handler(id);
		});
	});
}

function showMessage(text: string) {
	const messageElement = document.getElementById(
		"message",
	) as HTMLParagraphElement;
	messageElement.textContent = text;
}

// sends a request to the API. When something went wrong the message of the API is shown,
// when it worked the list of tools is loaded again.
function sendRequest(path: string, method: string, body?: object) {
	fetch(API_URI + path, {
		method: method,
		headers: {
			"Content-Type": "application/json",
		},
		body: body ? JSON.stringify(body) : undefined,
	})
		.then((response) => {
			return response.json().then((data) => {
				if (!response.ok) {
					showMessage(data.error);
					return;
				}
				showMessage("");
				getToolListAndDisplay();
			});
		})
		.catch((e) => {
			console.error(e);
		});
}

function lendTool(id: string) {
	const studentNumberElement = document.getElementById(
		"studentNumber",
	) as HTMLInputElement;
	const firstNameElement = document.getElementById(
		"firstName",
	) as HTMLInputElement;

	sendRequest("/api/tools/" + id + "/lend", "POST", {
		studentNumber: studentNumberElement.value,
		firstName: firstNameElement.value,
	});
}

function returnTool(id: string) {
	sendRequest("/api/tools/" + id + "/return", "POST");
}

function deleteTool(id: string) {
	sendRequest("/api/tools/" + id, "DELETE");
}

function toolHistory(id: string) {
	const historyContainer = document.getElementById(
		// we make the history into a container, in it we get the elements by their id as documents
		"history-container-" + id, // this is a place to display the history table (with the id's)
	) as HTMLDivElement;
	historyContainer.innerHTML = ""; // This clears the old history before displaying it again.
	//ask the backend for the history
	fetch(API_URI + "/api/tools/" + id + "/history")
		.then((r) => r.json()) //gets the history from the backend
		.then((data) => {
			const table = document.createElement("table"); //makes an empty table that isn't on the page yet
			const headerRow = `<tr><th>name</th><th>start</th><th>Duration</th></tr>`; //adds the row with the titles
			table.insertAdjacentHTML("beforeend", headerRow); //adds HTML to an element, without removing what's already there. "add it at the end, inside this element"
			// createElement("table") gives you an empty table, add the row with the titles, so it's on top. The loans come under it.

			const amountOfTimesText = `<p>Lent out ${data.length} times</p>`; //puts the text in the <div>, gives the number of items in a list.
			document
				.getElementById("history-container-" + id) //The <div> is on the page, so you have to find it first with getElementById.
				?.insertAdjacentHTML("beforeend", amountOfTimesText);
			//getElementById gives null if it finds nothing. ?. means: "only continue if it exists". Without it, TypeScript gives an error.
			// historyContainer.insertAdjacentHTML("beforeend", amountOfTimesText); //kan ook

			data.forEach((record: any) => {
				//makes a Loan for each record and adds its row
				const loanInstance = new Loan(
					record.id,
					record.firstName,
					record.name,
					record.lentAt,
					record.returnedAt,
				);
				console.log(loanInstance);
				const htmlString = loanInstance.renderHTMLString();
				//loanInstance is an object with data, and you can't put that on a page.
				//renderHTMLString() turns it into text with HTML: <tr><td>Emma</td>...</tr>.
				table.insertAdjacentHTML("beforeend", htmlString); //puts the finished table on the page, under the text
			});

			console.log(table);
			document
				.getElementById("history-container-" + id)
				?.insertAdjacentElement("beforeend", table); //"add it at the end, inside this element"
			//createElement makes the table only in memory, so nobody can see it yet.
			//This line puts it on the page. Without it, you'd only see "Lent out 3 times".
		});
	console.log(id);
	// => find the <div>, fetch the history, make a Loan per row, and show the table.
}

function addTool() {
	const nameElement = document.getElementById("toolName") as HTMLInputElement;
	const descriptionElement = document.getElementById(
		"toolDescription",
	) as HTMLInputElement;
	// id -1: the database will give the tool its real id
	const tool = new Tool(-1, nameElement.value, descriptionElement.value, null);

	sendRequest("/api/tools", "POST", tool);
}

init();

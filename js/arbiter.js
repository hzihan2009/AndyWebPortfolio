// "You're the arbiter" on the homepage. To add a case, add it to CASES: `right` is the position of the correct ruling.
// Rulings follow the FIDE Laws of Chess in force since 1 January 2023: https://handbook.fide.com/chapter/e012023
(() => {
  const root = document.getElementById("arbiter-case");
  if (!root) return;
  const CASES = [
    {
      text: "A player wants to castle. They pick up the rook first, then the king.",
      choices: ["Fine, castling is legal", "No castling, the rook has to move"],
      right: 1,
      why: "Touch the rook first and you can’t castle on that side this move. You have to move the rook if it has a legal move.",
      law: "Article 4.4.2",
    },
    {
      text: "White runs out of time. Black has only a king left.",
      choices: ["Black wins on time", "The game is a draw"],
      right: 1,
      why: "You only win on time if checkmate is still possible. A king on its own can never give one.",
      law: "Article 6.9",
    },
    {
      text: "A player pushes a pawn to the last rank and presses the clock, but never swaps it for a new piece.",
      choices: ["It becomes a queen, with a penalty", "They can still pick any piece"],
      right: 0,
      why: "It counts as an illegal move and the pawn becomes a queen. In standard chess, a first illegal move gives the opponent two extra minutes.",
      law: "Articles 7.5.2 and 7.5.5",
    },
  ];
  const count = document.getElementById("arbiter-count");
  const text = document.getElementById("arbiter-text");
  const choices = document.getElementById("arbiter-choices");
  const ruling = document.getElementById("arbiter-ruling");
  const next = document.getElementById("arbiter-next");
  let at = 0;
  let score = 0;

  function show() {
    const item = CASES[at];
    count.textContent = `Case ${at + 1} of ${CASES.length}`;
    text.textContent = item.text;
    ruling.replaceChildren();
    next.hidden = true;
    choices.replaceChildren(...item.choices.map((choice, i) => {
      const el = document.createElement("button");
      el.type = "button";
      el.textContent = choice;
      el.addEventListener("click", () => rule(i));
      return el;
    }));
  }

  function rule(choice) {
    const item = CASES[at];
    if (next.hidden === false) return;
    const correct = choice === item.right;
    if (correct) score += 1;
    [...choices.children].forEach((el, i) => {
      el.setAttribute("aria-disabled", "true");
      if (i === item.right) el.classList.add("right");
      else if (i === choice) el.classList.add("wrong");
    });
    const verdict = document.createElement("strong");
    verdict.textContent = correct ? "Correct ruling." : "The player appeals, and wins.";
    const law = document.createElement("span");
    law.textContent = `FIDE Laws of Chess, ${item.law}`;
    const last = at === CASES.length - 1;
    ruling.replaceChildren(verdict, ` ${item.why}${last ? ` You got ${score} of ${CASES.length}.` : ""}`, law);
    next.textContent = last ? "Start again" : "Next case";
    next.hidden = false;
  }

  next.addEventListener("click", () => {
    if (at === CASES.length - 1) score = 0;
    at = (at + 1) % CASES.length;
    show();
    choices.firstElementChild.focus({ preventScroll: true });
  });
  document.getElementById("arbiter").hidden = false;
  show();
})();

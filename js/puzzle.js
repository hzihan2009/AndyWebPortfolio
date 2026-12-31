// "Find my move" on the homepage. Every position is from one of Andy's own games.
// To add a round, give the position before the move (`fen`) and the move itself (`from`, `to`).
// `game` and `ply` say where the "See the game" button opens that game from data/games.js.
// Andy's side is the side to move, and the board turns so that side is at the bottom.
// Rounds can't be a castling, en passant or promotion move.
(() => {
  const board = document.getElementById("puzzle-board");
  const status = document.getElementById("puzzle-status");
  const title = document.getElementById("puzzle-title");
  const text = document.getElementById("puzzle-text");
  const button = document.getElementById("puzzle-button");
  const seeGame = document.getElementById("puzzle-game");
  if (!board) return;

  const ROUNDS = [
    {
      fen: "4r2k/4n1p1/7r/7p/5R2/1Q6/PPP2PPP/2K5 w - - 3 26",
      from: "b3",
      to: "f7", // 26. Qf7
      game: "mayorga-2026",
      ply: 51,
      ask: "White to play. Find my move.",
      hint: "One square attacks the rook and the knight together.",
      solved: "Queen to f7. You found it.",
      note: "That was the last move of the game.",
    },
    {
      fen: "8/7p/6pk/5p2/3p3K/Q2P2P1/7P/5q2 b - - 4 38",
      from: "g6",
      to: "g5", // 38... g5#
      game: "byl-2025",
      ply: 76,
      ask: "Now I’m Black. Find my move.",
      hint: "The king on h4 has nowhere left to go.",
      solved: "Pawn to g5. Checkmate.",
      note: "The smallest piece finished it.",
    },
    {
      fen: "1r6/1bq2rk1/1n2p1pp/3pP1N1/2pP4/1pP1P2Q/1P4PP/RB4K1 w - - 0 25",
      from: "g5",
      to: "e6", // 25. Nxe6+
      game: "russell-2025",
      ply: 49,
      ask: "White to play. Find my move.",
      hint: "A knight can check the king and hit the queen.",
      solved: "Knight takes e6, check.",
      note: "The king has to move, so the queen falls.",
    },
    {
      fen: "5rk1/p2bppbp/1rNp2p1/q2P3P/2p5/2P1BP2/PP1Q2P1/1K1R3R b - - 2 19",
      from: "d7",
      to: "f5", // 19... Bf5+
      game: "wu-2025",
      ply: 38,
      ask: "Black again. Find my move.",
      hint: "The king on b1 can be checked along a diagonal.",
      solved: "Bishop to f5, check.",
      note: "White resigned here.",
    },
    {
      fen: "4q1k1/7p/5PpP/3p4/P1r5/4P2R/3K4/5R2 w - - 0 36",
      from: "f6",
      to: "f7", // 36. f7+
      game: "quiroz-2026",
      ply: 71,
      ask: "White to play. Find my move.",
      hint: "A pawn can attack two pieces at once.",
      solved: "Pawn to f7, check.",
      note: "It hits the king and the queen together.",
    },
    {
      fen: "r1bqkbnr/p4ppp/2p5/1N6/3p1p2/8/PPP2PPP/R2QKBNR w KQkq - 0 8",
      from: "d1",
      to: "d4", // 8. Qxd4
      game: "mayorga-2026",
      ply: 15,
      ask: "First game again. Find my move.",
      hint: "The knight on b5 is under attack. Leave it there.",
      solved: "Queen takes d4. Yes, really.",
      note: "The knight on b5 can be taken now.",
    },
    {
      fen: "r2qkbnr/p2b1ppp/8/1B6/3Q1p2/8/PPP2PPP/R3K1NR w KQkq - 1 10",
      from: "d4",
      to: "e4", // 10. Qe4+
      game: "mayorga-2026",
      ply: 19,
      ask: "Two moves later. Find my move.",
      hint: "It’s check, and it hits something in the corner too.",
      solved: "Queen to e4, check.",
      note: "The king is in check and the rook on a8 is under attack.",
    },
  ];
  const HOW = "Drag or tap a piece to move it.";
  const FILES = "abcdefgh";
  const NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
  const LINES = {
    b: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
    r: [[1, 0], [-1, 0], [0, 1], [0, -1]],
    n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]],
  };
  LINES.q = LINES.k = LINES.b.concat(LINES.r);

  const isWhite = (piece) => piece === piece.toUpperCase();
  const step = (square, dx, dy) => {
    const x = FILES.indexOf(square[0]) + dx;
    const y = Number(square[1]) + dy;
    return x >= 0 && x < 8 && y >= 1 && y <= 8 ? FILES[x] + y : null;
  };

  function readFen(fen) {
    const [rows, turn, castling] = fen.split(" ");
    const pieces = {};
    rows.split("/").forEach((row, r) => {
      let x = 0;
      for (const c of row) {
        if (/\d/.test(c)) x += Number(c);
        else pieces[FILES[x++] + (8 - r)] = c;
      }
    });
    return { pieces, castling, white: turn === "w" };
  }

  // Squares a piece reaches, ignoring checks. With `attacks`, pawns count only their captures.
  function reach(pieces, from, attacks) {
    const piece = pieces[from];
    const white = isWhite(piece);
    const kind = piece.toLowerCase();
    const out = [];
    const open = (to) => to && (!pieces[to] || isWhite(pieces[to]) !== white);
    if (kind === "p") {
      const up = white ? 1 : -1;
      for (const dx of [-1, 1]) {
        const to = step(from, dx, up);
        if (to && (attacks || (pieces[to] && open(to)))) out.push(to);
      }
      const one = step(from, 0, up);
      if (!attacks && one && !pieces[one]) {
        out.push(one);
        const two = step(from, 0, 2 * up);
        if (from[1] === (white ? "2" : "7") && !pieces[two]) out.push(two);
      }
      return out;
    }
    for (const [dx, dy] of LINES[kind]) {
      let to = step(from, dx, dy);
      while (open(to)) {
        out.push(to);
        if (pieces[to] || kind === "n" || kind === "k") break;
        to = step(to, dx, dy);
      }
    }
    return out;
  }
  const attacked = (pieces, square, byWhite) =>
    Object.keys(pieces).some((from) => isWhite(pieces[from]) === byWhite && reach(pieces, from, true).includes(square));

  function legalMoves({ pieces, castling }, from) {
    const white = isWhite(pieces[from]);
    const moves = reach(pieces, from).filter((to) => {
      const next = { ...pieces, [to]: pieces[from] };
      delete next[from];
      const king = Object.keys(next).find((s) => next[s] === (white ? "K" : "k"));
      return !attacked(next, king, !white);
    });
    // White castling, in case a round is added where it matters
    if (pieces[from] === "K" && from === "e1" && !attacked(pieces, "e1", false)) {
      const clear = (list) => list.every((s) => !pieces[s]);
      const safe = (list) => list.every((s) => !attacked(pieces, s, false));
      if (castling.includes("K") && clear(["f1", "g1"]) && safe(["f1", "g1"])) moves.push("g1");
      if (castling.includes("Q") && clear(["b1", "c1", "d1"]) && safe(["c1", "d1"])) moves.push("c1");
    }
    return moves;
  }

  let round = 0, state, answer, selected, targets, solved, focus;
  let badge = null; // { at, kind }: the checkmark or cross on the piece that just moved
  let busy = false; // true while a piece is moving
  let drag = null; // the piece being dragged: { from, x, y, moved }
  const GLIDE = 450;
  const DROP = 120;
  const HOLD = 900;
  const squares = {};

  for (let rank = 8; rank >= 1; rank--) {
    for (const file of FILES) {
      const id = file + rank;
      const el = document.createElement("button");
      el.type = "button";
      el.dataset.square = id;
      el.addEventListener("click", () => {
        if (drag && drag.moved) return; // the end of a drag, already handled
        pick(id);
      });
      el.addEventListener("pointerdown", (event) => grab(event, id));
      squares[id] = el;
    }
  }
  const mine = (piece) => Boolean(piece) && isWhite(piece) === state.white;

  function say(heading, line) {
    title.textContent = heading;
    text.textContent = line;
  }

  function draw() {
    for (const [id, el] of Object.entries(squares)) {
      const piece = state.pieces[id];
      const marked = id === selected || (solved && (id === answer.from || id === answer.to));
      const target = targets.includes(id);
      el.className = ["square", (FILES.indexOf(id[0]) + Number(id[1])) % 2 && "dark", marked && "marked",
        target && "target", target && piece && "taken", badge && badge.at === id && badge.kind, mine(piece) && !solved && "own"].filter(Boolean).join(" ");
      el.tabIndex = id === focus ? 0 : -1;
      el.setAttribute("aria-label", id + (piece ? `, ${isWhite(piece) ? "white" : "black"} ${NAMES[piece.toLowerCase()]}` : ", empty") +
        (id === selected ? ", selected" : target ? ", possible move" : ""));
      const src = piece ? `images/chess/${isWhite(piece) ? "w" : "b"}${piece.toLowerCase()}.svg` : "";
      const img = el.firstElementChild;
      if (!src) el.replaceChildren();
      else if (!img || img.getAttribute("src") !== src) {
        const next = document.createElement("img");
        next.src = src;
        next.alt = "";
        el.replaceChildren(next);
      }
    }
    status.classList.toggle("solved", solved);
    seeGame.hidden = !solved;
    button.textContent = !solved ? "Hint" : round < ROUNDS.length - 1 ? "Try another" : "Start again";
  }

  function start(index) {
    round = index;
    answer = ROUNDS[round];
    state = readFen(answer.fen);
    board.append(...(state.white ? Object.values(squares) : Object.values(squares).reverse()));
    selected = null;
    targets = [];
    solved = false;
    badge = null;
    focus = focus || answer.from;
    say(answer.ask, HOW);
    draw();
  }

  function select(id) {
    selected = id;
    targets = legalMoves(state, id);
  }

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  // Shows the board as `next`, with the piece gliding from one square to the other.
  // It also glides when the visitor asks for less motion: the move itself is what the puzzle is about.
  async function glide(from, to, next, duration = GLIDE) {
    const img = squares[from].firstElementChild;
    const a = img.getBoundingClientRect(); // where the piece is now, which may be mid-drag
    img.style.transform = "";
    squares[to].replaceChildren(img);
    const b = img.getBoundingClientRect();
    state = next;
    draw();
    if (!img.animate) return;
    squares[to].style.zIndex = 2;
    img.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }],
      { duration, easing: "ease-in-out" });
    await wait(duration);
    squares[to].style.zIndex = "";
  }

  async function play(from, to, duration) {
    const right = from === answer.from && to === answer.to;
    const before = state;
    const moved = { ...state, pieces: { ...state.pieces, [to]: state.pieces[from] } };
    delete moved.pieces[from];
    busy = true;
    selected = null;
    targets = [];
    await glide(from, to, moved, duration);
    badge = { at: to, kind: right ? "right" : "wrong" };
    if (right) {
      solved = true;
      document.dispatchEvent(new Event("puzzle-solved"));
      say(answer.solved, answer.note);
      draw();
    } else {
      say("Not that one.", "Try again, or take a hint.");
      draw();
      await wait(HOLD);
      badge = null;
      await glide(to, from, before);
    }
    busy = false;
  }

  function pick(id) {
    if (busy) return;
    focus = id;
    if (solved) return draw();
    const piece = state.pieces[id];
    if (mine(piece)) {
      if (id === selected) { selected = null; targets = []; }
      else select(id);
    } else if (selected && targets.includes(id)) {
      play(selected, id);
      return;
    } else if (selected) {
      say("Not a legal move.", "The dots show where it can go.");
    }
    draw();
  }

  // Dragging. A press that barely moves stays a click, so tapping works as before.
  function grab(event, id) {
    drag = null;
    if (busy || solved || event.button || !event.isPrimary || !mine(state.pieces[id])) return;
    drag = { from: id, x: event.clientX, y: event.clientY, moved: false, pointer: event.pointerId };
    squares[id].setPointerCapture(event.pointerId);
  }
  board.addEventListener("pointermove", (event) => {
    if (!drag || drag.done || event.pointerId !== drag.pointer) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(x, y) < 6) return;
      drag.moved = true;
      focus = drag.from;
      select(drag.from);
      draw();
      squares[drag.from].classList.add("dragging");
    }
    squares[drag.from].firstElementChild.style.transform = `translate(${x}px, ${y}px) scale(1.12)`;
  });
  async function drop(event) {
    if (!drag || drag.done || event.pointerId !== drag.pointer) return;
    drag.done = true;
    if (!drag.moved) return;
    const { from } = drag;
    const to = event.type === "pointerup" && Object.keys(squares).find((id) => {
      const box = squares[id].getBoundingClientRect();
      return event.clientX >= box.left && event.clientX < box.right && event.clientY >= box.top && event.clientY < box.bottom;
    });
    if (to && targets.includes(to)) return play(from, to, DROP);
    if (to && to !== from) say("Not a legal move.", "The dots show where it can go.");
    busy = true;
    await glide(from, from, state, DROP * 2);
    busy = false;
  }
  board.addEventListener("pointerup", drop);
  board.addEventListener("pointercancel", drop);

  button.addEventListener("click", () => {
    if (busy) return;
    if (solved) return start((round + 1) % ROUNDS.length);
    select(answer.from);
    say(`Look at the ${NAMES[state.pieces[answer.from].toLowerCase()]}.`, answer.hint);
    draw();
  });

  seeGame.addEventListener("click", () =>
    document.dispatchEvent(new CustomEvent("open-game", { detail: { id: answer.game, ply: answer.ply } })));

  board.addEventListener("keydown", (event) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    if (!by) return;
    const side = state.white ? 1 : -1;
    const to = step(focus, by[0] * side, by[1] * side);
    event.preventDefault();
    if (!to) return;
    focus = to;
    draw();
    squares[to].focus();
  });

  button.hidden = false;
  start(0);
})();

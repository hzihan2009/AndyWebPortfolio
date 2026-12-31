// "Find my move" on the homepage. Positions and answers come from data/chess-game.js.
// To change the rounds, edit ROUNDS: `ply` is the half-move to guess (51 is 26. Qf7).
(() => {
  const board = document.getElementById("puzzle-board");
  const status = document.getElementById("puzzle-status");
  const title = document.getElementById("puzzle-title");
  const text = document.getElementById("puzzle-text");
  const button = document.getElementById("puzzle-button");
  const positions = window.featuredGame && window.featuredGame.positions;
  if (!board || !positions) return;

  const ROUNDS = [
    {
      ply: 51,
      ask: "White to play. Find my move.",
      hint: "One square attacks the rook and the knight together.",
      solved: "Queen to f7. You found it.",
      note: "That was the last move of the game.",
    },
    {
      ply: 15,
      ask: "Same game, earlier on. Find my move.",
      hint: "The knight on b5 is under attack. Leave it there.",
      solved: "Queen takes d4. Yes, really.",
      note: "The knight on b5 can be taken now.",
    },
    {
      ply: 19,
      ask: "Two moves later. Find my move.",
      hint: "It’s check, and it hits something in the corner too.",
      solved: "Queen to e4, check.",
      note: "The king is in check and the rook on a8 is under attack.",
    },
  ];
  const HOW = "Pick a piece, then a square.";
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
    const [rows, , castling] = fen.split(" ");
    const pieces = {};
    rows.split("/").forEach((row, r) => {
      let x = 0;
      for (const c of row) {
        if (/\d/.test(c)) x += Number(c);
        else pieces[FILES[x++] + (8 - r)] = c;
      }
    });
    return { pieces, castling };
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
  const GLIDE = 450;
  const HOLD = 900;
  const squares = {};

  for (let rank = 8; rank >= 1; rank--) {
    for (let x = 0; x < 8; x++) {
      const id = FILES[x] + rank;
      const el = document.createElement("button");
      el.type = "button";
      el.dataset.square = id;
      el.addEventListener("click", () => pick(id));
      squares[id] = el;
      board.append(el);
    }
  }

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
        target && "target", target && piece && "taken", badge && badge.at === id && badge.kind, piece && isWhite(piece) && !solved && "own"].filter(Boolean).join(" ");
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
    button.textContent = !solved ? "Hint" : round < ROUNDS.length - 1 ? "Try another" : "Start again";
  }

  function start(index) {
    round = index;
    const { ply, ask } = ROUNDS[round];
    state = readFen(positions[ply - 1].fen);
    answer = positions[ply];
    selected = null;
    targets = [];
    solved = false;
    badge = null;
    focus = focus || answer.from;
    say(ask, HOW);
    draw();
  }

  function select(id) {
    selected = id;
    targets = legalMoves(state, id);
  }

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  // Shows the board as `next`, with the piece gliding from one square to the other.
  // It also glides when the visitor asks for less motion: the move itself is what the puzzle is about.
  async function glide(from, to, next) {
    const img = squares[from].firstElementChild;
    const a = squares[from].getBoundingClientRect();
    const b = squares[to].getBoundingClientRect();
    squares[to].replaceChildren(img);
    state = next;
    draw();
    if (!img.animate) return;
    squares[to].style.zIndex = 2;
    img.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }],
      { duration: GLIDE, easing: "ease-in-out" });
    await wait(GLIDE);
    squares[to].style.zIndex = "";
  }

  async function play(from, to) {
    const right = from === answer.from && to === answer.to;
    const before = state;
    const moved = { ...state, pieces: { ...state.pieces, [to]: state.pieces[from] } };
    delete moved.pieces[from];
    busy = true;
    selected = null;
    targets = [];
    await glide(from, to, right ? readFen(answer.fen) : moved);
    badge = { at: to, kind: right ? "right" : "wrong" };
    if (right) {
      solved = true;
      document.dispatchEvent(new Event("puzzle-solved"));
      say(ROUNDS[round].solved, ROUNDS[round].note);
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
    if (piece && isWhite(piece)) {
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

  button.addEventListener("click", () => {
    if (busy) return;
    if (solved) return start((round + 1) % ROUNDS.length);
    select(answer.from);
    say(`Look at the ${NAMES[state.pieces[answer.from].toLowerCase()]}.`, ROUNDS[round].hint);
    draw();
  });

  board.addEventListener("keydown", (event) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
    const to = by && step(focus, ...by);
    if (!by) return;
    event.preventDefault();
    if (!to) return;
    focus = to;
    draw();
    squares[to].focus();
  });

  button.hidden = false;
  start(0);
})();

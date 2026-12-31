// The chess file folders on the homepage: tabs, game lists and the game viewer.
// Games come from data/games.js. To add a folder, add a tab and a panel in index.html;
// for one filled with games, also add a `library(...)` call at the bottom of this file.
(() => {
  const games = window.chessGames;
  const root = document.getElementById("files");
  if (!root || !games) return;
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const FILES = "abcdefgh";
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";

  function make(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key in el) el[key] = value;
      else el.setAttribute(key, value);
    }
    el.append(...children);
    return el;
  }

  // Folders
  function openTab(tab, focus) {
    for (const el of tabs) {
      const on = el === tab;
      el.setAttribute("aria-selected", String(on));
      el.tabIndex = on ? 0 : -1;
      document.getElementById(el.getAttribute("aria-controls")).classList.toggle("open", on);
    }
    if (focus) tab.focus();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => openTab(tab));
    tab.addEventListener("keydown", (event) => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!by) return;
      event.preventDefault();
      openTab(tabs[(i + by + tabs.length) % tabs.length], true);
    });
  });

  // Every position of a game, worked out from its from and to squares
  function replay(game) {
    const pieces = {};
    START.split("/").forEach((row, r) => {
      let x = 0;
      for (const c of row) {
        if (/\d/.test(c)) x += Number(c);
        else pieces[FILES[x++] + (8 - r)] = c;
      }
    });
    const list = [{ pieces, label: "Starting position", slides: [] }];
    game.moves.split(",").forEach((move, i) => {
      const [san, uci] = move.split(" ");
      const from = uci.slice(0, 2);
      const to = uci.slice(2, 4);
      const next = { ...list[i].pieces };
      const piece = next[from];
      const slides = [[from, to]];
      if (piece.toLowerCase() === "p" && from[0] !== to[0] && !next[to]) delete next[to[0] + from[1]]; // en passant
      if (piece.toLowerCase() === "k" && from[0] === "e" && "gc".includes(to[0])) {
        const rook = to[0] === "g" ? ["h" + to[1], "f" + to[1]] : ["a" + to[1], "d" + to[1]];
        next[rook[1]] = next[rook[0]];
        delete next[rook[0]];
        slides.push(rook);
      }
      delete next[from];
      next[to] = uci[4] ? (piece === "P" ? uci[4].toUpperCase() : uci[4]) : piece;
      list.push({ pieces: next, san, slides, label: `${Math.floor(i / 2) + 1}${i % 2 ? "…" : "."} ${san}` });
    });
    return list;
  }
  window.chessReplay = replay;

  const icon = (path) => {
    const box = make("span", { className: "icon" });
    box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
    return box;
  };
  const RESULTS = { won: "Won", draw: "Draw", lost: "Lost" };

  function viewer(game, ply, back) {
    const positions = replay(game);
    const squares = {};
    const board = make("div", { className: "board viewer-board", role: "img" });
    for (let rank = 8; rank >= 1; rank--) {
      for (const file of FILES) {
        const dark = (FILES.indexOf(file) + rank) % 2;
        squares[file + rank] = make("span", { className: dark ? "square dark" : "square" });
      }
    }
    const all = Object.values(squares);
    board.append(...(game.side === "w" ? all : all.reverse()));

    const output = make("output", { "aria-live": "polite" });
    const moves = make("ol", { className: "moves", "aria-label": "All moves" });
    const buttons = positions.slice(1).map((position, i) => {
      const el = make("button", { type: "button", textContent: position.san, "aria-label": position.label });
      el.addEventListener("click", () => go(i + 1));
      if (i % 2 === 0) moves.append(make("li", {}, el));
      else moves.lastElementChild.append(el);
      return el;
    });
    const control = (label, path, to) => {
      const el = make("button", { type: "button", "aria-label": label, title: label }, icon(path));
      el.addEventListener("click", () => go(to()));
      return el;
    };
    let at = -1;
    const last = positions.length - 1;
    const first = control("Starting position", "M12 5l-7 7 7 7M19 5l-7 7 7 7", () => 0);
    const previous = control("Previous move", "M15 5l-7 7 7 7", () => at - 1);
    const next = control("Next move", "M9 5l7 7-7 7", () => at + 1);
    const end = control("Final position", "M12 5l7 7-7 7M5 5l7 7-7 7", () => last);

    function go(to) {
      to = Math.max(0, Math.min(last, to));
      if (to === at) return;
      const forward = to === at + 1;
      const slides = forward ? positions[to].slides : to === at - 1 ? positions[at].slides.map(([a, b]) => [b, a]) : [];
      at = to;
      const { pieces, label, slides: moved } = positions[at];
      for (const [id, el] of Object.entries(squares)) {
        const piece = pieces[id];
        const src = piece ? `images/chess/${piece === piece.toUpperCase() ? "w" : "b"}${piece.toLowerCase()}.svg` : "";
        const image = el.firstElementChild;
        el.classList.toggle("marked", Boolean(moved[0] && moved[0].includes(id)));
        if (!src) el.replaceChildren();
        else if (!image || image.getAttribute("src") !== src) el.replaceChildren(make("img", { src, alt: "" }));
      }
      for (const [from, dest] of slides) {
        const image = squares[dest].firstElementChild;
        const a = squares[from].getBoundingClientRect();
        const b = squares[dest].getBoundingClientRect();
        squares[dest].style.zIndex = 2;
        image.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }],
          { duration: 300, easing: "ease-in-out" }).onfinish = () => { squares[dest].style.zIndex = ""; };
      }
      output.textContent = label;
      board.setAttribute("aria-label", `Chess position: ${label}`);
      buttons.forEach((el, i) => {
        if (i === at - 1) el.setAttribute("aria-current", "true");
        else el.removeAttribute("aria-current");
      });
      // Scroll the move list only, never the page
      const current = buttons[at - 1];
      moves.scrollTop = current ? current.parentElement.offsetTop - moves.clientHeight / 2 : 0;
      // A disabled button would lose keyboard focus, so these are only marked as unavailable
      first.setAttribute("aria-disabled", String(at === 0));
      previous.setAttribute("aria-disabled", String(at === 0));
      next.setAttribute("aria-disabled", String(at === last));
      end.setAttribute("aria-disabled", String(at === last));
    }

    const leave = make("button", { type: "button", className: "back" }, icon("M15 5l-7 7 7 7"), "All games");
    leave.addEventListener("click", back);
    const rating = (value) => (value ? ` (${value})` : "");
    const me = `Andy Hong${rating(game.rating)}`;
    const them = `${game.opponent}${rating(game.opponentRating)}`;
    const el = make("div", { className: "viewer" },
      make("div", { className: "viewer-head" }, leave,
        make("div", {},
          make("strong", { textContent: game.side === "w" ? `${me} – ${them}` : `${them} – ${me}` }),
          make("span", { textContent: `${game.score} · ${game.event}, round ${game.round}, ${game.year}` }))),
      make("div", { className: "viewer-main" }, board, moves,
        make("div", { className: "controls" }, first, previous, output, next, end)));
    el.addEventListener("keydown", (event) => {
      const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: last }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      go(to);
    });
    return { el, leave, start: () => go(ply) };
  }

  // A folder of games, split by smaller tabs
  function library(panel, groups) {
    const chips = make("div", { className: "chips", role: "group", "aria-label": panel.dataset.filter });
    const note = make("p", { className: "note" });
    const list = make("ul", { className: "games" });
    const shelf = make("div", { className: "shelf" }, chips, note, list);
    panel.append(shelf);

    function open(game, ply = 0) {
      const view = viewer(game, ply, () => {
        view.el.remove();
        shelf.hidden = false;
        const row = list.querySelector(`[data-game="${game.id}"]`);
        if (row) row.focus();
      });
      panel.querySelector(".viewer")?.remove();
      shelf.hidden = true;
      panel.append(view.el);
      view.start();
      view.leave.focus({ preventScroll: true });
    }
    function choose(group) {
      [...chips.children].forEach((el, i) => el.setAttribute("aria-pressed", String(groups[i] === group)));
      note.textContent = group.note || "";
      note.hidden = !group.note;
      list.replaceChildren(...group.games.map((game) => {
        const row = make("button", { type: "button", "data-game": game.id },
          make("span", { className: `result ${game.result}`, textContent: RESULTS[game.result] }),
          make("span", { className: "row-main" },
            make("strong", { textContent: `vs. ${game.opponent}` }),
            make("span", { textContent: `${game.event}, round ${game.round}${group.name === String(game.year) ? "" : `, ${game.year}`}` })),
          make("span", { className: "row-side", textContent: game.side === "w" ? "White" : "Black" }));
        row.addEventListener("click", () => open(game));
        return make("li", {}, row);
      }));
      list.scrollTop = 0;
    }
    groups.forEach((group) => {
      const chip = make("button", { type: "button", textContent: group.name });
      chip.addEventListener("click", () => choose(group));
      chips.append(chip);
    });
    choose(groups[0]);
    return { open, choose, groups };
  }

  // "4 wins, 3 draws, 2 losses"
  const tally = (group) => [["won", "win", "wins"], ["draw", "draw", "draws"], ["lost", "loss", "losses"]]
    .map(([result, one, many]) => [group.filter((game) => game.result === result).length, one, many])
    .filter(([count]) => count)
    .map(([count, one, many]) => `${count} ${count === 1 ? one : many}`)
    .join(", ");

  const years = [...new Set(games.map((game) => game.year))];
  const byYear = library(document.getElementById("panel-games"),
    years.map((year) => {
      const group = games.filter((game) => game.year === year);
      return { name: String(year), note: tally(group), games: group };
    }));
  library(document.getElementById("panel-openings"), [
    { id: "london", name: "London", note: "As White I play the London System. Yes, I know." },
    { id: "sicilian", name: "Sicilian", note: "As Black I’m happiest here, where things go wrong quickly for everyone." },
    { id: "queens-gambit", name: "Queen’s Gambit" },
    { id: "nimzo", name: "Nimzo-Indian" },
    { id: "other", name: "Other" },
  ].map((group) => ({ ...group, games: games.filter((game) => game.opening === group.id) })));

  // "See the game" on a solved puzzle
  document.addEventListener("open-game", ({ detail }) => {
    const game = games.find(({ id }) => id === detail.id);
    if (!game) return;
    byYear.choose(byYear.groups[years.indexOf(game.year)]);
    openTab(document.getElementById("tab-games"));
    byYear.open(game, detail.ply);
  });

  root.classList.add("ready");
})();

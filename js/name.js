// The knight on the big name. It hops to the letter you point at or tap, and runs along the name when the puzzle is solved.
(() => {
  const box = document.getElementById("name-letters");
  if (!box) return;
  const letters = [...box.querySelectorAll("i")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const pen = document.createElement("canvas").getContext("2d");
  const knight = document.createElement("span");
  const image = document.createElement("img");
  knight.className = "knight";
  image.src = "images/chess/wn.svg";
  image.alt = "";
  knight.append(image);
  let at = 0;
  let timers = [];

  // Stand on the top of the letter itself, so it sits lower on an "n" than on an "H".
  function place() {
    const letter = letters[at];
    const style = getComputedStyle(letter);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const size = pen.measureText(letter.textContent);
    const outer = box.getBoundingClientRect();
    const inner = letter.getBoundingClientRect();
    const baseline = inner.top - outer.top + (inner.height + size.fontBoundingBoxAscent - size.fontBoundingBoxDescent) / 2;
    // The "d" has its stem on the right.
    const middle = letter.textContent === "d" ? 0.72 : 0.5;
    // It drops into the fork of the "y".
    const x = inner.left - outer.left + inner.width * middle - knight.offsetWidth / 2;
    const y = baseline - size.actualBoundingBoxAscent - knight.offsetHeight * 0.88 + (letter.textContent === "y" ? knight.offsetHeight * 0.3 : 0);
    knight.style.transform = `translate(${x}px, ${y}px)`;
    letters.forEach((el, i) => el.classList.toggle("on", i === at));
  }

  function hop(to) {
    if (to === at) return;
    const before = knight.getBoundingClientRect();
    at = to;
    place();
    if (!image.animate) return;
    const after = knight.getBoundingClientRect();
    const target = knight.style.transform;
    knight.animate([{ transform: `translate(${before.left - after.left}px, ${before.top - after.top}px) ${target}` }, { transform: target }],
      { duration: 380, easing: "ease-in-out" });
    image.animate([{ transform: "none" }, { transform: "translateY(-55%) rotate(-8deg)" }, { transform: "none" }],
      { duration: 380, easing: "ease-in-out" });
  }

  function run(path, gap) {
    stop();
    timers = path.map((to, i) => setTimeout(() => hop(to), i * gap));
  }
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  letters.forEach((letter, i) => {
    const go = () => { stop(); hop(i); };
    letter.addEventListener("pointerenter", go);
    letter.addEventListener("click", go);
  });
  document.addEventListener("puzzle-solved", () => run([0, 1, 2, 3, 4, 5, 6, 7, 0], 400));

  document.fonts.ready.then(() => {
    box.append(knight);
    place();
    new ResizeObserver(place).observe(box);
    // With "reduce motion" on, the knight moves only after the visitor does something.
    if (!still.matches) timers = [setTimeout(() => hop(3), 900)];
  });
})();

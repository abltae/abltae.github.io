export function phase(time, start, end) {
  return Math.max(0, Math.min(1, (time - start) / (end - start)));
}

export function ease(t) {
  return t * t * (3 - 2 * t);
}

// Only count time between consecutive frames in the same visible run.
// The 45% entry threshold latches until replay, so a short scroll never resets it.
export function timeline(duration, render, request, cancel) {
  let elapsed = 0;
  let previous = null;
  let frame = null;
  let visible = false;
  let started = false;
  let paused = false;
  let hidden = false;
  let reduced = false;

  function stop() {
    if (frame !== null) cancel(frame);
    frame = previous = null;
  }

  function update() {
    const complete = elapsed >= duration;
    const running = !hidden && visible && started && !paused && !reduced && !complete;
    if (!running) stop();
    else if (frame === null) frame = request(tick);

    const control = complete ? "Replay" : paused ? "Resume" : started ? "Pause" : "Play";
    render(reduced ? 1 : elapsed / duration, reduced ? null : control);
  }

  function tick(now) {
    frame = null;
    if (previous !== null) elapsed = Math.min(duration, elapsed + now - previous);
    previous = now;
    update();
  }

  return {
    intersection(ratio) {
      visible = ratio > 0;
      if (ratio >= 0.45) started = true;
      update();
    },
    visibility(isHidden) {
      hidden = isHidden;
      update();
    },
    motion(prefersReduced) {
      reduced = prefersReduced;
      update();
    },
    toggle() {
      if (reduced) return;
      if (elapsed >= duration) {
        elapsed = 0;
        paused = false;
      } else {
        paused = started && !paused;
      }
      started = true;
      update();
    },
    stop,
  };
}

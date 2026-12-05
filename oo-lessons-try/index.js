(function () {
  const app = document.getElementById("app");
  const catalog = window.OOCatalog;
  const Gate = window.OOGate;
  if (!app || !catalog || !Gate) return;

  let progress = Gate.load(window.localStorage, window.sessionStorage);

  function persist() {
    Gate.save(window.localStorage, window.sessionStorage, progress);
  }
  let passOpen = false;
  let note = "";

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  const have = {};
  function draw() {
    const teacher = Gate.isTeacher(progress);
    const seq = catalog.sequence;
    let html = '<main class="index-page">';
    html += "<h1>Operation Override lessons</h1>";
    html += "<p>This is a test. The play screen matches the approved Oslo lesson. CC BY-NC phonetic recordings are not cleared for the finished game.</p>";
    html += "<p>Play the one that says Play. The next one waits for your teacher.</p>";
    html += "<p>" + featured("L20", "Play Lesson 20", teacher);
    html += featured("R05", "Play Review 5", teacher);
    html += filmLink(teacher);
    html += '<a class="stage-btn" href="play.html?id=L01&chain=1">Play in order</a></p>';
    html += teacherBox(teacher, seq);
    catalog.groups().forEach(function (group) {
      html += '<section class="group"><h2>Through ' + esc(catalog.label(group.lessons[3])) + "</h2><p>";
      group.lessons.forEach(function (id) {
        html += link(id, teacher);
      });
      html += link(group.review, teacher);
      html += "</p></section>";
    });
    html += "<p>A name in red is not ready yet. Opening it shows that message. It does not break the page. Drop a file in data/ using data/SAMPLE.json.</p>";
    html += "</main>";
    app.innerHTML = html;
    bind();
  }

  function teacherBox(teacher, seq) {
    let html = '<div class="teacher-row" data-teacher="' + (teacher ? "yes" : "no") + '">';
    if (!teacher && !passOpen) {
      html += '<button type="button" class="stage-btn" id="teacher-open">Teacher</button>';
    } else if (!teacher) {
      html += '<form id="teacher-form"><input type="password" id="teacher-pass" aria-label="Teacher password" autocomplete="off">';
      html += '<button type="submit" class="stage-btn">Go</button>';
      html += '<button type="button" class="stage-btn" id="teacher-cancel">Back</button></form>';
    } else {
      const pending = Gate.pendingCheckId(progress, seq);
      html += "<span>Teacher is on.</span>";
      html += '<label>Lesson <select id="teacher-lesson">';
      seq.forEach(function (id) {
        const picked = (pending || seq[0]) === id ? " selected" : "";
        html += '<option value="' + id + '"' + picked + ">" + esc(catalog.label(id)) + "</option>";
      });
      html += "</select></label>";
      html += '<button type="button" class="stage-btn" id="teacher-check">Check</button>';
      html += '<button type="button" class="stage-btn" id="teacher-again">Do again</button>';
      html += '<button type="button" class="stage-btn" id="teacher-off">Teacher off</button>';
    }
    html += "</div>";
    if (note) html += '<p class="teacher-note">' + esc(note) + "</p>";
    return html;
  }

  function filmLink(teacher) {
    const open = Gate.lessonOpen(progress, "R05", catalog.sequence);
    if (!open && !teacher) {
      return '<span class="stage-btn locked" data-lesson="R05" data-film="1" data-open="no">Play the review cinematic · Not yet</span> ';
    }
    return '<a class="stage-btn" data-lesson="R05" data-film="1" data-open="yes" href="play.html?film=1">Play the review cinematic</a> ';
  }

  function featured(id, label, teacher) {
    const open = Gate.lessonOpen(progress, id, catalog.sequence);
    if (!open && !teacher) return '<span class="stage-btn locked" data-lesson="' + id + '" data-open="no">' + esc(label) + " · Not yet</span> ";
    return '<a class="stage-btn" data-lesson="' + id + '" data-open="yes" href="play.html?id=' + id + '">' + esc(label) + "</a> ";
  }

  function link(id, teacher) {
    const ready = have[id] === true;
    const open = Gate.lessonOpen(progress, id, catalog.sequence);
    let mark = "Play";
    if (!open) mark = "Not yet";
    else if (!ready) mark = "Not ready";
    else if (Gate.isFinished(progress, id)) mark = "Done";
    const cls = !ready ? "missing" : (!open ? "locked" : "ready");
    const label = esc(catalog.label(id)) + " · " + mark;
    if (!open && !teacher) {
      return '<span class="stage-btn locked" data-lesson="' + id + '" data-open="no">' + label + "</span> ";
    }
    return '<a class="stage-btn ' + cls + '" data-lesson="' + id + '" data-open="yes" href="play.html?id=' + id + '">' + label + "</a> ";
  }

  function selectedLesson() {
    const pick = document.getElementById("teacher-lesson");
    return pick ? pick.value : "";
  }

  function bind() {
    const open = document.getElementById("teacher-open");
    if (open) open.addEventListener("click", function () {
      passOpen = true;
      note = "";
      draw();
      const input = document.getElementById("teacher-pass");
      if (input) input.focus();
    });
    const cancel = document.getElementById("teacher-cancel");
    if (cancel) cancel.addEventListener("click", function () {
      passOpen = false;
      note = "";
      draw();
    });
    const form = document.getElementById("teacher-form");
    if (form) form.addEventListener("submit", function (event) {
      event.preventDefault();
      const input = document.getElementById("teacher-pass");
      const result = Gate.login(progress, input ? input.value : "");
      if (!result.ok) {
        note = "That is not the teacher password.";
        draw();
        const again = document.getElementById("teacher-pass");
        if (again) again.focus();
        return;
      }
      progress = result.progress;
      persist();
      passOpen = false;
      note = "";
      draw();
    });
    const off = document.getElementById("teacher-off");
    if (off) off.addEventListener("click", function () {
      progress = Gate.logout(progress);
      persist();
      note = "";
      draw();
    });
    const check = document.getElementById("teacher-check");
    if (check) check.addEventListener("click", function () {
      const id = selectedLesson();
      if (!Gate.isFinished(progress, id)) {
        note = "Finish this lesson first. Then you can check it.";
        draw();
        return;
      }
      progress = Gate.checkLesson(progress, id);
      persist();
      note = "Checked. The next one is open.";
      draw();
    });
    const again = document.getElementById("teacher-again");
    if (again) again.addEventListener("click", function () {
      const id = selectedLesson();
      progress = Gate.repeatLesson(progress, id);
      persist();
      note = "This lesson has to be done again.";
      draw();
    });
  }

  draw();
  Promise.all(catalog.sequence.map(function (id) {
    return fetch("data/" + id + ".json", { method: "GET", cache: "no-store" }).then(function (response) {
      have[id] = response.ok;
    }).catch(function () { have[id] = false; });
  })).then(draw);
})();

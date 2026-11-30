(function () {
  const app = document.getElementById("app");
  const catalog = window.OOCatalog;
  if (!app || !catalog) return;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  const have = {};
  function draw() {
    let html = '<main class="index-page">';
    html += "<h1>Operation Override lessons</h1>";
    html += "<p>This is a test. The play screen matches the approved Oslo lesson. CC BY-NC phonetic recordings are not cleared for the finished game.</p>";
    html += '<p><a class="stage-btn" href="play.html?id=L20">Play Lesson 20</a>';
    html += '<a class="stage-btn" href="play.html?id=R05">Play Review 5 sample</a>';
    html += '<a class="stage-btn" href="play.html?film=1">Play the review cinematic</a>';
    html += '<a class="stage-btn" href="play.html?id=L01&chain=1">Play in order</a></p>';
    catalog.groups().forEach(function (group) {
      const review = catalog.get(group.review);
      html += '<section class="group"><h2>Through ' + esc(catalog.label(group.lessons[3])) + "</h2><p>";
      group.lessons.forEach(function (id) {
        html += link(id);
      });
      html += link(group.review, review.kind);
      html += "</p></section>";
    });
    html += "<p>A name in red is not ready yet. Opening it shows that message. It does not break the page. Drop a file in data/ using data/SAMPLE.json.</p>";
    html += "</main>";
    app.innerHTML = html;
  }

  function link(id) {
    const ready = have[id] === true;
    const cls = ready ? "ready" : "missing";
    const mark = ready ? "Ready" : "Not ready";
    return '<a class="stage-btn ' + cls + '" href="play.html?id=' + id + '">' + esc(catalog.label(id)) + " · " + mark + "</a> ";
  }

  draw();
  Promise.all(catalog.sequence.map(function (id) {
    return fetch("data/" + id + ".json", { method: "GET", cache: "no-store" }).then(function (response) {
      have[id] = response.ok;
    }).catch(function () { have[id] = false; });
  })).then(draw);
})();

/* Load the teacher module when it is already in the game, then start this page.
   ../teacher/teacher.js is owned by the teacher agent. A missing file is expected
   until that part lands. The lesson gate in gate.js covers the same job until then. */
try {
  await import("../teacher/teacher.js");
} catch (err) {
  /* teacher.js is not in this test yet */
}

const page = document.body && document.body.dataset.page;
if (page === "play" && typeof window.OOLessonsBoot === "function") window.OOLessonsBoot();
if (page === "index" && typeof window.OOIndexBoot === "function") window.OOIndexBoot();

const PASSWORD = "MRJ43";
let on = false;
function unlock(text) {
  on = String(text == null ? "" : text).trim() === PASSWORD;
  return on;
}
const api = {
  isOn: () => on,
  open: () => {},
  off: () => { on = false; },
  unlock,
  canOpen: (id) => on && !!id,
  markChecked: () => {},
  doAgain: () => {},
  skip: () => {},
};
window.OOTeacher = api;
export {};

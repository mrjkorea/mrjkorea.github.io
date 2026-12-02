/** Minimal DOM so flyTo can run under node:test. */

class ClassList {
  constructor(el) {
    this.el = el;
    this.set = new Set();
  }
  add(...names) {
    for (const name of names) if (name) this.set.add(name);
    this.sync();
  }
  remove(...names) {
    for (const name of names) this.set.delete(name);
    this.sync();
  }
  contains(name) {
    return this.set.has(name);
  }
  setFrom(value) {
    this.set = new Set(String(value).split(/\s+/).filter(Boolean));
    this.sync();
  }
  sync() {
    this.el.attrs.class = [...this.set].join(" ");
  }
}

export class El {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.children = [];
    this.parentElement = null;
    this.attrs = {};
    this.classList = new ClassList(this);
    this.listeners = {};
    this.style = {};
    this._text = "";
    const attrs = this.attrs;
    this.dataset = new Proxy({}, {
      set(_target, key, value) {
        const attr = "data-" + String(key).replace(/[A-Z]/g, (ch) => "-" + ch.toLowerCase());
        attrs[attr] = String(value);
        return true;
      },
      get(_target, key) {
        const attr = "data-" + String(key).replace(/[A-Z]/g, (ch) => "-" + ch.toLowerCase());
        return attrs[attr];
      },
    });
  }
  set className(value) {
    this.classList.setFrom(value);
  }
  get className() {
    return this.attrs.class || "";
  }
  set textContent(value) {
    this._text = value == null ? "" : String(value);
    this.children = [];
  }
  get textContent() {
    if (this.children.length) return this.children.map((child) => child.textContent).join("");
    return this._text;
  }
  setAttribute(name, value) {
    this.attrs[name] = String(value);
    if (name === "class") this.classList.setFrom(value);
  }
  getAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null;
  }
  append(...nodes) {
    for (const node of nodes) this.adopt(node);
  }
  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }
  insertBefore(node, before) {
    this.adopt(node, before);
  }
  adopt(node, before) {
    if (node.parentElement) node.parentElement.children = node.parentElement.children.filter((child) => child !== node);
    node.parentElement = this;
    const index = before ? this.children.indexOf(before) : -1;
    if (index < 0) this.children.push(node);
    else this.children.splice(index, 0, node);
  }
  remove() {
    if (!this.parentElement) return;
    this.parentElement.children = this.parentElement.children.filter((child) => child !== this);
    this.parentElement = null;
  }
  addEventListener(type, fn) {
    (this.listeners[type] ||= []).push(fn);
  }
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] || []).filter((item) => item !== fn);
  }
  querySelector(sel) {
    return walk(this, sel)[0] || null;
  }
  querySelectorAll(sel) {
    return walk(this, sel);
  }
  closest(sel) {
    let node = this;
    while (node) {
      if (matches(node, sel)) return node;
      node = node.parentElement;
    }
    return null;
  }
  contains(node) {
    let current = node;
    while (current) {
      if (current === this) return true;
      current = current.parentElement;
    }
    return false;
  }
  focus() {}
  getBoundingClientRect() {
    return { width: 1280, height: 720, top: 0, left: 0, right: 1280, bottom: 720 };
  }
  click() {
    const event = {
      type: "click",
      target: this,
      bubbles: true,
      stopPropagation() { this.bubbles = false; },
      preventDefault() {},
    };
    let node = this;
    while (node) {
      event.currentTarget = node;
      for (const fn of node.listeners.click || []) fn(event);
      if (!event.bubbles) break;
      node = node.parentElement;
    }
  }
}

function walk(root, sel) {
  const found = [];
  const visit = (node) => {
    if (matches(node, sel)) found.push(node);
    for (const child of node.children) visit(child);
  };
  for (const child of root.children) visit(child);
  return found;
}

function matches(el, sel) {
  if (!el || !sel) return false;
  if (sel.startsWith(".")) return el.classList.contains(sel.slice(1));
  if (sel.startsWith("[") && sel.endsWith("]")) {
    const body = sel.slice(1, -1);
    const eq = body.indexOf("=");
    if (eq === -1) return Object.prototype.hasOwnProperty.call(el.attrs, body);
    const name = body.slice(0, eq);
    let value = body.slice(eq + 1);
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    return el.attrs[name] === value;
  }
  return el.tagName === sel.toUpperCase();
}

export function installDom() {
  const head = new El("head");
  const body = new El("body");
  const html = new El("html");
  html.append(head, body);
  const document = {
    documentElement: html,
    head,
    body,
    createElement: (tag) => new El(tag),
    createElementNS: (_ns, tag) => new El(tag),
    querySelector: (sel) => head.querySelector(sel) || body.querySelector(sel),
    querySelectorAll: (sel) => [...head.querySelectorAll(sel), ...body.querySelectorAll(sel)],
  };
  const window = {
    _l: {},
    addEventListener(type, fn) { (this._l[type] ||= []).push(fn); },
    removeEventListener(type, fn) { this._l[type] = (this._l[type] || []).filter((item) => item !== fn); },
    matchMedia() { return { matches: false, addEventListener() {}, removeEventListener() {} }; },
    dispatchKey(key, target) {
      const event = {
        key,
        repeat: false,
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        target: target || null,
        preventDefault() {},
      };
      for (const fn of this._l.keydown || []) fn(event);
    },
  };
  globalThis.document = document;
  globalThis.window = window;
  globalThis.matchMedia = window.matchMedia.bind(window);
  globalThis.localStorage = { getItem() { return null; }, setItem() {} };
  globalThis.requestAnimationFrame = undefined;
  globalThis.cancelAnimationFrame = undefined;
  globalThis.ResizeObserver = undefined;
  return { document, window, head, body };
}

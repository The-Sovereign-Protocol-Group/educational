/* Sandboxed code runner. One worker per run; the host terminates it on timeout.
 *
 * Protocol
 *   host -> worker: { code, tests: [{id,name,input,expected,hidden,perf,budgetMs}], perTestMs }
 *   worker -> host: { type: 'log' | 'start' | 'result' | 'fatal' | 'done', ... }
 *
 * Every test `input` / `expected` is a JS expression evaluated with direct eval *inside* the
 * closure that holds the learner's declarations, so tests can call anything the learner defined.
 */
"use strict";
(function () {
  var post = self.postMessage.bind(self);
  var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  var now = performance.now.bind(performance);
  var MAX_LOGS = 400;
  var logId = 0;
  var logCount = 0;
  var lineOffset = 2;
  var userLines = 0;

  /* ---------- value formatting (compact, node-like) ---------- */

  function isIdent(k) {
    return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k);
  }

  function inspect(v, depth, seen, top) {
    depth = depth || 0;
    seen = seen || [];
    var t = typeof v;
    if (v === null) return "null";
    if (t === "undefined") return "undefined";
    if (t === "string") return top ? v : JSON.stringify(v);
    if (t === "number") return Object.is(v, -0) ? "-0" : String(v);
    if (t === "bigint") return v + "n";
    if (t === "boolean") return String(v);
    if (t === "symbol") return v.toString();
    if (t === "function") return "[Function" + (v.name ? ": " + v.name : " (anonymous)") + "]";
    if (seen.indexOf(v) !== -1) return "[Circular]";
    if (v instanceof Error) return (top ? "" : "[") + v.name + ": " + v.message + (top ? "" : "]");
    if (v instanceof Date) return isNaN(v.getTime()) ? "Invalid Date" : v.toISOString();
    if (v instanceof RegExp) return String(v);
    if (v instanceof Promise) return "Promise { <pending> }";
    if (depth > 4) return Array.isArray(v) ? "[Array]" : "[Object]";
    var next = seen.concat([v]);
    var out, i;
    if (Array.isArray(v)) {
      out = [];
      for (i = 0; i < v.length && i < 100; i++) out.push(inspect(v[i], depth + 1, next));
      if (v.length > 100) out.push("... " + (v.length - 100) + " more items");
      return "[" + out.join(", ") + "]";
    }
    if (v instanceof Map) {
      out = [];
      v.forEach(function (val, key) {
        if (out.length < 50) out.push(inspect(key, depth + 1, next) + " => " + inspect(val, depth + 1, next));
      });
      return "Map(" + v.size + ") {" + (out.length ? " " + out.join(", ") + " " : "") + "}";
    }
    if (v instanceof Set) {
      out = [];
      v.forEach(function (val) {
        if (out.length < 50) out.push(inspect(val, depth + 1, next));
      });
      return "Set(" + v.size + ") {" + (out.length ? " " + out.join(", ") + " " : "") + "}";
    }
    var keys = Object.keys(v);
    var ctor = v.constructor && v.constructor.name;
    var prefix = ctor && ctor !== "Object" ? ctor + " " : "";
    if (!keys.length) return prefix + "{}";
    out = [];
    for (i = 0; i < keys.length && i < 50; i++) {
      var k = keys[i];
      var val;
      try {
        val = inspect(v[k], depth + 1, next);
      } catch (e) {
        val = "[Getter threw]";
      }
      out.push((isIdent(k) ? k : JSON.stringify(k)) + ": " + val);
    }
    return prefix + "{ " + out.join(", ") + " }";
  }

  function fmt(v) {
    var s;
    try {
      s = inspect(v, 0, [], false);
    } catch (e) {
      s = "[Unprintable value]";
    }
    return s.length > 600 ? s.slice(0, 600) + "\u2026" : s;
  }

  /* ---------- deep equality ---------- */

  function eq(a, b) {
    if (Object.is(a, b)) return true;
    if (typeof a === "number" && typeof b === "number") return a === b;
    if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (a instanceof Date || b instanceof Date) {
      return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
    }
    if (a instanceof Map || b instanceof Map) {
      if (!(a instanceof Map && b instanceof Map) || a.size !== b.size) return false;
      var ok = true;
      a.forEach(function (v, k) {
        if (!b.has(k) || !eq(v, b.get(k))) ok = false;
      });
      return ok;
    }
    if (a instanceof Set || b instanceof Set) {
      if (!(a instanceof Set && b instanceof Set) || a.size !== b.size) return false;
      var same = true;
      a.forEach(function (v) {
        if (!b.has(v)) same = false;
      });
      return same;
    }
    var ka = Object.keys(a);
    var kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var i = 0; i < ka.length; i++) {
      if (!Object.prototype.hasOwnProperty.call(b, ka[i]) || !eq(a[ka[i]], b[ka[i]])) return false;
    }
    return true;
  }

  /* ---------- console capture ---------- */

  function emitLog(level, args) {
    if (logCount >= MAX_LOGS) {
      if (logCount === MAX_LOGS) {
        logCount++;
        post({ type: "log", entry: { id: ++logId, level: "warn", text: "\u2026 console output truncated after " + MAX_LOGS + " lines" } });
      }
      return;
    }
    logCount++;
    var text = Array.prototype.map
      .call(args, function (a) {
        try {
          return inspect(a, 0, [], true);
        } catch (e) {
          return "[Unprintable value]";
        }
      })
      .join(" ");
    post({ type: "log", entry: { id: ++logId, level: level, text: text } });
  }

  ["log", "info", "warn", "error", "debug"].forEach(function (level) {
    console[level] = function () {
      emitLog(level, arguments);
    };
  });
  console.table = console.dir = console.trace = function () {
    emitLog("log", arguments);
  };
  console.assert = function (cond) {
    if (!cond) emitLog("error", ["Assertion failed:"].concat(Array.prototype.slice.call(arguments, 1)));
  };
  console.group = console.groupEnd = function () {};

  /* ---------- error + stack normalisation ---------- */

  var FRAME_RE = /(?:<anonymous>|> (?:Async)?Function):(\d+):(\d+)\)?\s*$/;

  function parseStack(stack) {
    var frames = [];
    var lines = String(stack || "").split("\n");
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var m = raw.match(FRAME_RE);
      if (!m) continue;
      var line = parseInt(m[1], 10) - lineOffset;
      var col = parseInt(m[2], 10);
      if (line < 1 || line > userLines) continue;
      var fn = "<anonymous>";
      var n = raw.match(/^\s*at\s+(?:async\s+)?(?:new\s+)?([^\s(]+)\s+\(/) || raw.match(/^\s*([^@\s]+)@/);
      if (n) fn = n[1];
      if (fn.indexOf("__") === 0) continue;
      if (fn === "eval") {
        if ((raw.match(/eval at/g) || []).length > 1) continue; // test-expression frame
        fn = "<top-level>";
      }
      frames.push({ fn: fn, line: line, col: col });
    }
    return frames;
  }

  function normalizeError(e) {
    var name = "Error";
    var message;
    var stack = "";
    if (e && typeof e === "object" && "message" in e) {
      name = String(e.name || "Error");
      message = String(e.message);
      stack = String(e.stack || "");
    } else {
      message = "Uncaught " + fmt(e);
    }
    var frames = parseStack(stack);
    return { name: name, message: message, frames: frames, line: frames.length ? frames[0].line : undefined };
  }

  function calibrate() {
    try {
      var lines = String(new Function("return new Error().stack")()).split("\n");
      for (var i = 0; i < lines.length; i++) {
        var m = lines[i].match(FRAME_RE);
        if (m) {
          lineOffset = parseInt(m[1], 10) - 1; // the probe body sits on line 1
          break;
        }
      }
    } catch (e) {
      /* keep default */
    }
  }

  /* ---------- sandbox hardening ---------- */

  function lockdown() {
    [
      "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "indexedDB",
      "caches", "BroadcastChannel", "Worker", "SharedWorker", "WebTransport", "navigator",
    ].forEach(function (n) {
      try {
        Object.defineProperty(self, n, { value: undefined, configurable: true, writable: true });
      } catch (e) {
        /* some globals are non-configurable; ignore */
      }
    });
    try {
      self.postMessage = undefined;
    } catch (e) {
      /* ignore */
    }
  }

  self.addEventListener("unhandledrejection", function (ev) {
    ev.preventDefault();
    var r = ev.reason;
    emitLog("error", ["Unhandled promise rejection:", r instanceof Error ? r.name + ": " + r.message : r]);
  });
  self.addEventListener("error", function (ev) {
    ev.preventDefault();
    emitLog("error", ["Uncaught " + (ev.message || "error")]);
  });

  /* ---------- run ---------- */

  var TIMEOUT = {};

  function withTimeout(value, ms) {
    var timer;
    var guard = new Promise(function (_, reject) {
      timer = setTimeout(function () {
        reject(TIMEOUT);
      }, ms);
    });
    return Promise.race([Promise.resolve(value), guard]).then(
      function (v) {
        clearTimeout(timer);
        return v;
      },
      function (e) {
        clearTimeout(timer);
        throw e;
      },
    );
  }

  self.onmessage = async function (ev) {
    self.onmessage = null;
    var msg = ev.data;
    var started = now();
    userLines = String(msg.code).split("\n").length;
    calibrate();
    lockdown();

    var evaluate;
    var phase = "syntax";
    try {
      var fn = new AsyncFunction(msg.code + "\n;return function (__e) { return eval(__e); };");
      phase = "runtime";
      evaluate = await fn();
    } catch (e) {
      post({ type: "fatal", kind: phase === "syntax" ? "syntax" : "runtime", error: normalizeError(e) });
      post({ type: "done", totalMs: now() - started });
      return;
    }

    var tests = msg.tests || [];
    for (var i = 0; i < tests.length; i++) {
      var t = tests[i];
      post({ type: "start", testId: t.id });
      var status = "pass";
      var actualStr = "";
      var expectedStr = "";
      var error = undefined;
      var ms = 0;
      var expected;
      var expectedOk = true;
      try {
        expected = await evaluate("(" + t.expected + "\n)");
        expectedStr = fmt(expected);
      } catch (e) {
        expectedOk = false;
        status = "error";
        error = normalizeError(e);
        expectedStr = "(invalid expectation)";
      }
      if (expectedOk) {
        var s = now();
        try {
          var actual = await withTimeout(evaluate("(" + t.input + "\n)"), msg.perTestMs || 1500);
          ms = now() - s;
          actualStr = fmt(actual);
          status = eq(actual, expected) ? "pass" : "fail";
        } catch (e) {
          ms = now() - s;
          if (e === TIMEOUT) {
            status = "timeout";
            actualStr = "(did not settle in " + (msg.perTestMs || 1500) + "ms)";
          } else {
            status = "error";
            error = normalizeError(e);
            actualStr = error.name + ": " + error.message;
          }
        }
      }
      post({
        type: "result",
        result: {
          id: t.id, name: t.name, input: t.input, expected: expectedStr, actual: actualStr,
          status: status, hidden: !!t.hidden, perf: !!t.perf, budgetMs: t.budgetMs, ms: ms, error: error,
        },
      });
    }
    post({ type: "done", totalMs: now() - started });
  };

  post({ type: "ready" });
})();

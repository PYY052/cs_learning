/* ============================================================
   mindmap.js  知识地图 · 关卡卷轴
   八门课 = 八个关卡，横向排成一条可以走的路
   地图 / 列表双视图，进度与错题来自 localStorage
   ============================================================ */

(function () {
  "use strict";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]; }); }

  function stats() {
    var store = window.CSStore;
    var prog = store ? store.getProgress() : { read: {}, quiz: {}, last: null };
    var rows = SITE.courses.map(function (c) {
      var total = c.chapters.reduce(function (s, ch) { return s + ch.points.length; }, 0);
      var read = store ? store.readCount(c.id) : 0;
      var quiz = prog.quiz[c.id];
      return {
        course: c,
        total: total,
        read: read,
        pct: total ? Math.round((read / total) * 100) : 0,
        wrong: quiz ? Math.max(0, quiz.total - quiz.right) : 0,
        done: total > 0 && read >= total
      };
    });
    return { rows: rows, last: prog.last };
  }

  function build() {
    var track = $("#map-track");
    var list = $("#map-list");
    if (!track) return;

    var data = stats();
    var rows = data.rows;
    var doneCount = rows.filter(function (r) { return r.done; }).length;

    /* 当前关：上次停留的课，否则第一个未完成 */
    var nowId = data.last ? data.last.id : null;
    if (!nowId) {
      var firstUndone = rows.filter(function (r) { return !r.done; })[0];
      nowId = firstUndone ? firstUndone.course.id : rows[0].course.id;
    }

    var totalPoints = rows.reduce(function (s, r) { return s + r.total; }, 0);
    var readPoints = rows.reduce(function (s, r) { return s + r.read; }, 0);
    var overall = totalPoints ? Math.round((readPoints / totalPoints) * 100) : 0;

    /* ---- 地图视图 ---- */
    track.innerHTML = rows.map(function (r, i) {
      var state = r.done ? "done" : (r.course.id === nowId ? "now" : "open");
      var label = { done: "已通关", now: "进行中 " + r.read + "/" + r.total, open: "可进入" }[state];
      return '<a class="level ' + state + '" href="' + r.course.file + '" data-id="' + r.course.id + '" data-i="' + i + '">' +
        (r.wrong ? '<span class="err-dot" title="有错题"></span>' : "") +
        '<div class="lv-no"><span>关卡 ' + pad2(i + 1) + "</span><span>" + esc((SITE.categories.filter(function (c) { return c.key === r.course.category; })[0] || {}).label || "") + "</span></div>" +
        "<h4>" + esc(r.course.title) + "</h4>" +
        '<div class="lv-meta">' + label + " · " + r.course.chapters.length + " 章</div>" +
        '<div class="lv-bar"><i style="width:' + r.pct + '%"></i></div>' +
        "</a>";
    }).join("");

    /* ---- 列表视图 ---- */
    if (list) {
      list.innerHTML = rows.map(function (r, i) {
        var state = r.done ? "done" : (r.course.id === nowId ? "now" : "open");
        var label = { done: "已通关", now: "进行中", open: "可进入" }[state];
        return '<a class="mrow" href="' + r.course.file + '">' +
          "<i>" + pad2(i + 1) + "</i>" +
          "<b>" + esc(r.course.title) + "</b>" +
          "<em>" + r.read + " / " + r.total + " 点 · " + r.pct + "%" + (r.wrong ? " · 错 " + r.wrong : "") + "</em>" +
          '<span class="st ' + (state === "now" ? "now" : "") + '">' + label + "</span>" +
          "</a>";
      }).join("");
    }

    /* ---- HUD ---- */
    var hudNo = $("#hud-no");
    var hudPct = $("#hud-pct");
    var hudNow = $("#hud-now");
    var currentIdx = rows.findIndex ? rows.findIndex(function (r) { return r.course.id === nowId; }) : 0;

    function setHud(i) {
      var r = rows[i];
      if (!r) return;
      if (hudNo) hudNo.textContent = pad2(i + 1) + " / " + pad2(rows.length) + " 关卡";
      if (hudPct) hudPct.textContent = "已走 " + overall + "%";
      if (hudNow) hudNow.textContent = "当前：" + r.course.title + " · " + (data.last && data.last.id === r.course.id ? "第 " + pad2((data.last.ch || 0) + 1) + " 章" : "尚未开始");
      $all(".map-mini i").forEach(function (el, k) {
        el.className = k === i ? "on" : (rows[k].pct > 0 ? "half" : "");
      });
    }
    setHud(currentIdx < 0 ? 0 : currentIdx);

    /* ---- 小地图 ---- */
    var mini = $("#map-mini");
    if (mini) {
      mini.innerHTML = rows.map(function () { return "<i></i>"; }).join("");
      setHud(currentIdx < 0 ? 0 : currentIdx);
    }

    /* ---- 横向滚动：拖动 + 滚轮 + HUD 跟随 ---- */
    var scroll = $("#map-scroll");
    if (scroll) {
      var down = false, startX = 0, startLeft = 0, moved = 0;

      scroll.addEventListener("mousedown", function (e) {
        down = true;
        moved = 0;
        startX = e.pageX;
        startLeft = scroll.scrollLeft;
        scroll.classList.add("dragging");
      });
      window.addEventListener("mouseup", function () {
        down = false;
        scroll.classList.remove("dragging");
      });
      scroll.addEventListener("mousemove", function (e) {
        if (!down) return;
        e.preventDefault();
        var dx = e.pageX - startX;
        moved = Math.abs(dx);
        scroll.scrollLeft = startLeft - dx;
      });
      /* 拖动结束时不要触发点击 */
      scroll.addEventListener("click", function (e) {
        if (moved > 6) { e.preventDefault(); e.stopPropagation(); moved = 0; }
      }, true);

      scroll.addEventListener("wheel", function (e) {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          scroll.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }, { passive: false });

      var raf = false;
      scroll.addEventListener("scroll", function () {
        if (raf) return;
        raf = true;
        window.requestAnimationFrame(function () {
          var cards = $all(".level", track);
          var mid = scroll.scrollLeft + scroll.clientWidth / 2;
          var best = 0, bestD = Infinity;
          cards.forEach(function (el, i) {
            var c = el.offsetLeft + el.offsetWidth / 2;
            var d = Math.abs(c - mid);
            if (d < bestD) { bestD = d; best = i; }
          });
          setHud(best);
          raf = false;
        });
      }, { passive: true });
    }

    /* ---- 视图切换 ---- */
    var mapPane = $("#map-pane");
    $all(".view-switch button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var view = btn.getAttribute("data-view");
        $all(".view-switch button").forEach(function (b) { b.classList.toggle("on", b === btn); });
        if (mapPane) mapPane.style.display = view === "map" ? "" : "none";
        if (list) list.classList.toggle("show", view === "list");
        try { localStorage.setItem("cs_map_view", view); } catch (e) {}
      });
    });

    /* 记住上次的视图 */
    var saved = "map";
    try { saved = localStorage.getItem("cs_map_view") || "map"; } catch (e) {}
    if (saved === "list") {
      var b = $('.view-switch button[data-view="list"]');
      if (b) b.click();
    }
  }

  document.addEventListener("DOMContentLoaded", build);
})();
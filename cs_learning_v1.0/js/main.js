/* ============================================================
   main.js  CS Knowledge Hub
   导航 / 命令面板 / 卡片 / 三栏详情 / 进度存储 / 页脚
   数据来源：js/data.js（SITE、SITE_NAV）
   ============================================================ */

(function () {
  "use strict";

  /* ---------- 0. 小工具 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function pointTitle(p) { return (p && typeof p === "object") ? p.t : p; }
  function pointDesc(p) { return (p && typeof p === "object") ? (p.d || "") : ""; }

  function currentFile() {
    var name = location.pathname.split("/").pop();
    return name || "index.html";
  }

  function courseById(id) {
    return SITE.courses.filter(function (c) { return c.id === id; })[0];
  }

  /* ---------- 1. 本地存储 ---------- */
  var mem = { user: null, favs: null, progress: null };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* file:// 受限于隐私设置时忽略 */ }
  }

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  var CSStore = {
    /* 用户 */
    getUser: function () { return read("cs_user", mem.user); },
    setUser: function (u) { mem.user = u; write("cs_user", u); },
    logout: function () {
      mem.user = null;
      try { localStorage.removeItem("cs_user"); } catch (e) {}
    },

    /* 收藏 */
    getFavs: function () {
      var v = read("cs_fav", null);
      if (Array.isArray(v)) { mem.favs = v; return v; }
      return mem.favs || [];
    },
    isFav: function (id) { return this.getFavs().indexOf(id) !== -1; },
    toggleFav: function (id) {
      var list = this.getFavs().slice();
      var i = list.indexOf(id);
      if (i === -1) { list.push(id); } else { list.splice(i, 1); }
      mem.favs = list;
      write("cs_fav", list);
      return i === -1;
    },

    /* 学习进度：read=已读知识点键，last=上次位置，quiz=测验成绩，days=学习日期 */
    getProgress: function () {
      var p = read("cs_progress", null) || mem.progress;
      if (!p) { p = { read: {}, last: null, quiz: {}, days: [] }; }
      p.read = p.read || {};
      p.quiz = p.quiz || {};
      p.days = p.days || [];
      mem.progress = p;
      return p;
    },
    saveProgress: function (p) { mem.progress = p; write("cs_progress", p); },

    markRead: function (courseId, key) {
      var p = this.getProgress();
      var full = courseId + ":" + key;
      if (p.read[full]) return false;
      p.read[full] = 1;
      var t = todayKey();
      if (p.days.indexOf(t) === -1) p.days.push(t);
      this.saveProgress(p);
      return true;
    },
    isRead: function (courseId, key) {
      return !!this.getProgress().read[courseId + ":" + key];
    },
    readCount: function (courseId) {
      var p = this.getProgress(), n = 0, k;
      for (k in p.read) {
        if (p.read.hasOwnProperty(k) && k.indexOf(courseId + ":") === 0) n++;
      }
      return n;
    },
    totalPoints: function (courseId) {
      var c = courseById(courseId);
      if (!c) return 0;
      return c.chapters.reduce(function (s, ch) { return s + ch.points.length; }, 0);
    },
    setLast: function (courseId, chIdx, pIdx) {
      var p = this.getProgress();
      p.last = { id: courseId, ch: chIdx, p: pIdx, time: Date.now() };
      var t = todayKey();
      if (p.days.indexOf(t) === -1) p.days.push(t);
      this.saveProgress(p);
    },
    getLast: function () { return this.getProgress().last; },

    saveQuiz: function (courseId, right, total) {
      var p = this.getProgress();
      p.quiz[courseId] = { right: right, total: total, time: Date.now() };
      this.saveProgress(p);
    },
    wrongCount: function () {
      var p = this.getProgress(), n = 0, k;
      for (k in p.quiz) {
        if (p.quiz.hasOwnProperty(k)) n += Math.max(0, p.quiz[k].total - p.quiz[k].right);
      }
      return n;
    },
    streak: function () {
      var days = this.getProgress().days.slice().sort();
      if (!days.length) return 0;
      var set = {}, i;
      for (i = 0; i < days.length; i++) set[days[i]] = 1;
      var d = new Date();
      var key = function (dt) { return dt.getFullYear() + "-" + pad2(dt.getMonth() + 1) + "-" + pad2(dt.getDate()); };
      if (!set[key(d)]) {
        d.setDate(d.getDate() - 1);
        if (!set[key(d)]) return 0;
      }
      var n = 0;
      while (set[key(d)]) { n++; d.setDate(d.getDate() - 1); }
      return n;
    }
  };
  window.CSStore = CSStore;

  /* ---------- 2. 顶栏 ---------- */
  function isCoursePage(file) {
    return SITE.courses.some(function (c) { return c.file === file; });
  }

  function renderNav() {
    var host = $("#site-header");
    if (!host) return;

    var file = currentFile();
    var user = CSStore.getUser();
    var html = '<div class="wrap nav">';

    html += '<a class="logo" href="index.html"><span class="logo-mark">CS</span><span>' + esc(SITE.name) + "</span></a>";

    html += '<ul class="nav-list">';
    /* 首页 */
    html += '<li class="nav-item' + (file === "index.html" ? " active" : "") + '"><a class="nav-link" href="index.html">首页</a></li>';

    /* 课程中心：三级 */
    html += '<li class="nav-item' + (isCoursePage(file) || file === "courses.html" ? " active" : "") + '">';
    html += '<a class="nav-link" href="courses.html">课程中心</a>';
    html += '<ul class="drop">';
    SITE.courses.forEach(function (c) {
      html += '<li class="has-sub"><a href="' + c.file + '">' + esc(c.title) + "</a><ul class='sub'>";
      c.chapters.forEach(function (ch, ci) {
        html += '<li class="has-sub"><a href="' + c.file + "#ch-" + ci + '">' + esc(ch.title) + "</a><ul class='sub'>";
        ch.points.forEach(function (p, pi) {
          html += '<li><a href="' + c.file + "#ch-" + ci + "-p-" + pi + '">' + esc(pointTitle(p)) + "</a></li>";
        });
        html += "</ul></li>";
      });
      html += "</ul></li>";
    });
    html += "</ul></li>";

    /* 其余 */
    html += '<li class="nav-item' + (file === "mindmap.html" ? " active" : "") + '"><a class="nav-link" href="mindmap.html">知识地图</a></li>';
    html += '<li class="nav-item' + (file === "favorites.html" ? " active" : "") + '"><a class="nav-link" href="favorites.html">我的收藏</a></li>';
    html += '<li class="nav-item' + (file === "contact.html" ? " active" : "") + '"><a class="nav-link" href="contact.html">留言</a></li>';
    html += "</ul>";

    /* 右侧 */
    html += '<div class="nav-actions">';
    html += '<button class="kbd-btn" id="cmd-open" type="button"><i>Ctrl</i> K<span style="opacity:.55">搜索知识点</span></button>';
    if (user) {
      html += '<span class="nav-user">' + esc(user.name) + ' · <a href="javascript:void(0)" id="logout-link">退出</a></span>';
    } else {
      html += '<a class="btn-quiet" href="login.html">登录 / 注册</a>';
    }
    html += "</div></div>";

    host.innerHTML = html;

    var out = $("#logout-link");
    if (out) {
      out.addEventListener("click", function () {
        if (confirm("确定退出登录吗？")) { CSStore.logout(); location.href = "index.html"; }
      });
    }
    var open = $("#cmd-open");
    if (open) open.addEventListener("click", window.CSCommand && window.CSCommand.open);
  }

  /* ---------- 3. 页脚 ---------- */
  function renderFooter() {
    var host = $("#site-footer");
    if (!host) return;
    var year = new Date().getFullYear();
    var html = '<div class="wrap">';
    html += '<div class="foot-grid">';
    html += "<div><h4>" + esc(SITE.name) + "</h4><p>" + esc(SITE.slogan) + "。八门核心课，一条从晶体管到 Transformer 的线。</p></div>";
    html += "<div><h4>页面</h4><ul>";
    SITE_NAV.forEach(function (n) { html += '<li><a href="' + n.file + '">' + esc(n.label) + "</a></li>"; });
    html += "</ul></div>";
    html += "<div><h4>课程</h4><ul>";
    SITE.courses.forEach(function (c) { html += '<li><a href="' + c.file + '">' + esc(c.title) + "</a></li>"; });
    html += "</ul></div>";
    html += "</div>";
    html += '<div class="foot-bottom"><span>© ' + year + " " + esc(SITE.name) + "</span><span>Web 前端设计与开发 · 课程作品</span></div>";
    html += "</div>";
    host.innerHTML = html;
  }

  /* ---------- 4. 命令面板 ---------- */
  var Command = (function () {
    var box, input, list, items = [], filtered = [], cursor = 0, built = false;

    function buildIndex() {
      items = [];
      SITE.courses.forEach(function (c) {
        items.push({ label: c.title, meta: "课程 · " + c.chapters.length + " 章", href: c.file });
        c.chapters.forEach(function (ch, ci) {
          items.push({ label: ch.title, meta: c.title + " · 第 " + (ci + 1) + " 章", href: c.file + "#ch-" + ci });
          ch.points.forEach(function (p, pi) {
            items.push({
              label: pointTitle(p),
              meta: c.title + " / " + ch.title,
              href: c.file + "#ch-" + ci + "-p-" + pi,
              raw: [pointTitle(p), pointDesc(p), ch.title, c.title, c.keywords.join(" ")].join(" ").toLowerCase()
            });
          });
        });
      });
      built = true;
    }

    function mount() {
      if (box) return;
      box = document.createElement("div");
      box.className = "cmd-mask";
      box.innerHTML =
        '<div class="cmd-box">' +
        '<input class="cmd-input" type="text" placeholder="搜索课程、章节或知识点，回车直达" aria-label="搜索">' +
        '<div class="cmd-list"></div>' +
        '<div class="cmd-hint">↑ ↓ 选择　ENTER 打开　ESC 关闭</div>' +
        "</div>";
      document.body.appendChild(box);

      input = $(".cmd-input", box);
      list = $(".cmd-list", box);

      box.addEventListener("click", function (e) { if (e.target === box) close(); });
      input.addEventListener("input", function () { render(input.value); });
      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") { e.preventDefault(); cursor = Math.min(cursor + 1, filtered.length - 1); paint(); }
        else if (e.key === "ArrowUp") { e.preventDefault(); cursor = Math.max(cursor - 1, 0); paint(); }
        else if (e.key === "Enter") {
          e.preventDefault();
          if (filtered[cursor]) { location.href = filtered[cursor].href; }
        } else if (e.key === "Escape") { close(); }
      });
    }

    function render(q) {
      q = (q || "").trim().toLowerCase();
      if (!q) {
        filtered = items.slice(0, 12);
      } else {
        filtered = items.filter(function (it) {
          return (it.raw || it.label.toLowerCase()).indexOf(q) !== -1;
        }).slice(0, 40);
      }
      cursor = 0;
      paint();
    }

    function paint() {
      if (!filtered.length) {
        list.innerHTML = '<div class="cmd-empty">没有匹配结果，换个关键词试试。</div>';
        return;
      }
      list.innerHTML = filtered.map(function (it, i) {
        return '<div class="cmd-item' + (i === cursor ? " on" : "") + '" data-i="' + i + '"><b>' + esc(it.label) + "</b><em>" + esc(it.meta) + "</em></div>";
      }).join("");

      $all(".cmd-item", list).forEach(function (el) {
        el.addEventListener("click", function () {
          location.href = filtered[Number(el.getAttribute("data-i"))].href;
        });
        el.addEventListener("mouseenter", function () { cursor = Number(el.getAttribute("data-i")); paint(); });
      });

      var on = $(".cmd-item.on", list);
      if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
    }

    function open() {
      mount();
      if (!built) buildIndex();
      box.classList.add("show");
      input.value = "";
      render("");
      setTimeout(function () { input.focus(); }, 30);
    }

    function close() { if (box) box.classList.remove("show"); }

    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (box && box.classList.contains("show")) { close(); } else { open(); }
      }
    });

    return { open: open, close: close };
  })();
  window.CSCommand = Command;

  /* ---------- 5. 课程卡片（Bento） ---------- */
  var CAT_LABEL = {};
  (SITE.categories || []).forEach(function (c) { CAT_LABEL[c.key] = c.label; });

  function renderCourseCards(sel, category) {
    var host = $(sel);
    if (!host) return;

    var list = SITE.courses.filter(function (c) {
      return !category || category === "all" || c.category === category;
    });

    host.innerHTML = list.map(function (c) {
      var idx = SITE.courses.indexOf(c) + 1;
      var total = c.chapters.reduce(function (s, ch) { return s + ch.points.length; }, 0);
      var read = CSStore.readCount(c.id);
      var pct = total ? Math.round((read / total) * 100) : 0;
      var fav = CSStore.isFav(c.id);
      var hero = idx % 4 === 1 ? " hero" : "";

      return '<article class="bcard' + hero + (fav ? " is-fav" : "") + '" data-id="' + c.id + '">' +
        '<div class="bcard-top"><span class="bcard-no">' + pad2(idx) + '</span>' +
        '<span class="bcard-cat">' + esc(CAT_LABEL[c.category] || "") + "</span></div>" +
        "<h3><a href=\"" + c.file + '">' + esc(c.title) + "</a></h3>" +
        "<p>" + esc(c.summary) + "</p>" +
        '<div class="bcard-meta">' +
        "<span>" + c.chapters.length + " 章 / " + total + " 点 · 已读 " + pct + "%</span>" +
        '<button class="fav-btn' + (fav ? " on" : "") + '" data-id="' + c.id + '" type="button">' + (fav ? "★ 已收藏" : "☆ 收藏") + "</button>" +
        "</div></article>";
    }).join("");

    /* 末尾补一格提示，避免 Bento 网格出现空洞 */
    host.innerHTML += '<a class="bcard cta" href="mindmap.html">' +
      '<div class="bcard-top"><span class="bcard-no">GO</span><span class="bcard-cat">MAP</span></div>' +
      "<h3>不知道从哪开始？</h3>" +
      "<p>八门课排成一条路，按关卡走，走完一门亮一节。</p>" +
      '<div class="bcard-meta"><span>打开知识地图 →</span></div></a>';

    $all(".fav-btn", host).forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        var id = btn.getAttribute("data-id");
        var on = CSStore.toggleFav(id);
        btn.textContent = on ? "★ 已收藏" : "☆ 收藏";
        btn.className = "fav-btn" + (on ? " on" : "");
        var card = btn.closest(".bcard");
        if (card) card.classList.toggle("is-fav", on);
      });
    });
  }
  window.renderCourseCards = renderCourseCards;

  /* ---------- 6. 课程详情：三栏 ---------- */
  var LV = function (p) {
    if (p && p.code) return { cls: "lv-calc", text: "计算" };
    if (p && p.tip) return { cls: "lv-core", text: "核心" };
    if (p && p.figure) return { cls: "lv-adv", text: "进阶" };
    return { cls: "lv-ext", text: "延伸" };
  };

  function renderRail(course) {
    var host = $("#course-tree");
    if (!host) return;
    var total = course.chapters.reduce(function (s, ch) { return s + ch.points.length; }, 0);
    var read = CSStore.readCount(course.id);
    var pct = total ? Math.round((read / total) * 100) : 0;

    var html = '<div class="rail-head">' +
      '<div class="lb">目录 / CONTENTS</div>' +
      "<h2>" + esc(course.title) + "</h2>" +
      '<div class="rail-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="mono" style="font-size:9px;color:var(--paper-38);margin-top:8px">' + read + " / " + total + " 点 · " + pct + "%</div>" +
      "</div>";

    course.chapters.forEach(function (ch, ci) {
      var done = ch.points.filter(function (_, pi) { return CSStore.isRead(course.id, ci + "-" + pi); }).length;
      var cls = "rail-ch" + (ci === 0 ? " open" : "") + (done === ch.points.length ? " done" : "");
      html += '<div class="' + cls + '">';
      html += '<button type="button"><i>' + pad2(ci + 1) + " </i><span>" + esc(ch.title) + "</span></button>";
      html += '<div class="rail-points">';
      ch.points.forEach(function (p, pi) {
        var r = CSStore.isRead(course.id, ci + "-" + pi);
        html += '<a href="#ch-' + ci + "-p-" + pi + '" class="' + (r ? "read" : "") + '">' + esc(pointTitle(p)) + "</a>";
      });
      html += "</div></div>";
    });

    host.innerHTML = html;

    $all(".rail-ch > button", host).forEach(function (btn) {
      btn.addEventListener("click", function () {
        btn.parentElement.classList.toggle("open");
      });
    });
  }

  function renderArticle(course) {
    var host = $("#course-main");
    if (!host) return;

    var total = course.chapters.reduce(function (s, ch) { return s + ch.points.length; }, 0);
    var read = CSStore.readCount(course.id);
    var fav = CSStore.isFav(course.id);
    var heroIdx = SITE.courses.indexOf(course) + 1;

    var html = '<div class="article-head">';
    html += '<div class="kicker">' + esc(CAT_LABEL[course.category] || "") + " / 第 " + pad2(heroIdx) + " 门 / " + course.chapters.length + " 章</div>";
    html += "<h1>" + esc(course.title) + "</h1>";
    html += '<p class="lead">' + esc(course.summary) + "</p>";
    html += '<div class="head-tools">';
    (course.keywords || []).forEach(function (k) { html += '<span class="tag">' + esc(k) + "</span>"; });
    html += '<button class="fav-btn' + (fav ? " on" : "") + '" id="detail-fav" type="button">' + (fav ? "★ 已收藏" : "☆ 收藏本课程") + "</button>";
    html += "</div>";

    html += '<div class="media-box">';
    html += '<video controls preload="none" src="media/video.mp4" aria-label="课程导览片"></video>';
    html += "</div>";
    html += "</div>";

    course.chapters.forEach(function (ch, ci) {
      html += '<section class="chapter" id="ch-' + ci + '" data-ch="' + ci + '">';
      html += '<div class="chapter-h"><i>' + pad2(ci + 1) + "</i><h2>" + esc(ch.title) + "</h2></div>";
      if (ch.desc) html += '<p class="chapter-desc">' + esc(ch.desc) + "</p>";

      ch.points.forEach(function (p, pi) {
        var t = pointTitle(p), d = pointDesc(p);
        var lv = LV(p);
        var bullets = (p && p.points) || [];
        html += '<article class="point" id="ch-' + ci + "-p-" + pi + '" data-key="' + ci + "-" + pi + '">';
        html += '<div class="point-h"><span class="n">' + pad2(ci + 1) + "." + (pi + 1) + '</span><h3>' + esc(t) + "</h3>";
        html += '<span class="lv ' + lv.cls + '">' + lv.text + "</span></div>";
        if (d) html += "<p>" + esc(d) + "</p>";
        if (bullets.length) {
          html += '<ul class="bullets">';
          bullets.forEach(function (b) { html += "<li>" + esc(b) + "</li>"; });
          html += "</ul>";
        }
        if (p && p.code) {
          html += '<div class="p-code">';
          if (p.codeLabel) html += '<div class="p-code-lb">' + esc(p.codeLabel) + "</div>";
          html += "<pre><code>" + esc(p.code) + "</code></pre></div>";
        }
        if (p && p.figure) html += '<div class="p-figure">' + p.figure + "</div>";
        if (p && p.tip) html += '<div class="p-tip"><b>易错</b>' + esc(p.tip) + "</div>";
        html += "</article>";
      });

      html += "</section>";
    });

    html += '<div class="quiz-box" id="quiz-box"></div>';
    host.innerHTML = html;

    var favBtn = $("#detail-fav", host);
    if (favBtn) {
      favBtn.addEventListener("click", function () {
        var on = CSStore.toggleFav(course.id);
        favBtn.textContent = on ? "★ 已收藏" : "☆ 收藏本课程";
        favBtn.className = "fav-btn" + (on ? " on" : "");
      });
    }

    if (window.renderQuiz) window.renderQuiz(course, "#quiz-box");
    updateAsideStats(course, read, total);
  }

  function updateAsideStats(course, read, total) {
    var kv = $("#aside-read");
    if (kv) kv.textContent = read + " / " + total;
    var bar = $("#aside-bar");
    if (bar) bar.style.width = (total ? Math.round((read / total) * 100) : 0) + "%";
    var pct = $("#aside-pct");
    if (pct) pct.textContent = (total ? Math.round((read / total) * 100) : 0) + "%";
  }

  /* 滚动到知识点时标记已读（进度数据线） */
  function watchPoints(course) {
    var pts = $all(".point");
    if (!pts.length || !("IntersectionObserver" in window)) return;

    var io = new IntersectionObserver(function (entries) {
      var changed = false;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var key = en.target.getAttribute("data-key");
        var ci = Number(key.split("-")[0]);
        if (CSStore.markRead(course.id, key)) changed = true;
        CSStore.setLast(course.id, ci, Number(key.split("-")[1]));
        en.target.classList.add("seen");
      });
      if (changed) {
        var read = CSStore.readCount(course.id);
        var total = course.chapters.reduce(function (s, ch) { return s + ch.points.length; }, 0);
        updateAsideStats(course, read, total);
        var railBar = $(".rail-bar i");
        if (railBar) railBar.style.width = (total ? Math.round((read / total) * 100) : 0) + "%";
      }
    }, { rootMargin: "-20% 0px -55% 0px", threshold: 0.1 });

    pts.forEach(function (p) { io.observe(p); });
  }

  function renderDetail(course) {
    renderRail(course);
    renderArticle(course);
    watchPoints(course);
    CSStore.setLast(course.id, 0, 0);
    renderStepbar(course);
    initReadbar();
  }
  window.renderDetail = renderDetail;
  window.renderCourseTree = function (course) { renderRail(course); };

  /* 上一章 / 下一章 */
  function renderStepbar(course) {
    var host = $("#stepbar");
    if (!host) return;
    var idx = SITE.courses.indexOf(course);
    var prev = SITE.courses[idx - 1];
    var next = SITE.courses[idx + 1];
    var total = course.chapters.reduce(function (s, ch) { return s + ch.points.length; }, 0);
    host.innerHTML =
      '<span>' + (prev ? '<a href="' + prev.file + '">← ' + esc(prev.title) + "</a>" : '<a href="courses.html">← 课程总览</a>') + "</span>" +
      '<span class="mid">' + pad2(idx + 1) + " / " + pad2(SITE.courses.length) + '<span style="color:var(--paper-38)">·</span>' + total + " 个知识点</span>" +
      '<span class="right">' + (next ? '<a href="' + next.file + '">' + esc(next.title) + " →</a>" : '<a href="mindmap.html">去看知识地图 →</a>') + "</span>";
  }

  /* 阅读进度条：不支持 scroll() 时间轴时用 JS 兜底 */
  function initReadbar() {
    var bar = $(".readbar");
    if (!bar) return;
    if (window.CSS && CSS.supports && CSS.supports("animation-timeline", "scroll()")) return;
    bar.style.animation = "none";
    var tick = false;
    window.addEventListener("scroll", function () {
      if (tick) return;
      tick = true;
      window.requestAnimationFrame(function () {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4) + ")";
        tick = false;
      });
    }, { passive: true });
  }

  /* ---------- 7. 首页数据格 ---------- */
  function renderCells() {
    var host = $("#home-cells");
    if (!host) return;

    var last = CSStore.getLast();
    var course = last ? courseById(last.id) : null;
    var streak = CSStore.streak();
    var wrong = CSStore.wrongCount();

    var html = "";

    if (course) {
      var total = course.chapters.reduce(function (s, ch) { return s + ch.points.length; }, 0);
      var read = CSStore.readCount(course.id);
      var pct = total ? Math.round((read / total) * 100) : 0;
      html += "<div>" +
        '<div class="cell-lb">继续上次</div>' +
        '<div class="cell-num">' + esc(course.title) + " · 第 " + pad2((last.ch || 0) + 1) + " 章</div>" +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="cell-foot">' + read + " / " + total + " 个知识点已读 · " + pct + '%</div>' +
        "</div>";
    } else {
      html += "<div>" +
        '<div class="cell-lb">继续上次</div>' +
        '<div class="cell-num">还没有记录</div>' +
        '<div class="bar"><i style="width:0"></i></div>' +
        '<div class="cell-foot">从第 01 门开始，读到哪就记在哪</div>' +
        "</div>";
    }

    html += '<div><div class="cell-lb">连续学习</div><div class="cell-num' + (streak > 0 ? " hl" : "") + '">' + streak + "<small> 天</small></div>" +
      '<div class="cell-foot">' + (streak ? "保持住" : "今天还没开始") + "</div></div>";

    html += '<div><div class="cell-lb">错题待复习</div><div class="cell-num">' + wrong + "<small> 题</small></div>" +
      '<div class="cell-foot">' + (wrong ? '<a href="favorites.html">去复习 →</a>' : "做一次随堂测验试试") + "</div></div>";

    host.innerHTML = html;
  }
  window.renderCells = renderCells;

  /* ---------- 8. 返回顶部 ---------- */
  function initBackTop() {
    var btn = $(".back-top");
    if (!btn) return;
    window.addEventListener("scroll", function () {
      btn.classList.toggle("show", window.scrollY > 400);
    }, { passive: true });
    btn.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
  }

  /* ---------- 9. 启动 ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    renderNav();
    renderFooter();
    initBackTop();
    renderCells();
  });
})();
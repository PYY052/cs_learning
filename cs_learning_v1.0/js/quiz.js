/* ============================================================
   quiz.js  随堂测验：渲染、判分、把成绩写进进度数据
   ============================================================ */

(function () {
  "use strict";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function letter(i) { return String.fromCharCode(65 + i); }

  function renderQuiz(course, mountSel) {
    var box = $(mountSel || "#quiz-box");
    if (!box || !course || !course.quiz) return;

    box.innerHTML = '<h3>随堂测验</h3><div class="quiz-sub">' +
      course.quiz.length + " 题 · 提交后即出解析，成绩计入进度</div>";

    course.quiz.forEach(function (item, qi) {
      var el = document.createElement("div");
      el.className = "quiz-item";
      el.dataset.answer = item.answer;

      var opts = item.options.map(function (opt, oi) {
        return '<label><input type="radio" name="q' + qi + '" value="' + oi + '">' +
          "<span>" + letter(oi) + ". " + opt + "</span></label>";
      }).join("");

      el.innerHTML = '<div class="q">' + (qi + 1) + ". " + item.q + "</div>" +
        '<div class="quiz-options">' + opts + "</div>" +
        '<div class="quiz-explain">解析：' + item.explain + "</div>";

      box.appendChild(el);
    });

    var submit = document.createElement("button");
    submit.type = "button";
    submit.id = "quiz-submit";
    submit.className = "btn-lime";
    submit.textContent = "提交测验";
    box.appendChild(submit);

    var score = document.createElement("div");
    score.className = "quiz-score";
    box.appendChild(score);

    submit.addEventListener("click", function () { grade(); });

    function grade() {
      var total = course.quiz.length;
      var right = 0;
      var answered = 0;

      $all(".quiz-item", box).forEach(function (item, qi) {
        var answer = Number(item.dataset.answer);
        var picked = $("input:checked", item);
        var labels = $all("label", item);

        labels.forEach(function (lb) { lb.classList.remove("correct", "wrong"); });
        $(".quiz-explain", item).classList.add("show");

        if (picked) {
          answered++;
          var val = Number(picked.value);
          if (val === answer) right++;
          else labels[val].classList.add("wrong");
        }
        labels[answer].classList.add("correct");
      });

      if (answered < total) {
        score.textContent = "还有 " + (total - answered) + " 题未作答，正确答案已标出。";
      } else {
        score.textContent = "得分 " + right + " / " + total + (right === total ? " · 全部正确" : " · 对照解析再走一遍");
      }

      if (window.CSStore && window.CSStore.saveQuiz) {
        window.CSStore.saveQuiz(course.id, right, total);
      }
    }
  }

  window.renderQuiz = renderQuiz;
})();
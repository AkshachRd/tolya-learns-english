(function () {
  var DATA = window.DATA, L = window.Logic;
  var app = document.getElementById("app");
  if (!app || !DATA || !L) return;
  var page = app.getAttribute("data-page");

  var STORE_KEY = "tolya_progress_v1";
  function loadDone() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || "[]"); }
    catch (e) { return []; }
  }
  function saveDone(ids) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(ids)); } catch (e) {}
  }
  function toggleDone(id, on) {
    var ids = loadDone();
    var i = ids.indexOf(id);
    if (on && i === -1) ids.push(id);
    if (!on && i !== -1) ids.splice(i, 1);
    saveDone(ids);
  }

  var canSpeak = "speechSynthesis" in window;
  function speak(text) {
    if (!canSpeak) return;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US"; u.rate = 0.9;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  function embed(topic) {
    return L.videoFacade(topic);
  }

  function playFacade(facade) {
    if (location.protocol === "file:") {
      window.open(facade.getAttribute("data-url"), "_blank", "noopener");
      return;
    }
    var box = facade.closest(".embed");
    if (box) {
      box.innerHTML = '<iframe allow="autoplay; encrypted-media" allowfullscreen ' +
        'src="https://www.youtube-nocookie.com/embed/' + facade.getAttribute("data-yt") + '?autoplay=1&rel=0"></iframe>';
    }
  }

  function phraseRow(p) {
    return '<div class="phrase">' +
      (canSpeak ? '<button class="play" data-say="' + L.escapeHtml(p.en) + '" aria-label="Произнести">▶</button>' : "") +
      '<span><span class="en">' + L.escapeHtml(p.en) + '</span> — <span class="ru">' + L.escapeHtml(p.ru) + '</span></span></div>';
  }

  function renderProgram() {
    var ordered = L.orderedLessonIds(DATA), done = loadDone();
    var pct = L.progressPercent(done, ordered);
    var nxt = L.nextLessonId(done, ordered);
    var r = DATA.dailyRoutine;
    app.innerHTML =
      "<h1>" + L.escapeHtml(DATA.meta.title) + "</h1>" +
      '<div class="card"><b>Прогресс: ' + pct + "%</b><div class=\"progress\"><i style=\"width:" + pct + '%"></i></div>' +
      (nxt ? '<p><a class="btn" href="lesson.html#' + nxt + '">Продолжить</a></p>' : "<p>Все уроки пройдены 🎉</p>") + "</div>" +
      '<div class="card"><b>Ежедневный ритм (~1 час)</b><p>Anki ~' + r.ankiMin + " мин → урок ~" + r.lessonMin + " мин → разговор с партнёром ~" + r.speakMin + " мин</p></div>" +
      DATA.weeks.map(function (w) {
        return '<section class="card week"><h2>Неделя ' + w.id + ". " + L.escapeHtml(w.title) + "</h2>" +
          "<p><i>" + L.escapeHtml(w.canDo) + "</i></p><ul class=\"lesson-list\">" +
          w.lessons.map(function (l) {
            var isDone = done.indexOf(l.id) !== -1;
            return '<li><a href="lesson.html#' + l.id + '">' +
              '<span class="mark">' + (isDone ? "✓" : "·") + "</span>" +
              '<span class="lt">' + L.escapeHtml(l.title) + "</span>" +
              '<span class="lc">— ' + L.escapeHtml(l.canDo) + "</span></a></li>";
          }).join("") + "</ul></section>";
      }).join("");
  }

  function renderLessons() {
    var byPhrase = L.phrasesById(DATA), byTopic = L.topicById(DATA), done = loadDone();
    app.innerHTML = "<h1>Уроки</h1>" + DATA.weeks.map(function (w) {
      return "<h2>Неделя " + w.id + ". " + L.escapeHtml(w.title) + "</h2>" + w.lessons.map(function (l) {
        var topic = byTopic[l.grammar.topicId] || {};
        var phrases = l.phraseIds.map(function (id) { return byPhrase[id]; }).filter(Boolean);
        return '<section class="card" id="' + l.id + '">' +
          "<h3>" + L.escapeHtml(l.title) + "</h3><p><i>" + L.escapeHtml(l.canDo) + "</i></p>" +
          "<b>Диалог</b>" + l.intro.dialogue.map(function (d) {
            return "<p>" + L.escapeHtml(d.en) + "<br><span class=\"ru\">" + L.escapeHtml(d.ru) + "</span></p>";
          }).join("") +
          "<b>Ключевые фразы</b>" + phrases.map(phraseRow).join("") +
          "<b>Грамматика: " + L.escapeHtml(topic.title || "") + "</b><p>" + L.escapeHtml(l.grammar.note) + "</p>" + embed(topic) +
          '<b>Разговор с партнёром: ' + L.escapeHtml(l.speakingTask.title) + "</b><p>" + L.escapeHtml(l.speakingTask.context) + "</p>" +
          '<div class="speak"><p class="you"><b>Ты:</b> ' + l.speakingTask.you.map(L.escapeHtml).join(" / ") + "</p>" +
          '<p class="tolya"><b>Толя:</b> ' + l.speakingTask.tolya.map(L.escapeHtml).join(" / ") + "</p></div>" +
          "<b>Самопроверка</b>" + l.quiz.map(function (q, qi) {
            return '<div class="quiz" data-lesson="' + l.id + '" data-q="' + qi + '"><p>' + L.escapeHtml(q.prompt) + "</p>" +
              q.options.map(function (opt, oi) {
                return '<button class="quiz-opt" data-i="' + oi + '">' + L.escapeHtml(opt) + "</button>";
              }).join("") + "</div>";
          }).join("") +
          '<label class="done"><input type="checkbox" class="done-cb" data-id="' + l.id + '"' +
          (done.indexOf(l.id) !== -1 ? " checked" : "") + "> Урок пройден (can-do выполнено)</label>" +
          "</section>";
      }).join("");
    }).join("");
  }

  function renderGrammar() {
    app.innerHTML = "<h1>Грамматика</h1><p>Смотри короткое видео по теме, потом замечай это правило в фразах урока.</p>" +
      DATA.grammarTopics.map(function (t) {
        return '<section class="card"><h3>Неделя ' + t.week + " · " + L.escapeHtml(t.title) + "</h3>" + embed(t) + "</section>";
      }).join("");
  }

  function renderAnki() {
    var g = DATA.ankiGuide;
    app.innerHTML = "<h1>Anki — как учить</h1>" +
      '<div class="card"><p>Anki — программа интервальных повторений: она сама показывает карточку именно тогда, когда ты вот-вот её забудешь. Так слова уходят в долгую память за минимум времени.</p></div>' +
      '<section class="card"><h3>Видео-объяснение</h3>' + embed(g) + "</section>" +
      '<section class="card"><h3>Шаги установки</h3><ol>' +
      g.steps.map(function (s) { return "<li>" + L.escapeHtml(s) + "</li>"; }).join("") + "</ol>" +
      '<p><a class="btn" href="decks.html">Перейти к колодам</a></p></section>';
  }

  function renderDecks() {
    var d = DATA.decks;
    app.innerHTML = "<h1>Колоды</h1>" +
      '<section class="card"><h3>' + L.escapeHtml(d.custom.title) + " (основная)</h3><p>" + L.escapeHtml(d.custom.desc) + "</p>" +
      '<p><a class="btn" href="' + L.escapeHtml(d.custom.file) + '" download>Скачать колоду (.apkg)</a></p></section>' +
      "<h2>Готовые колоды (усиление потом)</h2>" +
      d.recommended.map(function (x) {
        return '<section class="card"><h3>' + L.escapeHtml(x.title) + "</h3><p>" + L.escapeHtml(x.note) + "</p>" +
          '<p><a href="' + L.escapeHtml(x.url) + '" target="_blank" rel="noopener">Открыть на AnkiWeb</a></p></section>';
      }).join("");
  }

  function navBtns(nb) {
    var prev = nb.prevId
      ? '<a class="btn" href="lesson.html#' + nb.prevId + '">← Предыдущий</a>'
      : '<a class="btn" href="index.html">← Программа</a>';
    var next = nb.nextId
      ? '<a class="btn" href="lesson.html#' + nb.nextId + '">Следующий →</a>'
      : '<a class="btn" href="index.html">Программа →</a>';
    return '<div class="lesson-nav">' + prev + next + "</div>";
  }

  function renderLesson() {
    var ordered = L.orderedLessonIds(DATA);
    var first = ordered[0];
    if (!first) { app.innerHTML = "<p>Нет уроков.</p>"; return; }
    var id = (location.hash || "").replace(/^#/, "");
    if (!id || !L.lessonLocation(DATA, id)) { location.hash = first; return; }
    var loc = L.lessonLocation(DATA, id);
    var l = loc.lesson;
    var topic = L.topicById(DATA)[l.grammar.topicId] || {};
    var byPhrase = L.phrasesById(DATA);
    var phrases = l.phraseIds.map(function (pid) { return byPhrase[pid]; }).filter(Boolean);
    var nb = L.lessonNeighbors(DATA, id);
    var done = loadDone();
    app.innerHTML =
      '<p class="crumb"><a href="index.html">← Программа</a> · Неделя ' + loc.week.id +
      " · урок " + loc.position + " из " + loc.weekTotal + "</p>" +
      "<h1>" + L.escapeHtml(l.title) + "</h1><p><i>" + L.escapeHtml(l.canDo) + "</i></p>" +
      "<b>Диалог</b>" + l.intro.dialogue.map(function (d) {
        return "<p>" + L.escapeHtml(d.en) + "<br><span class=\"ru\">" + L.escapeHtml(d.ru) + "</span></p>";
      }).join("") +
      "<b>Ключевые фразы</b>" + phrases.map(phraseRow).join("") +
      "<b>Грамматика: " + L.escapeHtml(topic.title || "") + "</b><p>" + L.escapeHtml(l.grammar.note) + "</p>" + embed(topic) +
      '<b>Разговор с партнёром: ' + L.escapeHtml(l.speakingTask.title) + "</b><p>" + L.escapeHtml(l.speakingTask.context) + "</p>" +
      '<div class="speak"><p class="you"><b>Ты:</b> ' + l.speakingTask.you.map(L.escapeHtml).join(" / ") + "</p>" +
      '<p class="tolya"><b>Толя:</b> ' + l.speakingTask.tolya.map(L.escapeHtml).join(" / ") + "</p></div>" +
      "<b>Самопроверка</b>" + l.quiz.map(function (q, qi) {
        return '<div class="quiz" data-lesson="' + l.id + '" data-q="' + qi + '"><p>' + L.escapeHtml(q.prompt) + "</p>" +
          q.options.map(function (opt, oi) {
            return '<button class="quiz-opt" data-i="' + oi + '">' + L.escapeHtml(opt) + "</button>";
          }).join("") + "</div>";
      }).join("") +
      '<label class="done"><input type="checkbox" class="done-cb" data-id="' + l.id + '"' +
      (done.indexOf(l.id) !== -1 ? " checked" : "") + "> Урок пройден (can-do выполнено)</label>" +
      navBtns(nb);
    window.scrollTo(0, 0);
  }

  var renderers = { home: renderProgram, lessons: renderLessons, grammar: renderGrammar, anki: renderAnki, decks: renderDecks, lesson: renderLesson };
  (renderers[page] || function () {})();
  if (page === "lesson") { window.addEventListener("hashchange", renderLesson); }

  app.addEventListener("click", function (e) {
    var facade = e.target.closest(".yt-facade");
    if (facade) { playFacade(facade); return; }
    var play = e.target.closest("[data-say]");
    if (play) { speak(play.getAttribute("data-say")); return; }
    var opt = e.target.closest(".quiz-opt");
    if (opt) {
      var box = opt.closest(".quiz");
      if (!box) return;
      var li = box.getAttribute("data-lesson"), qi = +box.getAttribute("data-q");
      var lesson = null;
      DATA.weeks.forEach(function (w) { w.lessons.forEach(function (l) { if (l.id === li) lesson = l; }); });
      if (!lesson) return;
      if (!lesson.quiz[qi]) return;
      var correct = L.isQuizCorrect(lesson.quiz[qi], +opt.getAttribute("data-i"));
      opt.classList.add(correct ? "ok" : "bad");
      return;
    }
  });

  app.addEventListener("change", function (e) {
    var cb = e.target.closest(".done-cb");
    if (cb) toggleDone(cb.getAttribute("data-id"), cb.checked);
  });
})();

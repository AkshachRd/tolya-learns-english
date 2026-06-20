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

  var currentAudio = null;
  function playPhrase(src, fallback) {
    if (currentAudio) { try { currentAudio.pause(); } catch (e) {} }
    if (src) {
      currentAudio = new Audio(src);
      currentAudio.play().catch(function () { speak(fallback); });
    } else {
      speak(fallback);
    }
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
      '<button class="play" data-audio="' + L.escapeHtml(L.audioSrc(p)) + '" data-say="' + L.escapeHtml(p.en) + '" aria-label="Произнести">▶</button>' +
      '<span><span class="en">' + L.escapeHtml(p.en) + '</span> — <span class="ru">' + L.escapeHtml(p.ru) + '</span></span></div>';
  }

  function renderProgram() {
    var ordered = L.orderedLessonIds(DATA), done = loadDone();
    var pct = L.progressPercent(done, ordered);
    var nxt = L.nextLessonId(done, ordered);
    var r = DATA.dailyRoutine;
    app.innerHTML =
      '<div class="mh"><h1>' + L.escapeHtml(DATA.meta.title) + '</h1>' +
      '<p class="mh-tag">0 → A1 за месяц · коммуникативная методика</p><div class="wave mh-wave"></div></div>' +
      '<div class="card"><div class="prog-row"><span class="mono">Прогресс</span><span class="idx" style="font-size:15px;color:var(--ink-2)">' + pct + '%</span></div>' +
      '<div class="progress"><i style="width:' + pct + '%"></i></div>' +
      (nxt ? '<div style="margin-top:18px"><a class="btn snake-host" data-shape="pill" href="lesson.html#' + nxt + '">Продолжить <span>→</span></a></div>'
           : '<p style="margin-top:14px">Все уроки пройдены 🎉</p>') + '</div>' +
      '<div class="card"><div class="mono clabel">Ежедневный ритм · ~1 час</div><div class="rhythm">' +
      '<span class="rchip"><span class="rk">Anki</span><span class="rv">~' + r.ankiMin + ' мин</span></span>' +
      '<span class="rchip"><span class="rk">Урок</span><span class="rv">~' + r.lessonMin + ' мин</span></span>' +
      '<span class="rchip"><span class="rk">Разговор</span><span class="rv">~' + r.speakMin + ' мин</span></span></div></div>' +
      DATA.weeks.map(function (w) {
        return '<section class="week"><div class="week-head"><span class="mono">Неделя ' + w.id + '</span><h3>' + L.escapeHtml(w.title) + '</h3></div>' +
          '<p class="week-cando">' + L.escapeHtml(w.canDo) + '</p><div class="lesson-grid">' +
          w.lessons.map(function (l, i) {
            var isDone = done.indexOf(l.id) !== -1;
            var code = 'У' + w.id + '·' + (i + 1 < 10 ? '0' + (i + 1) : (i + 1));
            return '<a class="lcard snake-host" data-shape="round" href="lesson.html#' + l.id + '">' +
              '<div class="ltile"><span class="lcode">' + code + '</span>' + (isDone ? '<span class="ldone">✓</span>' : '') + '</div>' +
              '<div class="lbody"><div class="ltitle">' + L.escapeHtml(l.title) + '</div>' +
              '<div class="lmeta">' + L.escapeHtml(l.canDo) + '</div></div></a>';
          }).join('') + '</div></section>';
      }).join('');
  }

  function renderAnki() {
    var g = DATA.ankiGuide;
    app.innerHTML =
      '<div class="mh"><h1>Anki — как учить</h1><p class="mh-tag">Интервальные повторения</p><div class="wave mh-wave"></div></div>' +
      '<div class="card"><p style="margin:0;line-height:1.6">Anki — программа интервальных повторений: она сама показывает карточку именно тогда, когда ты вот-вот её забудешь. Так слова уходят в долгую память за минимум времени.</p></div>' +
      '<h2>Видео-объяснение</h2><div style="padding:0 36px">' + embed(g) + '</div>' +
      '<div class="card"><div class="mono clabel">Шаги установки</div><ul class="simple-list">' +
      g.steps.map(function (s) { return '<li>' + L.escapeHtml(s) + '</li>'; }).join('') + '</ul>' +
      '<div style="margin-top:16px"><a class="btn snake-host" data-shape="pill" href="decks.html">Перейти к колодам <span>→</span></a></div></div>';
  }

  function renderDecks() {
    var d = DATA.decks;
    app.innerHTML =
      '<div class="mh"><h1>Колоды</h1><p class="mh-tag">375 заметок · 816 карточек</p><div class="wave mh-wave"></div></div>' +
      '<div class="card"><div class="mono clabel">Основная</div><h3>' + L.escapeHtml(d.custom.title) + '</h3>' +
      '<p style="margin:6px 0 16px;color:var(--ink-2);line-height:1.6">' + L.escapeHtml(d.custom.desc) + '</p>' +
      '<a class="btn snake-host" data-shape="pill" href="' + L.escapeHtml(d.custom.file) + '" download>Скачать .apkg <span>↓</span></a></div>' +
      '<div class="card"><div class="mono clabel">Готовые колоды</div><ul class="simple-list">' +
      d.recommended.map(function (x) {
        return '<li><a class="link-mono" href="' + L.escapeHtml(x.url) + '" target="_blank" rel="noopener">' + L.escapeHtml(x.title) + ' →</a></li>';
      }).join('') + '</ul></div>';
  }

  function completeBtn(id, isDone) {
    return '<div class="complete-wrap"><button type="button" class="complete-btn snake-host' + (isDone ? " done" : "") +
      '" data-shape="pill" data-id="' + id + '"><span class="cb-label">' +
      (isDone ? "Урок пройден!" : "Отметить урок пройденным") + "</span></button></div>";
  }

  function spawnConfetti(host) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var colors = ["#0c0c0c", "#707070", "#a8a8a8", "#dcdcdc", "#0a0a0a"];
    for (var i = 0; i < 30; i++) {
      var p = document.createElement("span");
      p.className = "confetti-piece";
      var ang = Math.random() * Math.PI * 2, dist = 55 + Math.random() * 75;
      p.style.setProperty("--dx", Math.round(Math.cos(ang) * dist) + "px");
      p.style.setProperty("--dy", Math.round(Math.sin(ang) * dist + 45) + "px");
      p.style.setProperty("--rot", Math.round(Math.random() * 540 - 270) + "deg");
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.round(Math.random() * 60) + "ms";
      host.appendChild(p);
      (function (el) { setTimeout(function () { el.remove(); }, 1000); })(p);
    }
  }

  function navBtns(nb) {
    var prev = nb.prevId
      ? '<a class="btn-back snake-host" data-shape="pill" href="lesson.html#' + nb.prevId + '">← Предыдущий</a>'
      : '<a class="btn-back snake-host" data-shape="pill" href="index.html">← Программа</a>';
    var next = nb.nextId
      ? '<a class="btn-back snake-host" data-shape="pill" href="lesson.html#' + nb.nextId + '">Следующий →</a>'
      : '<a class="btn-back snake-host" data-shape="pill" href="index.html">Программа →</a>';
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
      '<p class="crumb mono"><a href="index.html">← Программа</a> · Неделя ' + loc.week.id +
      " · урок " + loc.position + " из " + loc.weekTotal + "</p>" +
      '<div class="lesson-body">' +
      "<h1>" + L.escapeHtml(l.title) + "</h1><p><i>" + L.escapeHtml(l.canDo) + "</i></p>" +
      '<div class="mono block-label">Диалог</div>' + l.intro.dialogue.map(function (d) {
        return "<p>" + L.escapeHtml(d.en) + "<br><span class=\"ru\">" + L.escapeHtml(d.ru) + "</span></p>";
      }).join("") +
      '<div class="mono block-label">Ключевые фразы</div>' + phrases.map(phraseRow).join("") +
      '<div class="mono block-label">Грамматика: ' + L.escapeHtml(topic.title || "") + "</div><p>" + L.escapeHtml(l.grammar.note) + "</p>" + embed(topic) +
      '<div class="mono block-label">Разговор с партнёром: ' + L.escapeHtml(l.speakingTask.title) + "</div><p>" + L.escapeHtml(l.speakingTask.context) + "</p>" +
      '<div class="speak"><p class="you"><b>Ты:</b> ' + l.speakingTask.you.map(L.escapeHtml).join(" / ") + "</p>" +
      '<p class="tolya"><b>Толя:</b> ' + l.speakingTask.tolya.map(L.escapeHtml).join(" / ") + "</p></div>" +
      '<div class="mono block-label">Самопроверка</div>' + l.quiz.map(function (q, qi) {
        return '<div class="quiz" data-lesson="' + l.id + '" data-q="' + qi + '"><p>' + L.escapeHtml(q.prompt) + "</p>" +
          q.options.map(function (opt, oi) {
            return '<button class="quiz-opt" data-i="' + oi + '">' + L.escapeHtml(opt) + "</button>";
          }).join("") + "</div>";
      }).join("") +
      completeBtn(l.id, done.indexOf(l.id) !== -1) +
      '</div>' +
      navBtns(nb);
    window.scrollTo(0, 0);
  }

  var trainerState = { mode: "read", correct: 0, total: 0, round: null };

  function randInt(n) { return Math.floor(Math.random() * n); }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = randInt(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pickDistractorIndices(sounds, targetIndex, count) {
    var target = sounds[targetIndex], same = [], other = [];
    sounds.forEach(function (s, i) {
      if (i === targetIndex) return;
      (s.category === target.category ? same : other).push(i);
    });
    return shuffle(same).concat(shuffle(other)).slice(0, count);
  }

  function nextRound() {
    var sounds = (DATA.transcription || {}).sounds || [];
    if (sounds.length < 2) { trainerState.round = null; renderTrainer(); return; }
    var targetIndex = randInt(sounds.length);
    var distractors = pickDistractorIndices(sounds, targetIndex, 2);
    var answerPos = randInt(distractors.length + 1);
    trainerState.round = L.buildTrainerRound(sounds, trainerState.mode, targetIndex, distractors, answerPos);
    renderTrainer();
  }

  function renderTrainer() {
    var host = document.getElementById("trainer");
    if (!host) return;
    var r = trainerState.round;
    var modes =
      '<div class="trainer-modes">' +
      '<button class="tmode' + (trainerState.mode === "read" ? " on" : "") + '" data-mode="read">Транскрипция → слово</button>' +
      '<button class="tmode' + (trainerState.mode === "listen" ? " on" : "") + '" data-mode="listen">Слово → транскрипция</button>' +
      '</div>';
    if (!r) { host.innerHTML = modes + "<p>Недостаточно звуков для тренировки.</p>"; return; }
    var prompt = r.mode === "listen"
      ? '<button class="play big" data-audio="' + L.escapeHtml(r.promptAudio) + '" data-say="' + L.escapeHtml(r.prompt) +
        '" aria-label="Послушать">▶</button><span class="tword">' + L.escapeHtml(r.prompt) + "</span>"
      : '<span class="tprompt ipa">[' + L.escapeHtml(r.prompt) + "]</span>";
    var opts = r.options.map(function (o, i) {
      return '<button class="topt" data-i="' + i + '">' + L.escapeHtml(o) + "</button>";
    }).join("");
    host.innerHTML = modes +
      '<div class="trainer-prompt">' + prompt + "</div>" +
      '<div class="trainer-opts">' + opts + "</div>" +
      '<div class="trainer-foot"><span class="score">Верно: ' + trainerState.correct + " из " + trainerState.total + "</span>" +
      '<button class="btn tnext snake-host" data-shape="pill" type="button">Дальше →</button></div>';
  }

  function renderTranscription() {
    var tr = DATA.transcription || {};
    var groups = L.soundsByCategory(DATA);
    var labels = { vowel: "Гласные", diphthong: "Дифтонги", consonant: "Согласные" };
    function chip(s) {
      return '<div class="sound-chip">' +
        '<button class="play" data-audio="' + L.escapeHtml(L.soundAudioSrc(s)) +
        '" data-say="' + L.escapeHtml(s.word) + '" aria-label="Произнести">▶</button>' +
        '<span class="symbol">' + L.escapeHtml(s.symbol) + '</span>' +
        '<span class="sw">' + L.escapeHtml(s.word) + ' <span class="ipa">[' + L.escapeHtml(s.ipa) + ']</span></span>' +
        '<span class="hint">' + L.escapeHtml(s.hint) + '</span></div>';
    }
    var table = ["vowel", "diphthong", "consonant"].map(function (cat) {
      if (!groups[cat].length) return "";
      return '<h3>' + labels[cat] + '</h3><div class="sound-grid">' +
        groups[cat].map(chip).join("") + '</div>';
    }).join("");
    app.innerHTML =
      '<div class="mh"><h1>Транскрипция</h1><p class="mh-tag">Читать звуки английского по IPA</p><div class="wave mh-wave"></div></div>' +
      '<div class="card"><p style="margin:0;line-height:1.6">' + L.escapeHtml(tr.intro || "") + '</p></div>' +
      '<h2>Видео</h2><div style="padding:0 36px">' + embed(tr.video || {}) + '</div>' +
      '<h2>Разбор</h2>' + table +
      '<h2>Тренировки</h2><div style="padding:0 36px"><div id="trainer"></div></div>';
    nextRound();
  }

  var renderers = { home: renderProgram, anki: renderAnki, decks: renderDecks, lesson: renderLesson, transcription: renderTranscription };
  (renderers[page] || function () {})();
  if (page === "lesson") { window.addEventListener("hashchange", renderLesson); }

  // На file:// браузеры держат localStorage отдельно для каждой страницы, поэтому
  // прогресс не доходит до Главной. Подсказываем открыть через локальный сервер.
  // Баннер вставляется ВНЕ #app, чтобы перерисовки рендереров его не стирали.
  if (location.protocol === "file:") {
    var note = document.createElement("div");
    note.className = "fileproto-note";
    note.innerHTML =
      '<div class="fp-inner">' +
      '<span class="fp-label">file://</span>' +
      '<span class="fp-msg">Прогресс не сохраняется при открытии файлом. Запусти <code>python -m http.server</code> и открой через <b>http://localhost:8000</b>.</span>' +
      '<button type="button" class="fp-x" aria-label="Скрыть">&times;</button></div>';
    app.parentNode.insertBefore(note, app);
    note.querySelector(".fp-x").addEventListener("click", function () { note.remove(); });
  }

  app.addEventListener("click", function (e) {
    var tmode = e.target.closest(".tmode");
    if (tmode) { trainerState.mode = tmode.getAttribute("data-mode"); nextRound(); return; }
    var tnext = e.target.closest(".tnext");
    if (tnext) { nextRound(); return; }
    var topt = e.target.closest(".topt");
    if (topt) {
      var r = trainerState.round;
      if (!r || r.answered) return;
      r.answered = true;
      trainerState.total += 1;
      var ci = +topt.getAttribute("data-i");
      var host = topt.closest("#trainer");
      var buttons = host.querySelectorAll(".topt");
      if (L.isTrainerAnswerCorrect(r, ci)) {
        trainerState.correct += 1;
        topt.classList.add("ok");
      } else {
        topt.classList.add("bad");
        if (buttons[r.answerIndex]) buttons[r.answerIndex].classList.add("ok");
      }
      playPhrase(r.answerAudio, r.answerWord);
      var sc = host.querySelector(".score");
      if (sc) sc.textContent = "Верно: " + trainerState.correct + " из " + trainerState.total;
      return;
    }
    var facade = e.target.closest(".yt-facade");
    if (facade) { playFacade(facade); return; }
    var play = e.target.closest(".play");
    if (play) { playPhrase(play.getAttribute("data-audio"), play.getAttribute("data-say")); return; }
    var cbtn = e.target.closest(".complete-btn");
    if (cbtn) {
      var lid = cbtn.getAttribute("data-id");
      var nowDone = !cbtn.classList.contains("done");
      toggleDone(lid, nowDone);
      cbtn.classList.toggle("done", nowDone);
      cbtn.querySelector(".cb-label").textContent = nowDone ? "Урок пройден!" : "Отметить урок пройденным";
      if (nowDone) spawnConfetti(cbtn.parentNode);
      return;
    }
    var why = e.target.closest(".quiz-why");
    if (why) {
      var ex = document.createElement("div");
      ex.className = "quiz-exp";
      ex.textContent = why.getAttribute("data-exp");
      why.replaceWith(ex);
      return;
    }
    var opt = e.target.closest(".quiz-opt");
    if (opt) {
      if (opt.classList.contains("ok") || opt.classList.contains("bad")) return;
      var box = opt.closest(".quiz");
      if (!box) return;
      var li = box.getAttribute("data-lesson"), qi = +box.getAttribute("data-q");
      var lesson = null;
      DATA.weeks.forEach(function (w) { w.lessons.forEach(function (l) { if (l.id === li) lesson = l; }); });
      if (!lesson || !lesson.quiz[qi]) return;
      var oi = +opt.getAttribute("data-i");
      if (L.isQuizCorrect(lesson.quiz[qi], oi)) {
        opt.classList.add("ok");
        opt.insertAdjacentHTML("beforeend", ' <span class="quiz-ok-tag">верно</span>');
        return;
      }
      opt.classList.add("bad");
      var exp = (lesson.quiz[qi].explanations || {})[String(oi)];
      if (exp) {
        var why2 = document.createElement("button");
        why2.type = "button";
        why2.className = "quiz-why";
        why2.setAttribute("data-exp", exp);
        why2.textContent = "почему неверно?";
        opt.after(why2);
      }
      return;
    }
  });
})();

(function (root) {
  function progressPercent(completedIds, allIds) {
    if (!allIds.length) return 0;
    var done = allIds.filter(function (id) { return completedIds.indexOf(id) !== -1; }).length;
    return Math.round((done / allIds.length) * 100);
  }

  function orderedLessonIds(data) {
    var ids = [];
    (data.weeks || []).forEach(function (w) {
      (w.lessons || []).forEach(function (l) { ids.push(l.id); });
    });
    return ids;
  }

  function nextLessonId(completedIds, orderedIds) {
    for (var i = 0; i < orderedIds.length; i++) {
      if (completedIds.indexOf(orderedIds[i]) === -1) return orderedIds[i];
    }
    return null;
  }

  function isQuizCorrect(quizItem, choiceIndex) {
    return choiceIndex === quizItem.answer;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function phrasesById(data) {
    var map = {};
    (data.phrases || []).forEach(function (p) { map[p.id] = p; });
    return map;
  }

  function topicById(data) {
    var map = {};
    (data.grammarTopics || []).forEach(function (t) { map[t.id] = t; });
    return map;
  }

  function videoFacade(topic) {
    if (!topic || !topic.videoId) return "";
    var id = escapeHtml(topic.videoId);
    var url = escapeHtml(topic.videoUrl || ("https://www.youtube.com/watch?v=" + topic.videoId));
    return '<div class="embed"><button type="button" class="yt-facade" data-yt="' + id +
      '" data-url="' + url + '" aria-label="Смотреть видео на YouTube" ' +
      'style="background-image:url(https://i.ytimg.com/vi/' + id + '/hqdefault.jpg)">' +
      '<span class="yt-play"></span></button></div>' +
      '<p><a href="' + url + '" target="_blank" rel="noopener">Открыть видео на YouTube</a></p>';
  }

  function lessonNeighbors(data, id) {
    var ids = orderedLessonIds(data);
    var i = ids.indexOf(id);
    if (i === -1) return { prevId: null, nextId: null };
    return {
      prevId: i > 0 ? ids[i - 1] : null,
      nextId: i < ids.length - 1 ? ids[i + 1] : null
    };
  }

  function lessonLocation(data, id) {
    var weeks = data.weeks || [];
    for (var w = 0; w < weeks.length; w++) {
      var lessons = weeks[w].lessons || [];
      for (var k = 0; k < lessons.length; k++) {
        if (lessons[k].id === id) {
          return { lesson: lessons[k], week: weeks[w], position: k + 1, weekTotal: lessons.length };
        }
      }
    }
    return null;
  }

  function audioSrc(phrase) {
    return "assets/audio/tolya_" + phrase.id + ".mp3";
  }

  function soundAudioSrc(sound) {
    return "assets/audio/tolya_" + sound.id + ".mp3";
  }

  function soundsByCategory(data) {
    var groups = { vowel: [], diphthong: [], consonant: [] };
    (((data || {}).transcription || {}).sounds || []).forEach(function (s) {
      if (groups[s.category]) groups[s.category].push(s);
    });
    return groups;
  }

  function buildTrainerRound(sounds, mode, targetIndex, distractorIndices, answerPos) {
    var target = sounds[targetIndex];
    var valueOf = mode === "listen"
      ? function (s) { return s.ipa; }
      : function (s) { return s.word; };
    var options = distractorIndices.map(function (i) { return valueOf(sounds[i]); });
    options.splice(answerPos, 0, valueOf(target));
    return {
      mode: mode,
      prompt: mode === "listen" ? target.word : target.ipa,
      promptAudio: mode === "listen" ? soundAudioSrc(target) : null,
      options: options,
      answerIndex: answerPos,
      answerAudio: soundAudioSrc(target),
      answerWord: target.word
    };
  }

  function isTrainerAnswerCorrect(round, choiceIndex) {
    return choiceIndex === round.answerIndex;
  }

  var api = {
    progressPercent: progressPercent,
    orderedLessonIds: orderedLessonIds,
    nextLessonId: nextLessonId,
    isQuizCorrect: isQuizCorrect,
    escapeHtml: escapeHtml,
    phrasesById: phrasesById,
    topicById: topicById,
    videoFacade: videoFacade,
    lessonNeighbors: lessonNeighbors,
    lessonLocation: lessonLocation,
    audioSrc: audioSrc,
    soundAudioSrc: soundAudioSrc,
    soundsByCategory: soundsByCategory,
    buildTrainerRound: buildTrainerRound,
    isTrainerAnswerCorrect: isTrainerAnswerCorrect
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Logic = api;
  }
})(typeof window !== "undefined" ? window : globalThis);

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

  var api = {
    progressPercent: progressPercent,
    orderedLessonIds: orderedLessonIds,
    nextLessonId: nextLessonId,
    isQuizCorrect: isQuizCorrect,
    escapeHtml: escapeHtml,
    phrasesById: phrasesById,
    topicById: topicById,
    videoFacade: videoFacade
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.Logic = api;
  }
})(typeof window !== "undefined" ? window : globalThis);

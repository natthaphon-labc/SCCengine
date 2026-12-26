import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
try {
  const { default: EditorDashboard } = await server.ssrLoadModule('/src/pages/EditorDashboard.jsx');
  const { AppContext } = await server.ssrLoadModule('/src/context/AppContext.jsx');
  const { TRANSLATIONS } = await server.ssrLoadModule('/src/constants/translations.js');
  const ctx = {
    railView: 'editor-dashboard', canViewEditorDashboard: true,
    chapterCollections: [{ id: 'collection-default', title: 'Orientation', visibilityType: 'all' }],
    chapters: [{ id: 'lesson', title: 'Welcome', status: 'published', visibilityType: 'all', startedByUserIds: ['one'], completedByUserIds: [], quizScores: {} }],
    users: [{ id: 'one', empId: '105', fullName: 'Test User', role: 'caddie', course: 'OC' }],
    caddieSettings: {}, courses: ['OC', 'PL', 'WS', 'RH'], openEditChapter() {}, setRailView() {},
  };
  for (const lang of ['en', 'th']) {
    const html = renderToStaticMarkup(React.createElement(AppContext.Provider, { value: { ...ctx, t: TRANSLATIONS[lang] } }, React.createElement(EditorDashboard)));
    assert.ok(html.includes(TRANSLATIONS[lang].editorDashboard.title));
    assert.ok(html.includes('Orientation'));
    assert.ok(html.includes('Welcome'));
    assert.ok(!html.includes('NaN'));
  }
  const denied = renderToStaticMarkup(React.createElement(AppContext.Provider, { value: { ...ctx, canViewEditorDashboard: false, t: TRANSLATIONS.en } }, React.createElement(EditorDashboard)));
  assert.equal(denied, '');
  console.log('Editor dashboard render checks passed for EN/TH and access denial.');
} finally {
  await server.close();
}

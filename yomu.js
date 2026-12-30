// 内容のファイル(naiyou フォルダ)を読み取る部品。ページと、公開前の確認(kakunin.js)の両方で使う
const YOMU = (() => {
  const FORMS = [['lab', '実験でじっくり', '班で確かめる'], ['talk', '話し合い中心', '理由をぶつけ合う'], ['move', '体を動かす', '全員で演じる'], ['short', '時間がない', '25分で終わる']];
  const WHO = {'1人': 's', '全体': 't', '班': 'h', '先生': 'd'};
  const TOP = {'題名': 'title', '短い名前': 'short', '単元': 'items', '素朴概念の番号': 'best', '子どもの呼び方': 'kids', '想定': 'when', '変えたい考え': 'targets', '目標': 'goal', '問い': 'q', '問いの図': 'qfig', '選択肢': 'opts', '正解': 'ans', '気づきにくい考え': 'watch', 'まとめの言葉': 'words', '板書': 'board', '最後の問い': 'aq', '最後の問いの答え': 'aa', '安全': 'safe'};
  const MANY = ['targets', 'opts', 'prep', 'flow'], LIST = ['items', 'best', 'figs', 'skills'];
  const FORM = {'準備': 'prep', '流れ': 'flow', '教室の図': 'figs', '時間が押したら': 'late', '気をつけること': 'extra', '安全を出さない': 'noSafe', '技': 'skills'};
  const ROWS = {'返し方': ['replies', 2], '評価': ['eval', 3], '学習指導要領': ['course', 2], '分かれ道': ['branch', 3], 'このあとの確かめ': ['later', 3], '表': ['table', 0]};
  const safe = s => s.replace(/&/g, '＆').replace(/</g, '＜').replace(/>/g, '＞').trim();
  const cells = s => s.split(/[|｜]/).map(x => x.trim());
  const lines = t => t.replace(/^\uFEFF/, '').split(/\r?\n/).map((s, i) => [safe(s), i + 1]).filter(([s]) => s && !s.startsWith('//'));

  // 授業案。まちがいは err に「何行目の何が」と書いて返す
  const plan = (text, id) => {
    const p = {id, forms: {}, targets: [], opts: []}, err = [];
    let sec = null, f = null;
    for (const [s, n] of lines(text)) {
      const h = /^【(.+)】$/.exec(s);
      if (h) {
        f = null; sec = h[1];
        const k = /^授業の形[:：]\s*(.+)$/.exec(sec);
        if (k) { const x = FORMS.find(y => y[1] === k[1]); if (x) { f = p.forms[x[0]] = {prep: [], flow: [], figs: [], skills: []}; } else err.push(`${n}行目: 授業の形「${k[1]}」は使えません(${FORMS.map(y => y[1]).join('、')}のどれか)`); }
        else if (ROWS[sec]) p[ROWS[sec][0]] = sec === '表' ? {cap: '', rows: []} : [];
        else err.push(`${n}行目: 見出し【${sec}】は使えません`);
        continue;
      }
      if (sec && !f && ROWS[sec]) {
        if (sec === '表' && /^説明[:：]/.test(s)) { p.table.cap = s.replace(/^説明[:：]\s*/, ''); continue; }
        const c = cells(s), want = ROWS[sec][1];
        if (want && c.length !== want) err.push(`${n}行目: 【${sec}】は、たての線 | で${want}つに区切ってください(今は${c.length}つ)`);
        (sec === '表' ? p.table.rows : p[ROWS[sec][0]]).push(c); continue;
      }
      if (sec && !f) continue;
      const m = /^([^:：]+)[:：]\s*(.*)$/.exec(s), key = m && (f ? FORM : TOP)[m[1].trim()];
      if (!key) { err.push(`${n}行目: 「${s.slice(0, 20)}」の行の始まりが読めません。「問い: 」のような形にしてください`); continue; }
      const v = m[2], o = f || p;
      if (key === 'flow') {
        const c = cells(v);
        if (c.length !== 5) { err.push(`${n}行目: 流れは「分 | 形 | 名前 | すること | 見るところ」の5つです(今は${c.length}つ)`); continue; }
        if (!/^\d+$/.test(c[0]) || +c[0] < 1) err.push(`${n}行目: 時間「${c[0]}」は、半角の数字だけにしてください`);
        if (!WHO[c[1]]) err.push(`${n}行目: 形「${c[1]}」は使えません(1人、全体、班、先生のどれか)`);
        o.flow.push([+c[0] || 1, WHO[c[1]] || 's', c[2], c[3], c[4]]);
      } else if (key === 'board') { p.board = cells(v); if (p.board.length !== 4) err.push(`${n}行目: 板書は、問い | はじめの考え | 結果 | まとめ の4つです`); }
      else if (MANY.includes(key)) o[key].push(v);
      else if (LIST.includes(key)) o[key] = v.split(/[、,\s]+/).filter(Boolean);
      else if (key === 'noSafe') o.noSafe = v === 'はい';
      else o[key] = v;
    }
    p.ans = +p.ans; p.apply = [p.aq, p.aa];
    for (const [ja, k] of Object.entries(TOP)) if (!p[k] || !p[k].length && Array.isArray(p[k])) err.push(`「${ja}」がありません`);
    if (!(p.ans >= 1 && p.ans <= p.opts.length)) err.push('「正解」は、選択肢の番号にしてください');
    if (!p.replies || !p.replies.length) err.push('【返し方】がありません');
    if (!p.forms.lab) err.push('【授業の形: 実験でじっくり】は、必ず入れてください');
    for (const [k, x] of Object.entries(p.forms)) if (!x.flow.length || !x.prep.length || !x.late) err.push(`授業の形「${FORMS.find(y => y[0] === k)[1]}」に、準備、流れ、時間が押したら のどれかがありません`);
    return {plan: p, err};
  };

  const csv = t => {
    const rows = []; let r = [], c = '', q = false; t = t.replace(/^\uFEFF/, '');
    for (let i = 0; i < t.length; i++) {
      const x = t[i];
      if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
      else if (x === '"') q = true; else if (x === ',') { r.push(c); c = ''; }
      else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; r.push(c); rows.push(r); r = []; c = ''; }
      else c += x;
    }
    if (c || r.length) { r.push(c); rows.push(r); }
    return rows.filter(a => a.some(b => b.trim()));
  };
  const table = (t, want, name, err) => {
    const [head, ...rows] = csv(t), at = want.map(w => (head || []).findIndex(h => h.trim() === w));
    want.forEach((w, i) => { if (at[i] < 0) err.push(`${name}: 見出し「${w}」の列がありません`); });
    return rows.map((r, i) => ({n: i + 2, v: at.map(k => (r[k] || '').trim())}));
  };
  const soboku = (t, err) => {
    const mis = {};
    for (const {n, v} of table(t, ['番号', 'テーマ', 'さがすことば', '素朴概念', 'どんな考えか', '科学的な考え方', '確かめる問い', '背景'], '素朴概念.csv', err)) {
      const [k, th, w, ...m] = v;
      if (!/^[A-Z]{3}_\d+_\d+$/.test(k)) { err.push(`素朴概念.csv ${n}行目: 番号「${k}」の形がちがいます`); continue; }
      if (m.slice(0, 4).some(x => !x)) err.push(`素朴概念.csv ${n}行目: 空らんがあります`);
      (mis[k] = mis[k] || {t: th, k: w, m: []}).m.push([m[0], m[1], m[2], m[3], m[4]]);
    }
    return mis;
  };
  const tangen = (t, err) => {
    const grades = [], items = [];
    for (const {n, v} of table(t, ['記号', '学年・科目', '大きな単元', '単元', '素朴概念の番号', '関連する番号'], '単元.csv', err)) {
      const g = v[0].split('-')[0], f = s => s.split(/[、,\s]+/).filter(Boolean);
      if (!/^[a-z]\w-[ab]?\d+$/.test(v[0])) { err.push(`単元.csv ${n}行目: 記号「${v[0]}」の形がちがいます`); continue; }
      if (!grades.some(x => x[0] === g)) grades.push([g, v[1]]);
      items.push([v[0], g, v[2], v[3], f(v[4]), f(v[5])]);
    }
    return {grades, items};
  };
  const settei = t => {
    const o = {'授業案': [], 'お知らせ': []};
    for (const [s] of lines(t)) { const m = /^([^:：]+)[:：]\s*(.*)$/.exec(s); if (!m) continue; const k = m[1].trim(); if (Array.isArray(o[k])) o[k].push(m[2]); else o[k] = m[2]; }
    return o;
  };
  const url = s => /^https:\/\/[^\s"'<>]+$/.test(s || '') ? s : '';

  // get(ファイル名) は文字列を返す関数
  const all = async get => {
    const err = [], set = settei(await get('設定.txt')), rules = lines(await get('ai.txt')).map(x => x[0]), D = {...tangen(await get('単元.csv'), err), mis: soboku(await get('素朴概念.csv'), err)}, plans = [];
    for (const name of set['授業案']) {
      let r; try { r = plan(await get('jugyou/' + name + '.txt'), name); } catch { err.push(`授業案「${name}」のファイルがありません`); continue; }
      r.err.forEach(e => err.push(`jugyou/${name}.txt ${e}`));
      const p = r.plan;
      (p.items || []).forEach(u => { if (!D.items.some(i => i[0] === u)) err.push(`jugyou/${name}.txt 単元「${u}」が 単元.csv にありません`); });
      (p.best || []).forEach(c => { if (!D.mis[c]) err.push(`jugyou/${name}.txt 番号「${c}」が 素朴概念.csv にありません`); });
      const heads = (p.best || []).flatMap(c => (D.mis[c] ? D.mis[c].m : []).map(m => m[0]));
      p.targets.forEach(x => { if (!heads.includes(x)) err.push(`jugyou/${name}.txt 変えたい考え「${x}」が 素朴概念.csv の文と同じではありません`); });
      plans.push([p, r.err.length]);
    }
    D.items.forEach(i => [...i[4], ...i[5]].forEach(c => { if (!D.mis[c]) err.push(`単元.csv ${i[0]}: 番号「${c}」が 素朴概念.csv にありません`); }));
    if (!rules.length) err.push('ai.txt に、AIへの約束が1つもありません');
    return {D, set, rules, err, plans: plans.map(x => x[0])};
  };
  const load = () => all(async f => {
    const r = await fetch(f === '設定.txt' ? 'naiyou/settei.txt' : f === '単元.csv' ? 'naiyou/tangen.csv' : f === '素朴概念.csv' ? 'naiyou/soboku.csv' : 'naiyou/' + f, {cache: 'no-cache'});
    if (!r.ok) throw new Error(f);
    const b = await r.arrayBuffer();
    try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch { return new TextDecoder('shift_jis').decode(b); } // Excelで保存した表も読む
  });
  return {FORMS, all, load, url};
})();
if (typeof module !== 'undefined') module.exports = YOMU;

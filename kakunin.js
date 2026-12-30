// 公開前の確認。まちがいがあると止まり、今のサイトはそのまま残る
const fs = require('fs'), path = require('path'), Y = require('./yomu.js'), dir = path.join(__dirname, 'naiyou');
const NAME = {'設定.txt': 'settei.txt', '単元.csv': 'tangen.csv', '素朴概念.csv': 'soboku.csv'};
const read = async f => { const b = fs.readFileSync(path.join(dir, NAME[f] || f)); try { return new TextDecoder('utf-8', {fatal: true}).decode(b); } catch { return new TextDecoder('shift_jis').decode(b); } };
const figs = new Set([...fs.readFileSync(path.join(__dirname, 'figs.js'), 'utf8').matchAll(/^ {4}(\w+): \[/gm)].map(m => m[1]));
Y.all(read).then(({D, set, err, plans}) => {
  if (set['フォーム'] && !Y.url(set['フォーム'])) err.push('settei.txt フォームのURLは、https:// から始めてください');
  if (!plans.length) err.push('settei.txt 授業案が1つもありません');
  for (const p of plans) for (const g of [p.qfig, ...Object.values(p.forms).flatMap(f => f.figs)]) if (g && !figs.has(g)) err.push(`jugyou/${p.id}.txt 図「${g}」は figs.js にありません`);
  console.log(`単元 ${D.items.length}、素朴概念 ${Object.values(D.mis).reduce((a, x) => a + x.m.length, 0)}、授業案 ${plans.length}`);
  for (const p of plans) for (const [k, f] of Object.entries(p.forms)) console.log(`${p.short} ${k}: ${f.flow.reduce((a, x) => a + x[0], 0)}分`);
  if (err.length) { console.log('\n直してほしい所が' + err.length + 'か所あります。naiyou フォルダの、次の所を見てください。'); err.forEach(e => console.log((process.env.GITHUB_ACTIONS ? '::error::' : '- ') + e)); process.exit(1); }
  console.log('まちがいは見つかりませんでした。');
}).catch(e => { console.log('::error::ファイルを読めませんでした: ' + e.message); process.exit(1); });

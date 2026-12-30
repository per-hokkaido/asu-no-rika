// 授業案をWordファイル(.docx)にする部品。通信はせず、先生の端末の中だけで作る
const WORD = (() => {
  const X = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const WIDE = 9638; // 本文の幅(A4、余白2cm)。1cm = 567
  const run = (s, o = {}) => String(s ?? '').split(/\r?\n/).map((l, i) => `<w:r>${o.b || o.small ? `<w:rPr>${o.b ? '<w:b/>' : ''}${o.small ? '<w:color w:val="4D5C55"/><w:sz w:val="18"/><w:szCs w:val="18"/>' : ''}</w:rPr>` : ''}${i ? '<w:br/>' : ''}<w:t xml:space="preserve">${X(l)}</w:t></w:r>`).join('');
  // 文章は、文字か、[太字にする見出し, 文字] で渡す
  const runs = (s, o = {}) => Array.isArray(s) ? run(s[0], {...o, b: true}) + run(s[1], o) : run(s, o);
  const para = (s, o = {}) => `<w:p><w:pPr>${o.style ? `<w:pStyle w:val="${o.style}"/>` : ''}${o.next ? '<w:keepNext/>' : ''}${o.hang ? '<w:ind w:left="340" w:hanging="340"/>' : ''}</w:pPr>${runs(s, o)}</w:p>`;
  const h = s => para(s, {style: 'Heading1'}), p = (s, o) => para(s, o);
  // head: 見出しの行(なくてもよい)、rows: 行、w: 列の幅の割合、o.first: 1列目を太字にする
  const table = (head, rows, w, o = {}) => {
    const sum = w.reduce((a, x) => a + x, 0), ws = w.map(x => Math.floor(WIDE * x / sum));
    const cell = (c, i, hd) => `<w:tc><w:tcPr><w:tcW w:w="${ws[i]}" w:type="dxa"/>${hd ? '<w:shd w:val="clear" w:color="auto" w:fill="E3EDE7"/>' : ''}</w:tcPr>${(Array.isArray(c) && Array.isArray(c[0]) ? c : [c]).map(s => para(s, {style: 'Cell', b: hd || o.first && i === 0})).join('')}</w:tc>`;
    const row = (r, hd) => `<w:tr><w:trPr><w:cantSplit/>${o.high ? `<w:trHeight w:val="${o.high}" w:hRule="atLeast"/>` : ''}${hd ? '<w:tblHeader/>' : ''}</w:trPr>${ws.map((_, i) => cell(r[i] ?? '', i, hd)).join('')}</w:tr>`;
    const line = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="8A9A92"/>`).join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="${ws.reduce((a, x) => a + x, 0)}" w:type="dxa"/><w:tblBorders>${line}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map(x => `<w:gridCol w:w="${x}"/>`).join('')}</w:tblGrid>${head ? row(head, true) : ''}${rows.map(r => row(r)).join('')}</w:tbl><w:p><w:pPr><w:pStyle w:val="Gap"/></w:pPr></w:p>`;
  };
  // 図。{png: Uint8Array, w, h, alt}。cm は紙の上の幅、next は次の行と同じページに置くとき true
  const image = (g, cm, next) => ({g, cm, next});
  const drawing = ({g, cm, next}, n) => { const cx = Math.round(cm * 360000), cy = Math.round(cx * g.h / g.w), a = X(g.alt);
    return `<w:p><w:pPr>${next ? '<w:keepNext/>' : ''}<w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="図${n}" descr="${a}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="図${n}" descr="${a}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="g${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`; };

  const CRC = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; };
  const zip = files => { // 圧縮しないzip
    const te = new TextEncoder(), out = [], dir = []; let at = 0;
    const put = (to, sig, name, b, c, tail) => { const v = new DataView(new ArrayBuffer(sig === 0x04034b50 ? 30 : 46)); let i = 0; const s = x => { v.setUint16(i, x, true); i += 2; }, l = x => { v.setUint32(i, x, true); i += 4; };
      l(sig); if (tail != null) s(20); s(20); s(0x800); s(0); s(0); s(0x5c21); l(c); l(b.length); l(b.length); s(name.length); s(0); if (tail != null) { s(0); s(0); s(0); l(0); l(tail); } to.push(new Uint8Array(v.buffer), name); };
    for (const [f, d] of files) { const b = typeof d === 'string' ? te.encode(d) : d, name = te.encode(f), c = crc(b); put(dir, 0x02014b50, name, b, c, at); put(out, 0x04034b50, name, b, c); out.push(b); at += 30 + name.length + b.length; }
    const size = dir.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
    const all = [...out, ...dir, new Uint8Array(e.buffer)], r = new Uint8Array(all.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of all) { r.set(x, i); i += x.length; } return r;
  };

  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const style = (id, name, ppr, rpr, extra = '') => `<w:style w:type="paragraph" w:styleId="${id}"${id === 'Normal' ? ' w:default="1"' : ''}><w:name w:val="${name}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>'}${extra}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const STYLES = `${HEAD}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="游ゴシック" w:hAnsi="游ゴシック" w:eastAsia="游ゴシック" w:cs="Times New Roman"/><w:sz w:val="21"/><w:szCs w:val="21"/><w:lang w:val="en-US" w:eastAsia="ja-JP"/></w:rPr></w:rPrDefault></w:docDefaults>`
    + style('Normal', 'Normal', '<w:snapToGrid w:val="0"/><w:spacing w:after="60" w:line="300" w:lineRule="auto"/>', '') + style('Title', 'Title', '<w:keepNext/><w:spacing w:after="60"/>', '<w:b/><w:sz w:val="34"/><w:szCs w:val="34"/>')
    + style('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="0"/>', '<w:b/><w:color w:val="1E4B3C"/><w:sz w:val="25"/><w:szCs w:val="25"/>', '<w:next w:val="Normal"/>')
    + style('Cell', '表の文字', '<w:spacing w:after="0" w:line="270" w:lineRule="auto"/>', '<w:sz w:val="20"/><w:szCs w:val="20"/>') + style('Gap', '表のあと', '<w:spacing w:after="0" w:line="120" w:lineRule="exact"/>', '<w:sz w:val="8"/>') + '</w:styles>';
  // parts: h, p, table, image で作ったものの並び
  const file = (title, parts) => {
    const pics = []; const body = parts.flat().filter(Boolean).map(x => typeof x === 'string' ? x : (pics.push(x.g.png), drawing(x, pics.length))).join('');
    const rel = (id, t, to) => `<Relationship Id="${id}" Type="${R}/${t}" Target="${to}"/>`, rels = s => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${s}</Relationships>`;
    const M = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
    return zip([
      ['[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="${M}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${M}styles+xml"/><Override PartName="/word/footer1.xml" ContentType="${M}footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
      ['_rels/.rels', rels(rel('r1', 'officeDocument', 'word/document.xml') + '<Relationship Id="r2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>')],
      ['docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${X(title)}</dc:title></cp:coreProperties>`],
      ['word/_rels/document.xml.rels', rels(rel('s1', 'styles', 'styles.xml') + rel('f1', 'footer', 'footer1.xml') + pics.map((_, i) => rel('g' + (i + 1), 'image', `media/g${i + 1}.png`)).join(''))],
      ['word/styles.xml', STYLES],
      ['word/footer1.xml', `${HEAD}<w:ftr ${W}><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`],
      ['word/document.xml', `${HEAD}<w:document ${W} xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="f1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`],
      ...pics.map((b, i) => [`word/media/g${i + 1}.png`, b])]);
  };
  // ページの図(svg)を、明るい配色のpngにする
  const LOOK = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'font-size', 'font-weight', 'font-family', 'text-anchor'];
  const png = async el => {
    const root = document.documentElement, old = root.style.colorScheme, c = el.cloneNode(true), box = el.viewBox.baseVal, w = box.width, hh = box.height; let bg;
    try { root.style.colorScheme = 'light'; const a = [el, ...el.querySelectorAll('*')], b = [c, ...c.querySelectorAll('*')]; a.forEach((x, i) => { if (x.closest('defs')) return; const s = getComputedStyle(x); LOOK.forEach(k => b[i].style.setProperty(k, s.getPropertyValue(k))); }); bg = getComputedStyle(el.closest('.bb') || document.body).backgroundColor; }
    finally { root.style.colorScheme = old; }
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', w); c.setAttribute('height', hh);
    const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); await im.decode();
    const v = document.createElement('canvas'), g = v.getContext('2d'), z = 3; v.width = w * z; v.height = hh * z; g.fillStyle = bg; g.fillRect(0, 0, v.width, v.height); g.drawImage(im, 0, 0, v.width, v.height);
    const bl = await new Promise(r => v.toBlob(r, 'image/png')); return {png: new Uint8Array(await bl.arrayBuffer()), w, h: hh, alt: el.getAttribute('aria-label') || ''};
  };
  const save = (bytes, name) => { const u = URL.createObjectURL(new Blob([bytes], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})), a = document.createElement('a'); a.href = u; a.download = name.replace(/[\\/:*?"<>|]/g, '・') + '.docx'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  return {h, p, table, image, file, png, save, title: s => para(s, {style: 'Title'})};
})();

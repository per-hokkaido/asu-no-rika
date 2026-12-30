# あすの理科(ベータ版)

理科の先生が、明日の授業の叩き台をさがすサイトです。学年、単元、授業の形を選ぶと、1時間の流れ、準備、黒板に映す問い、返し方が出ます。

## 直し方

### いちばん簡単な方法
Claudeのプロジェクトに「ここをこう直して」と書いてください。

### 自分で直す方法
1. 下の表から、直したいファイルを開きます。
2. 右上の鉛筆の印を押し、文章を直します。
3. 緑の「Commit changes」を押します。
4. 数分たつと、サイトに出ます。

| 直したいこと | ファイル |
| --- | --- |
| 授業案(流れ、発問、準備、板書など) | [naiyou/jugyou](naiyou/jugyou) の中の、`denryu`(電流)、`teko`(てこ)、`nageage`(投げ上げ) |
| お知らせ、フォームのURL、出す授業案 | [naiyou/settei.txt](naiyou/settei.txt) |
| 素朴概念の一覧 | [naiyou/soboku.csv](naiyou/soboku.csv) |
| AIに授業案を頼むときの約束 | [naiyou/ai.txt](naiyou/ai.txt) |
| Wordファイルの見出しや順番 | [sagasu.html](sagasu.html) の `toWord` のところ(文字の大きさなどは [word.js](word.js)) |
| 単元と素朴概念の対応 | [naiyou/tangen.csv](naiyou/tangen.csv) |

2つの表(csv)は、Excelでも開けます。Excelで直したときは「CSV UTF-8」で保存し、[naiyouフォルダ](naiyou)の「Add file」→「Upload files」で、同じ名前のまま入れてください。

### 気をつけること
- 「問い: 」のような行の始まりと、区切りの線 `|` は変えないでください。
- 「変えたい考え」は、素朴概念の一覧の文と同じにしてください。

### まちがえても、サイトはこわれません
保存すると、公開の前に自動で確認します。形のまちがいがあれば公開は止まり、前のサイトがそのまま残ります。何行目を直せばよいかは、「[Actions](../../actions)」の赤い印を開くと出ます。前の文章は、ファイルの「History」からいつでも見られます。

なお、確認できるのは形だけです。理科の内容が正しいかは、人の目で確かめてください。

## 授業案を足す
`naiyou/jugyou` のファイルを1つ写して新しい名前(英数字)で保存し、中身を書きかえます。次に `settei.txt` へ「授業案: 新しい名前」の行を足します。

## Googleサイトに入れる
「挿入」→「埋め込む」→「URL」に、`https://per-hokkaido.github.io/asu-no-rika/sagasu.html` を入れます。素朴概念の検索は、`https://per-hokkaido.github.io/asu-no-rika/soboku.html` です。

## 検索サイトに出す
ベータ版のあいだは、Googleなどの検索に出ない設定です。出すときは、`index.html`、`sagasu.html`、`soboku.html` から `<meta name="robots" content="noindex">` の行を消します。

## 出典と利用条件
素朴概念と活動は、Best Evidence Science Teaching (BEST), University of York Science Education Group をもとに、翻訳し改変したものです。[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.ja) に従い、非営利で使ってください。BESTの開発チームが推奨するものではありません。

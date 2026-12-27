# とびだせ どうぶつたちの森

海辺の丘の小さな村で、のんびり暮らすオリジナル3Dライフシム。
スマホ縦画面前提のWebゲーム（three.js r185）。**非商用**の個人制作。

主人公・住民・名前・曲・文章はオリジナルです。村を徘徊するペット3匹は
Kenney「Cube Pets」（CC0）の既存3Dモデルを使用しています（下記クレジット参照）。

## 遊び方

- **住人とうろく**: 電車の中で車掌のミケに名前（6文字まで）・名前の印象への
  受け答えで決まる性別・村名（6文字まで）・顔立ちの質問をされて、駅で秘書の
  モカと住民3人に村長と決めつけられて迎えられます。役場でテントの場所と
  誕生日を登録し、広場で村長就任の記念樹を植えて自由行動へ。
  家の頭金（10,000コイン）は役場へ一括払いです。
- **つづきから**: セーブした名前・村名・見た目で再開します。
- **移動**: 画面をドラッグすると、触った場所にスティックが出ます（離すと消えます）。
  タップした場所へ歩くこともできます。PCは WASD / 矢印キー。
- **行動**: 右下の大きなボタン。近くにあるものに合わせて「はなす」「つる」「むしとり」等に変わります。
- **釣り**: 水辺（海・川・池）でボタンを押して投げ、魚の影が近づいて「❗」が出たらもう一度押す。
- **虫とり**: 虫の近くでボタン。走って近づくと逃げます。
- **果物**: 実のなった木を揺らすと落ちてきます。拾って売れます。
- **化石**: 地面のキラキラを掘ってみてください（毎日復活）。
- **お店**: うみかぜ商店（朝7時〜夜10時）で持ち物を売ったり、家具を買ったりできます。
- **模様替え**: 自宅に入って右下ボタン。家具を選んで床をタップで配置、置いた家具タップで回転/片付け。
- **時間**: 現実の時計と連動します。設定（⚙️）で時間を固定もできます。
- セーブは自動（ブラウザのlocalStorage）。

## 開発

静的サイトです。ローカルサーバで開いてください（ES modulesのため file:// では動きません）。

```sh
python3 -m http.server 8931
# http://localhost:8931/
```

- `index.html` / `css/style.css` / `js/main.js` / `js/gfx.js` — ゲーム本体とグラフィック基盤
  （プロシージャルテクスチャ・ポストプロセス・パーティクル・SVGアイコン）
- `lib/` — three.js r185（MIT、LICENSE.txt同梱）。`lib/addons/` は公式examplesの
  GLTFLoader / BufferGeometryUtils / SkeletonUtils（同じくMIT）
- `assets/models/` — Kenney Cube Pets のglTFモデル3点（CC0）
- `docs/research.md` — 参照リポジトリ20件の役割分担・事例・システム分解
- `docs/graphics-research.md` — グラフィック抜本改修の調査表（X/Web事例・モデル・シェーダー・UI・採用/不採用）
- `docs/design.md` — 第1弾の範囲と第2段階計画
- `tools/qa.mjs` — ヘッドレスChromeで自動テスト＋縦画面スクリーンショット
  （`?test=1` で16項目の自己テスト、`?scene=talk` 等で各シーン撮影）
- `screenshots/` — 検証スクリーンショット（390×844）

## クレジット / ライセンス表示

- three.js © three.js authors — MIT License（`lib/LICENSE.txt`、GLTFLoader等addons含む）
- ペットモデル: Kenney「Cube Pets」https://kenney.nl/assets/cube-pets — CC0 1.0
  （animal-bunny / animal-cat / animal-fox のglTF。帰属不要だが感謝を込めて明記）
- BGM/SE: OpenGameArtのCC0素材（qubodup / Bobjt / Memoraphile / Tozan /
  wobbleboxx / yd / Kenney）。曲名・URL・使用箇所は
  `docs/graphics-research.md` のクレジット表に明記
- ボイス: どうぶつ語方式（`js/voice.js`）。録音ガイドは `docs/voice-recording.md`、
  収録ツールは `tools/voice-recorder.html`。録音が届くまでは仮シンセ音
- フォント: Mochiy Pop One（ロゴ）/ Zen Maru Gothic（UI・見出し）/
  Kiwi Maru（会話文）— SIL Open Font License 1.1（Google Fonts配信）
- アプリアイコン: 自前描画（`tools/make-icons.py`、`assets/icons/`）。
  PWA対応（`manifest.json`）でホーム画面に追加できます
- テクスチャ・アイコン・キャラクター造形はすべて自前生成/自前実装です。
- 本作は非商用です。参照した各リポジトリ・素材のライセンスと採用/不採用は
  `docs/research.md` と `docs/graphics-research.md` の表を参照。

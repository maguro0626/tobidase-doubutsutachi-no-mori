# グラフィック抜本改修 調査表 — とびだせ どうぶつたちの森（2026-12-27）

前提: 非商用確定（非商用条件のモデル・素材・コード使用可、ただし表示・条件は守る）。
任天堂IPの素材・キャラ・曲・ロゴそのものは使わない。本家は品質の物差し。
スマホ縦画面（iPhone 14 Plus）60fps目標、画質は自動で段階調整。

## 1. X / Twitter 事例

Xはクラウドブラウザで403のため直接開かず、Yahoo!リアルタイム検索とWeb検索で収集した。

| 経路 | 結果 |
|---|---|
| x.com直接 | 開いていない。既知実測（2026-12-10、4回連続HTTP 403） |
| `site:x.com three.js cozy game` | 検索結果なし |
| Yahoo!リアルタイム検索 | 取得成功。ただし投稿URLは省略表示で完全URL・投稿IDは取得できず、作者と要約のみ記録 |

Yahoo経由で確認できた投稿（完全URL未取得）:

| 作者 | 内容要約 | 活かした点 |
|---|---|---|
| @luta_ai | Opus＋three.js(WebGPU)で数時間制作、キャラと効果音以外は全てコード | コード生成プリミティブ＋シェーダで質感を作る方向の裏付け |
| @ai_300（鈴木） | Three.jsで歩ける3D空間＋カメラ視点リアルタイム変更 | 縦画面でも歩ける箱庭＋カメラ追従 |
| 作者名未取得 | Astra×Blender(Python)×Three.jsで100%コードのミニチュア | ジオラマ構図そのものが完成度に見える |
| 作者名未取得 | プロシージャル木生成MIT「EZ-Tree」、LODで20,000→4,156三角形 | 木はプロシージャル＋LOD、三角形数はスマホ向けに削減 |
| 作者名未取得 | 丸から作った3Dひつじの解説動画 | 丸いプリミティブ＋目・耳で動物住民 |

結論: X単体からは「どうぶつの森風three.js」の完成事例を完全URL付きで回収できなかった。
cozy系の定番事例はWeb/GitHub側が本命だった。

## 2. Web / GitHub 事例（完全URL確認済み）

| 事例 | URL | 活かした点 |
|---|---|---|
| Messenger (Abeto) | https://messenger.abeto.co/ | 小さな惑星を配達するThree.jsゲーム。球面湾曲・着せ替え・軽さ（約5.7MB級）の物差し |
| Messenger技術解説 | https://webgpu.com/showcase/messenger/ | Draco/KTX2圧縮＋BVH判定がスマホで滑らかにする定石 |
| Glowin/messager (MIT) | https://github.com/glowin/messager | MeshToonMaterial＋OutlineEffect、プリミティブのみのセルシェード構成（技法参考） |
| Pritha1610/Small-Atlas | https://github.com/pritha1610/small-atlas | テクスチャほぼ無し、色面＋グラデーションランプで統一 |
| RusherXB/our-little-universe-web | https://github.com/RusherXB/our-little-universe-web | 仮想スティック、画質3段階＋動的解像度 |
| StudyGotchi世界可視化メモ | https://github.com/pjc0210/studygotchi/blob/HEAD/docs/research/game-art/06-world-visualization.md | 浮島ジオラマ、Kenney Cube Pets(CC0)、暖色光＋半球光、Bloom/Vignette |
| hackclub/neighborhood解説 | https://deepwiki.com/hackclub/neighborhood/4.1-3d-scene-and-rendering | どうぶつの森風配色の数値（空・霧・環境光を暖色寄り） |
| Dearwind | https://awesomebuilders.dev/daily/20261109?sort=liked&language=en | 「Animal Crossing meets Kiki's Delivery Service」、ThreeJSで約2ヶ月 |
| itch.io cozy devlog | https://itch.io/t/7530776/building-my-first-cozy-3d-browser-game-as-a-solo-developer-devlog-1 | 農業・島生活、天気・昼夜、モバイル対応の優先順位 |
| Maya Nedeljkovich toon shader | https://www.maya-ndljk.com/blog/threejs-basic-toon-shader | フラット色／コアシャドウ／スペキュラ／リムライト／受影の5要素 |
| vinish.dev Free Shaders | https://vinish.dev/free-3d-models/shaders | Cartoon Toon／Wind Grass等20種、CC BY 4.0（クレジット必須のため技法参考に留めた） |
| Cortiz stylized grass | https://threejsamples.com/work/stylized-gpu-grass | 53,000本の草、土色マスクで地面と草を同時に色付け（本数はスマホ向けに削減して採用） |
| ToonLab | https://toonlab.io/docs/library | 水・空・植生の手続き生成。導入が重いため技法参照のみ |
| Olaf Dev stylized shaders | https://olaf-dev.itch.io/10-free-stylized-game-shaders-starter-pack | Cel Toon／Ghibli Water／Wind Grass。itch経由DLのため技法参考 |

## 3. UI素材・アイコン・フォント

| 名前 | URL | ライセンス | 判断 |
|---|---|---|---|
| Willowbrook UI | https://breathinghuman.itch.io/willowbrook-ui | 個人・商用可、改変可、帰属任意、単体再配布禁止 | 候補◎だがitch経由DLで直リンク取得できず未採用。色・構成の参考 |
| Kenney UI Pack | https://kenney.nl/assets/ui-pack | CC0 | 直zipは302→403で陳腐化。公式ページ経由が必要なため未採用 |
| Cozy UI Kit | https://gloopgraphics.itch.io/cozy-ui-kit/devlog/1842768/now-live-free-v11-a-cozy-decor-set-in-all-4-themes | 無制限利用可、クレジット不要 | 木製看板・リボンの型を参考 |
| Crisp Cute | https://anipixels.github.io/packs/crisp-cute/index.html | ロイヤリティフリー、再配布禁止 | 「soft, chunky」粘土ボタンの型を参考 |
| SmartKit Cozy Game UI | https://smart-kit.itch.io/smartkit-cozy-game-ui-pack-vol1 | 商用・非商用可、再配布禁止 | 吹き出し・名札の構成を参考 |
| Phosphor Icons | https://github.com/phosphor-icons/core | MIT | duotone（二色）アイコンの考え方を採用し、アイコン自体は自作SVG |
| Lucide | https://lucide.dev | ISC | 機能アイコンの参考 |
| game-icons.net | https://game-icons.net | CC BY 3.0 | 戦闘寄りで硬いため不採用 |
| Mochiy Pop One | Google Fonts配信 | SIL OFL 1.1 | **採用**（タイトルロゴ。もちっと極太の丸ゴで一目で森ライクと分かる） |
| Zen Maru Gothic | Google Fonts配信 | SIL OFL 1.1 | **採用**（UI・見出し・ボタン・名前タグ。500/700/900） |
| Kiwi Maru | Google Fonts配信 | SIL OFL 1.1 | **採用**（会話文。明朝の運筆を残した温かい丸文字で、吹き出しの温度感が出る） |
| M PLUS Rounded 1c | Google Fonts配信 | SIL OFL 1.1 | 不採用（すっきりモダンだが個性と「森の温度感」が薄い） |
| Kosugi Maru | Google Fonts配信 | Apache 2.0 | 不採用（1ウェイトのみで階層が作れない） |
| Kaisei Decol | Google Fonts配信 | SIL OFL 1.1 | 保留（看板・手紙等のアクセント候補） |
| Yusei Magic / Hachi Maru Pop | Google Fonts配信 | SIL OFL 1.1 | 不採用（手書きのクセが強く長文会話に不向き） |
| Dela Gothic One / Reggae One | Google Fonts配信 | SIL OFL 1.1 | 不採用（圧・躍動感が強すぎてほのぼの感と真逆） |

フォント選定（2026-12-28改修）: 本家は「名前は丸ゴシック、会話本文は
ポップだが読みやすいゴシック」の共存が特徴のため、ロゴ=Mochiy Pop One、
会話=Kiwi Maru 500、UI/見出し=Zen Maru Gothic 500/700/900の3役に分けた。
日本語Webフォントは転送量が大きいため、Google Fontsのunicode-range
サブセット配信で、使うウェイトを上記4つに絞って読む。

## 4. 実際に取り入れたもの（v2グラフィック改修）

すべて自前実装・自前生成（外部コード/素材の流用なし）。技法の出典は上表。

- **プロシージャルテクスチャ**（`js/gfx.js`）: 村全体を描いた2048px地面マップ
  （三角パターン草地・土の道・石畳広場・砂浜・花壇）、瓦屋根、漆喰壁＋レンガ帯、
  木目、樹皮、葉クラスタ、布（ストライプ/チェック/ドット/星/葉）、石材、
  壁紙、床板、看板文字、ドアパネル、雲/花びら/草刃スプライト。
- **マテリアル強化シェーダ**: 全マテリアルに地面湾曲＋ワールド座標ノイズの色むら＋
  フレネル・リムライトを注入（toon/rim事例の技法）。
- **環境光IBL**: グラデーションシーンからPMREM生成（RoomEnvironment相当を自前で）。
- **ポストプロセス**: MSAA付きHalfFloat RT＋1パス合成
  （ミップブルーム、彩度・暖色グレーディング、影の青緑、ビネット）。
  EffectComposer/UnrealBloomPass相当を自前実装し、依存ファイルなし。
- **水面シェーダ**: 岸距離による浅瀬グラデーション、寄せ返す泡帯、
  コースティクス風の網、太陽グリント、フレネル。
- **空シェーダ**: 地平線の霞、太陽グロー、月（欠け付き）、瞬く星2層。
- **草**: クロスクワッド＋アルファ草テクスチャのInstancedMesh（最大6,500株）、
  頂点シェーダで風に揺れる。花は花びら5枚＋中心＋茎＋葉のインスタンシング。
- **パーティクル**: 花びら（昼）、蛍（夜）、煙突の煙、噴水のしぶき。
  位置計算は頂点シェーダ。
- **キャラクター**: 顔（白目・虹彩・瞳孔・ハイライト・まつげ・眉・ほっぺ・鼻・
  笑顔/開口の表情切替）、髪の束、服（布テクスチャ・襟・ボタン・ポケット・
  スカート/短パン・リボン/ネクタイ）、手（指付き）、靴（ソール・つま先・ストラップ）、
  種別耳・しっぽ（歩行で揺れる二次運動）、コンタクトシャドウ。
- **建物・小物**: 瓦屋根・妻壁・角柱・雨戸・カーテン・リース・花箱・ポスト・
  煙突、商店の文字看板・スカラップ日よけ・ショーウィンドウ、噴水2段＋花壇リング、
  街灯（ガラス格子＋グロー）、ベンチ、道標、舟、パラソル、井戸、洗濯物、低木、
  遠くの丘と山並み。
- **UI**: 絵文字全廃→自作デュオトーンSVGアイコン＋色バッジ、
  Zen Maru Gothic＋M PLUS Rounded 1c、粘土風ボタン（厚い下影）、
  名前タグが食い込む吹き出し＋しっぽ、タイトルロゴ作り直し。
- **性能**: 静的結合をマテリアル×空間チャンク化して視錐台カリング、
  影マップ更新頻度を画質で間引き、fps連動の自動画質調整
  （解像度・ブルーム・影解像度・草本数）、設定で手動切替も可。

## 5. モデル素材の候補表（実際に取得して検証したものを含む）

| 名前 | URL | ライセンス | 形式/サイズ | 判断と理由 |
|---|---|---|---|---|
| Kenney Cube Pets | https://kenney.nl/assets/cube-pets | CC0 1.0（公式ページで確認、45点・アニメーション付き） | glTF/FBX/OBJ。1点101〜184KB | **採用（ペット3匹）**。bunny/cat/foxのglbを実際に取得し、idle/walk/run/eat/dance/gesture等のクリップ入りを確認して村に徘徊させた。ただし四足のキューブ体型で服が無く、二足歩行＋服＋表情の住民には本家から遠いため住民の置き換えには使わない |
| Kenney Mini Characters | https://kenney.nl/assets/mini-characters | CC0 | glTF。キャラ1点約250〜280KB、32クリップ | 不採用。実際にglbとサムネイルを確認したが、ブロック体型・固定の髪/肌/服で、顔パーツ・表情・着せ替えの自由度が自前造形より低く本家から遠い |
| Kenney Blocky Characters | https://kenney.nl/assets/blocky-characters | CC0 | glTF＋スキンPNG、27クリップ | 不採用。ボクセル体型で村の丸い造形と不整合 |
| Kenney Furniture Kit / Nature Kit | https://kenney.nl/assets/furniture-kit ほか | CC0 | glTF、1点数KB〜40KB | 不採用。低ポリ単色で、木目・布柄テクスチャ付きの自前家具/植生より質感が落ちるため |
| Quaternius Ultimate Animated Animals | https://quaternius.com/packs/ultimateanimatedanimals.html | CC0 | FBX/OBJ/glTF/.blend、12種・各12クリップ超 | 不採用。馬・牛・狼など四足の野生動物で、住民にもペットにも体型が合わない。DLはGoogle Drive経由で不安定という報告あり |
| Quaternius Universal Base Characters | https://quaternius.itch.io/universal-base-characters | CC0 | glTF/FBX | 不採用。等身寄りの素体で、ちび頭身＋丸顔の本家体型と合わない。服・髪の作り込みが別途必要 |
| KayKit Adventurers | https://kaylousberg.itch.io/kaykit-adventurers | CC0 | FBX/glTF、約75クリップ | 不採用。ファンタジー冒険者で村の日常服住民と世界観が合わない。itch経由DL |
| Gobkit Free Animal Pack | https://gobkit.itch.io/gobkit-free-animal-pack | CC0 | GLB、共有スケルトン | 不採用。itch経由DLで直リンク安定取得できず。Cube Petsで足りた |
| Poly Pizza | https://poly.pizza | CC0/CC-BY（モデル別） | GLB/FBX | 不採用。品質・体型がばらばらで統一感が出ない。CC-BYは帰属管理が増える |
| Sketchfab CCモデル | https://sketchfab.com | CC-BY等（モデル別） | glTF | 不採用。DLにログインが必要なものが多く、体型・質感の統一も難しい |
| Mixamo | https://www.mixamo.com | Adobe規約（再配布制限） | FBX | 不採用。ログイン必須・等身キャラ前提・再配布条件が非商用公開と相性が悪い |

取得経路の証拠: Kenney公式ページでCC0・45点・アニメーション付きを確認。
glb実ファイルはCC0ミラー（Hidencod/tge-assets、GitHub Pages配信の
catalog.json＋packs/配下）から取得し、GLBヘッダとJSONチャンクを解析して
メッシュ数・クリップ名・サイズを実測した（bunny 140,744B / cat 173,668B /
fox 150,744B）。読み込みにはthree.js公式examplesのGLTFLoader（MIT）を
`lib/addons/` に同梱した。

結論: 「既存モデルを全部使う」より、住民は自前造形（顔・服・表情・二次運動まで
作り込み済み）の方が本家に近く、既存モデルはアニメーション付きペットとして
組み込むのが品質最大だった。使えるものは実際に組み込み、落としたものは
体型・質感・取得経路の理由を明記した。

追加候補（並行調査で直リンク・ライセンス確認済み、今回は不採用）:

| 名前 | URL | ライセンス | 判断 |
|---|---|---|---|
| J-Toastie CUTES（ちび人間21体） | https://poly.pizza/m/6kFNcL9OnO | CC-BY 3.0 | ちび具合は良いが帰属管理とアニメ要確認。主人公差し替え候補として保留 |
| Quaternius Stylized Nature MegaKit | https://quaternius.com/packs/stylizednaturemegakit.html | CC0（無料は一部） | 見た目は良いが無料範囲確認と手動DLが必要。次回格上げ候補 |
| Quaternius Medieval Village MegaKit | https://quaternius.com/packs/medievalvillagemegakit.html | CC0（無料は一部） | 同上。家モジュールの次回候補 |
| Avramania Free Low-Poly Medieval Collection | https://avramania.itch.io/free-collection | CC0 | itch経由・直リンク期限付きのため今回は見送り |
| Hanamori Village Kit（和風44点） | https://elliottfhotmailfr.itch.io/hanamori-village-kit | CC0 | 和風区画を作る時の候補。今回は見送り |
| AlmsyONE / Cozy Hollow | itch.io各ページ | 独自（再配布不可） | 公開リポジトリ同梱が問題になるため不採用 |
| Poly Haven | https://polyhaven.com/models | CC0 | 写実系で画風不一致 |
| Mint chibi / 3DAssets.dev | 各サイト | CC0表示 | 1体1MB超・18k tris超・アニメ無しでスマホに重いため不採用 |
| EZ-Tree | https://github.com/dgreenheck/ez-tree | MIT | オフライン生成→GLBベイクの次回樹木格上げ候補 |
| pmndrs/postprocessing・N8AO | https://github.com/pmndrs/postprocessing / https://github.com/N8python/n8ao | Zlib / CC0 | 自前1パス合成で足りているため現時点では不採用。エフェクト追加時に再検討 |
| lygia | https://github.com/patriciogonzalezvivo/lygia | 非商用可（Prosperity） | 非商用確定なので使用可だが、依存を広げないため今回は自作シェーダのみ |

## 6. シェーダー・ポストプロセスの候補表

| 技法/出典 | URL | ライセンス | 判断 |
|---|---|---|---|
| three.js公式examples（EffectComposer/UnrealBloomPass/OutlinePass等） | https://github.com/mrdoob/three.js | MIT | 技法採用・自前実装。依存ファイルを増やさずMSAA付きRT＋1パス合成で同等機能（ミップブルーム・グレーディング・ビネット）を実装。GLTFLoaderのみ公式コードを同梱 |
| MeshToonMaterial＋OutlineEffect（Glowin/messager） | https://github.com/glowin/messager | MIT | 技法参考。全面トゥーン化は影が硬くなり本家の柔らかい光と合わないため、リムライト＋色むら注入に留めた |
| Cortiz stylized grass | https://threejsamples.com/work/stylized-gpu-grass | サンプル公開 | 技法採用。53,000本はスマホに重いため最大6,500株＋画質連動に削減 |
| Maya Nedeljkovich toon shader解説 | https://www.maya-ndljk.com/blog/threejs-basic-toon-shader | 記事 | 技法参考（リムライト・コアシャドウの考え方） |
| vinish.dev Free Shaders | https://vinish.dev/free-3d-models/shaders | CC BY 4.0 | 技法参考のみ。帰属表示の管理を増やさないためコード流用なし |
| ToonLab | https://toonlab.io/docs/library | 独自 | 不採用。導入が重く、単一HTML構成と相性が悪い |
| Olaf Dev stylized shaders | https://olaf-dev.itch.io/10-free-stylized-game-shaders-starter-pack | itch配布 | 技法参考のみ。itch経由DLのため直取得せず |
| SSAO（three.js SSAOPass等） | https://github.com/mrdoob/three.js | MIT | 不採用。スマホ負荷が大きく、コンタクトシャドウ＋影の色付けで代替 |
| アウトライン（背面法/OutlinePass） | — | — | 不採用。本家は輪郭線なしの柔らかい造形のため、入れると逆に遠ざかる |

## 7. 自己批評ループ記録（撮影→名指し→修正→再撮影）

1. 第1弾スクショ: 平面色の球＋円柱、絵文字UI、地面は単色 → テクスチャ全面化・
   SVGアイコン化・キャラ造形作り込み・ポストプロセス導入（v2）。
2. v2夜スクショ: 葉が暗くまだら、草が濃く高い → 葉テクスチャを明るく、
   草の色・高さを調整。
3. v2昼スクショ（02_village_day）: 花びらが白い塊で大きい、草が黒く尖る、
   道の石がまだら過ぎる、主人公の服がパジャマ風、帽子が大きい、
   バッグ/図鑑アイコンが読めない → 花びら縮小＋半透明化、草刃を明るく、
   道を淡く石を減量、服を葉柄ティールに、帽子のつば縮小、アイコン描き直し。
4. タイトルスクショ（01_title）: ロゴ「どうぶつたちの森」がカードからはみ出す
   → フォントをvw連動にしカード余白を調整。
5. 会話スクショ（05_talk）: うさぎ住民の顔・耳・リボンは読めるが、
   主人公の後頭部と帽子が画面中央を占める → 会話時は現状維持
   （本家も主人公が手前に来る構図）。吹き出し・名前タグは切れなし。
6. 性能実測: 最適化前970ドローコール/139万三角形 → キャラ静的パーツ結合・
   空間チャンク結合・球セグメント削減・影更新間引き・ブルーム少タップ化で
   画質1で338コール/約46万三角形まで削減（ヘッドレス実測）。

## 8. クレジット表

| 対象 | 出典 | ライセンス | 使用箇所 |
|---|---|---|---|
| three.js r185 本体＋GLTFLoader等addons | https://github.com/mrdoob/three.js | MIT | `lib/`、`lib/addons/` |
| Kenney Cube Pets（bunny/cat/fox） | https://kenney.nl/assets/cube-pets | CC0 1.0 | `assets/models/`、村のペット |
| Mochiy Pop One / Zen Maru Gothic / Kiwi Maru | Google Fonts | SIL OFL 1.1 | ロゴ／UI・見出し／会話文 |
| アプリアイコン | 自前描画（`tools/make-icons.py`） | — | `assets/icons/`（1024/512/192/180/maskable/favicon）、PWA manifest |
| テクスチャ・アイコン・住民/主人公造形・シェーダー | 自前生成/自前実装 | — | `js/gfx.js`、`js/main.js` |
| BGM 朝/室内「menumusicloop-tiggo」qubodup | https://opengameart.org/content/two-simple-game-music-loops | CC0 | `assets/audio/bgm_morning.ogg` |
| BGM 昼「levelmusicloop-tigrun」qubodup | 同上 | CC0 | `assets/audio/bgm_day.ogg` |
| BGM 夕「Peaceful Dwarves Workshop」Bobjt | https://opengameart.org/node/87930 | CC0（CC-BY 3.0とのデュアル、CC0で使用） | `assets/audio/bgm_evening.ogg` |
| BGM 夜「I Do Know」Memoraphile | https://opengameart.org/content/i-do-know | CC0 | `assets/audio/bgm_night.ogg`（64秒に切り取りフェード） |
| BGM 商店「Cheesy Loop 1」Tozan | https://opengameart.org/node/144127 | CC0 | `assets/audio/bgm_shop.ogg` |
| SE コイン/取得ジングル wobbleboxx | https://opengameart.org/content/level-up-power-up-coin-get-13-sounds | CC0 | `se_coin.ogg` / `se_jingle.ogg` |
| SE ドア/足音/会話 yd | https://opengameart.org/content/platformer-sounds-terminal-interaction-door-shots-bang-and-footsteps | CC0 | `se_door.ogg` / `se_step.ogg` / `se_talk.ogg` |
| SE UIポップ Kenney | https://opengameart.org/content/51-ui-sound-effects-buttons-switches-and-clicks | CC0 | `se_pop.ogg` |
| どうぶつ語ボイス | 太智くん録音予定（`docs/voice-recording.md`） | 本人提供 | `assets/voice/`。届くまでは仮シンセ |

音素材の選定メモ: DOVA-SYNDROMEは2026-09にOpenTracksへ改名し、
2026-12からアカウント登録が必須になったため直取得できず不採用。
効果音ラボ・魔王魂・freesoundも登録/規約確認の壁があるため、
ライセンスが明確で直取得できるOpenGameArtのCC0素材を採用した。
水しぶき・虫とりの素振り・掘る音・木を揺らす音・魚の食いつきは
合うCC0素材が見つからなかったため従来シンセを代替として残した。
BGMは時間帯/場所ごとに遅延読み込み＋2.2秒クロスフェード、
素材が読めない環境では従来の生成BGMへ自動フォールバックする。

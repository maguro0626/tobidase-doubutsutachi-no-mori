# 大規模拡張 調査・BGM差し替え — とびだせ どうぶつたちの森（2026-12-28）

前提: スマホ縦画面・three.js・**非商用確定**（非商用可素材も可、ただしライセンス条件・表示は守る）。
任天堂の素材・曲・キャラはコピーしない。既存調査（`docs/research.md` の20件＋事例、
`docs/graphics-research.md` のモデル/シェーダ/UI候補）と重複しない新規調査のみをここに記録する。
調査方法: Web検索で実際にリポジトリを確認（README/ライセンス表示ベース。コード監査・実プレイは未実施）。
流用する場合は各リポジトリの LICENSE ファイルを個別に再確認すること。

ユーザー指示（2026-12-28）: 「BGMが禍々しすぎる上にうるさい。もっと小さく、ほのぼの。
夜は落ち着くリラックス」「様々なリポジトリも検索して参照」。

---

## 1. リポジトリ調査（新規22件）

### 1-A. 生活シム本体・システム設計

| # | リポジトリ | 内容 | ライセンス | 判断・組み込み方法 |
|---|---|---|---|---|
| 1 | [qamotech/pi（Puddlewick Isle）](https://github.com/qamotech/pi) | 現実時計連動の島生活シム単一HTML PWA。釣り38種・虫34種・化石・住民・市場・家の増築、天気は日付シード、生成WebAudio音楽、ヘッドレステスト約60件 | MIT | **採用（システム設計の参考）**。本作と最も近い完成形。「新日は朝5時」「天気は日付シードで決定的」「魚影サイズで狙う/虫は忍び足で逃げない」等の仕様の切り方を参考に自前実装。コード流用はしない（2D canvas前提のため） |
| 2 | [juw12/teduh](https://github.com/juw12/teduh) | three.js r160・ビルドなし・オフライン可の空村生活シム。キャラ作成、昼夜・雨、島40超、住民、農業・釣り | MIT（アーカイブ済み） | **採用（構成参考）**。「plain JS modules＋three.js同梱＋ネットワーク依存なし」は本作と同構成。島追加・住民配置・目標リスト（25 goals）の段階解放の設計を参考。保守停止のため依存にはしない |
| 3 | [KrasimirKralev/harvest-hollow](https://github.com/KrasimirKralev/harvest-hollow) | 2人協力3D農業（Node+Three.js）。作物25・動物12・レシピ136・クエスト64・季節イベント、セーブはクラッシュ安全なジャーナル | MIT | **参考（ボリューム設計）**。協力・サーバー前提は本作（1人用）と合わないが、「図鑑コレクション＋季節イベント＋町プロジェクト」の量の作り方とセーブのジャーナル方式は参考になる |
| 4 | [nervouna/glimmerbrook](https://github.com/nervouna/glimmerbrook) | 45°俯瞰3Dピクセル農業RPG。6ゾーン、14日×4季節カレンダー、祭り、生成WebAudio、タッチ対応 | MIT | **参考（季節・祭り）**。「短い季節カレンダー（14日）」は現実時計連動が重いスマホ勢向けの代替案として有効。本作は現実時計＋時間設定が既定なので、季節イベントの周期設計のみ参考 |
| 5 | [DJJJNabba/lantern-and-loam](https://github.com/DJJJJNabba/lantern-and-loam) | 棚田の農業生活シム。絵・音楽・音すべてコード生成、systems/ に住民・クエスト・釣り等を分離 | MIT | **参考（モジュール分割）**。拡張で main.js が肥大する前に `src/systems/` 的な分割（villagers/quests/fishing）を真似る価値あり |
| 6 | [Hearthlight/hearthlight.github.io](https://github.com/Hearthlight/hearthlight.github.io) | three.js 0.170・ビルドなし・全素材プロシージャル。農業・釣り（海/川/池/氷上）・家具・壁紙、生活シム要素入り | MIT | **採用（技法参考）**。「画像・音声ファイルゼロで全部コード生成＋低解像度描画＋トゥーン＋カラーグレーディング」は本作の方向と一致。釣りの水域別テーブル設計を参考 |
| 7 | [plasticmind/game-buildagon](https://github.com/plasticmind/game-buildagon) | three.js 六角グリッド箱庭。地形を掘ると池・滝、作った物に動物が住み着く（池→アヒル、家→猫）、動物ごとに生活時間 | 要確認（検索結果に表示なし） | **採用（仕組み参考）**。「環境を作ると生き物が来る」誘引テーブルは公共事業・庭づくりのご褒美設計に直結。ライセンス未確認のためコード流用は禁止、仕組みのみ |
| 8 | [buicongnguyen/cute_game（Zoo Garden）](https://github.com/buicongnguyen/cute_game) | three.js コージー3D冒険、Blender自作素材、GitHub Pages版あり | 要確認 | **参考のみ**。戦闘寄りで本作と方向が違う。Pages公開＋ソロ版分離の運用だけ参考 |

### 1-B. 地形・水・草木・天候（3D表現）

| # | リポジトリ | 内容 | ライセンス | 判断・組み込み方法 |
|---|---|---|---|---|
| 9 | [boona13/threejs-grass-water-shaders](https://github.com/boona13/threejs-grass-water-shaders) | スタイライズ草（InstancedMesh、風ノイズ、プレイヤー押し分け、斜面カリング）と水（マスク描画で池・川の形、ノイズLUT）のドロップイン実装。three ^0.170 / WebGL2 GLSL3 | 要確認 | **採用候補（技法）**。特に「草がプレイヤーに押されて倒れる push field」と「水マスクに円を描いて池を作る」は村拡張（池・川追加）に効く。本作の草は最大6,500株に削減済みなので、押し分けだけ自前シェーダへ移植するのが安全。コード流用前にライセンス確認必須 |
| 10 | [StarSharkk/konbini-town-3d](https://github.com/StarSharkk/konbini-town-3d) | 全プロシージャル（モデル・テクスチャなし）の浮島コンビニ町。天気7種・四季・24時間昼夜・祭り、雪/花びらが屋根に積もる、濡れ地面反射、雨の波紋、単一HTML約1.6MB | 要確認 | **採用（最重要参考）**。本作と思想が最も近い。「積雪・落花が面に溜まる」「濡れ地面」「季節で木が変わる」は拡張の目玉候補。モジュール分割（clouds.js / roofPiles.js 等）の切り方も参考。コード流用はライセンス確認後 |
| 11 | [maxliebscher/AllWeatherJS](https://github.com/maxliebscher/AllWeatherJS) | three.js向け天候シミュレーション。同じ風が雲・雨・木を動かす、空が雲影と水面反射を供給、四季・雨雪・霧、ステレオ音 | MIT（README表示） | **条件付き採用（技法）**。全部入れると重いが、「風を1つのパラメータで統一し草・雲・雨・木を連動させる」設計は本作にそのまま効く。three 0.185.1 対応で本作 r185 と整合 |
| 12 | [lewodro/fieldwork](https://github.com/lewodro/fieldwork) | ブラウザで地形・島を描いて GLB/heightmap/風データを書き出すエディタ。ビルドなし・依存なし | MIT | **採用（制作ツール）**。フィールド拡大時に「手で描いた島→GLB/heightmap書き出し」で地形を作る制作パイプライン候補。ランタイムには入れない |
| 13 | [CK42BB/procedural-landscapes-threejs](https://github.com/CK42BB/procedural-landscapes-threejs) | FBM/リッジド/ドメインワープのheightmap、チャンクLOD、斜面＋高さマテリアル、水 | MIT | **参考（地形生成）**。WebGPU前提部分は不採用。村の外周の丘・遠景をノイズで量産する際のパラメータ設計のみ参考 |
| 14 | [billpwchan/halcyon](https://github.com/billpwchan/halcyon) | FFT海・実スキャン植生43,000・昼夜・環境音合成の環礁シーン | MIT | **不採用（物差しのみ）**。写実・560MB素材でスマホ村とは真逆。ただし「音を周囲の環境から合成する」考え方は環境音の参考 |
| 15 | [gunyakov/three-hex-map](https://gunyakov.github.io/three-hex-map/) | InstancedBufferGeometryで地形・水・草・木を各1ドローコール、チャンク10×10で視錐台カリング、川・海岸泡 | 要確認 | **参考（性能）**。フィールド拡大時のチャンク分割＋レイヤー毎インスタンシングの数値感（106×66マップでも近景コスト一定）は本作の空間チャンク結合の次の手 |

### 1-C. キャラアニメーション

| # | リポジトリ | 内容 | ライセンス | 判断・組み込み方法 |
|---|---|---|---|---|
| 16 | [PabloMesquida/three-procedural-locomotion](https://github.com/PabloMesquida/three-procedural-locomotion) | 録画アニメなしで歩く・走る・曲がる・しゃがむ・跳ぶを毎フレーム計算。足の着地計画＋2ボーンIK＋地形追従、モーキャップ比較で検証 | MIT（0.x開発中） | **条件付き採用（技法）**。本作住民は自前造形でボーン前提が違うため直接は使えない。「速度から歩幅・ケイデンスを決める」「曲がる時に頭・胸が先行する」等の数値感を自前の手続き歩行（足振り・体の上下・耳/しっぽ二次運動）の調整に使う |
| 17 | [csims314/kinetic-grounds](https://github.com/csims314/kinetic-grounds) | three.js＋Rapierの三人称ロコモーション＋足/手IKショーケース、固定ステップカプセル | 要確認 | **不採用**。物理・等身キャラ前提で重い。固定ステップ＋接地スナップの考え方のみ既知 |
| 18 | [ekza-space/ekza-studio](https://github.com/ekza-space/ekza-studio) | ブラウザ内3Dモデリング/リギング/アニメーション（VRM/glTF、IK脚、ドープシート） | MIT | **参考（制作ツール）**。住民の表情・仕草クリップを手付けしたくなった時の制作側候補。ランタイム不採用 |

### 1-D. 住民AI・会話・UI

| # | リポジトリ | 内容 | ライセンス | 判断・組み込み方法 |
|---|---|---|---|---|
| 19 | [hX1-dev/worldweft](https://github.com/hX1-dev/worldweft) | 永続NPC世界ランタイム（Godot+Convex）。「エージェントは提案し、世界が決める」、住民の記憶・関係・噂・借金・喧嘩のオフライン生活シム | MIT | **採用（設計思想）**。会話文が勝手にアイテム/関係を変えない「ルールが正、文は演出」という分離は本作の住民会話・お願い生成に効く。Godot/Convex部分は不採用 |
| 20 | [WandernGeo/ao-world-engine](https://github.com/WandernGeo/ao-world-engine) | 決定的NPCスケジューリング（NPC_ID+tick で居場所が計算できる）、経済シム | AGPL-3.0 | **参考のみ（コード流用禁止）**。「通信・保存なしに時刻から住民の居場所を決定的に計算する」方式は、住民を増やしてもセーブが膨らまない設計として参考。AGPLのためコードは一切取り込まない |
| 21 | [Realistic-Farming/FS25_NPCFavor](https://github.com/Realistic-Farming/FS25_NPCFavor) | 欲求駆動NPC（エネルギー/社交/空腹/仕事満足）、性格5種、関係0-100・7段階、お願い、天候で予定変更、吹き出し | Other（NOASSERTION） | **参考のみ**。「固定スケジュールでなく欲求で動く」住民は本家の生活感に近いが、完全再現は重い。本作は性格×時間帯テーブル＋欲求を1〜2個（眠い/お腹すいた）だけ足す折衷が現実的。ライセンス不明のためコード流用禁止 |
| 22 | [goozz-ui/goozz-ui](https://github.com/goozz-ui/goozz-ui) | コージーUIキット（React/shadcn）。在庫・店・クエスト・地図・会話ボックス等のゲーム画面一式、触感のある厚いボタン、生成UI音 | MIT | **参考（UI設計）**。React前提のため直接導入はしない。「厚い下影の粘土ボタン＋紙カード」という本作UIの方向性の裏付けと、在庫/店/会話画面の情報配置の参考。0xtrou/cozy-ui も同系統だがライセンス表示が食い違う（NOASSERTION/MIT）ため不採用 |

### 1-E. 音響（生成音楽・環境音）

| # | リポジトリ | 内容 | ライセンス | 判断・組み込み方法 |
|---|---|---|---|---|
| 23 | [HalcyonVector/Petrichor](https://github.com/HalcyonVector/Petrichor) | 天気・時間帯・操作量で変わる生成アンビエント/ローファイ（Tone.js、サンプルなし） | MIT | **参考**。Tone.js依存は入れないが、「時間帯で音の密度を落とす（夜は音数最小）」というBGM設計原則の裏付け |
| 24 | [wpwoodjr/nightbloom](https://github.com/wpwoodjr/nightbloom) | 生成アンビエント（パッド＋FMチャイム＋Karplus-Strong弦）、音声ファイルなし、放置で葉擦れ音へ | MIT | **参考**。夜の環境音（虫・葉擦れ）を生成で足す際の構成参考 |
| 25 | [cconsta1/christmas-scene](https://github.com/cconsta1/christmas-scene/) | 全プロシージャル浮島ジオラマ約150KB、生成オルゴール子守唄＋風＋リバーブ | MIT | **参考**。「オルゴール＋風」だけの最小構成でもほのぼのになる実例。夜BGMの密度感の物差し |

### 拡張への推奨優先順位（調査結論）

1. **天候・季節**（#10 konbini-town-3d の積雪/濡れ地面、#11 AllWeatherJS の風統一）— 見た目の変化量が最大
2. **住民の生活感**（#20 決定的スケジュール＋#21 欲求1〜2個＋#19 ルール分離）— セーブを膨らませず住民増員可能
3. **環境のご褒美**（#7 作ると生き物が来る誘引テーブル）— 公共事業・庭づくりの動機付け
4. **草の押し分け・池マスク**（#9）— フィールド拡大とセット
5. **地形制作パイプライン**（#12 fieldwork）— フィールド拡大の制作側

---

## 2. BGM差し替え（7種）

### 2-A. 既存BGMの問題（実測）

既存出典は `docs/graphics-research.md` §8 クレジット表のとおり（全てOpenGameArt CC0）。
ffmpeg loudnorm で実測した統合ラウドネス:

| 既存ファイル | 曲 | 長さ | 統合ラウドネス | 問題 |
|---|---|---|---|---|
| bgm_morning.ogg | menumusicloop-tiggo / qubodup | 51.6s | -20.5 LUFS | メニュー用ループで朝の村には硬い |
| bgm_day.ogg | levelmusicloop-tigrun / qubodup | 41.3s | -21.5 LUFS | レベル用で村の昼には推進力が強すぎる |
| bgm_evening.ogg | Peaceful Dwarves Workshop / Bobjt | 59.6s | **-13.9 LUFS** | **突出してうるさい**（他より約7dB大きい）。チップチューン寄りで禍々しさの主因候補 |
| bgm_night.ogg | I Do Know / Memoraphile | 64.0s | -18.4 LUFS | 説明文自体が「nervousness and anticipation→melancholy」で夜のリラックスと真逆 |
| bgm_shop.ogg | Cheesy Loop 1 / Tozan | 49.0s | -27.8 LUFS | 音量は控えめだが室内/博物館用が無い |

結論: 曲の性格（メニュー/レベル/不安系）と音量のばらつき（-13.9〜-27.8 LUFS、約14dB差）が
「禍々しい・うるさい」の正体。新BGMは全て「穏やか系タグの曲」＋「ラウドネス統一＋全体に小さく」で揃えた。

### 2-B. 新BGM候補（配置済み・既存ファイルは上書きしていない）

全て OpenGameArt の **CC0**（各作品ページでライセンス表示を直接確認済み）。
取得後に ffmpeg で加工: ハイパス40Hz＋ローパス9〜12.5kHz（刺さりを削る）＋
loudnorm で統合ラウドネス統一（朝/昼/店 -24、夕/室内/博物館 -25.5、夜 -28 LUFS目標）＋
Ogg Vorbis 64〜80kbps。各1.5MB以下（最大659KB）。

| 用途 | 新ファイル | 曲名 / 作者 | 出典URL | ライセンス | 雰囲気（タグ・説明ベース） | 長さ | サイズ | 実測LUFS | 推奨音量* |
|---|---|---|---|---|---|---|---|---|---|
| 朝 | `assets/audio/bgm2_morning.ogg` | A New Town (RPG Theme) / cynicmusic | https://opengameart.org/content/a-new-town-rpg-theme | CC0 | ハープ、ethereal/uplifting。朝の村の始まり | 62.3s | 472KB | -24.5 | 0.6 |
| 昼 | `assets/audio/bgm2_day.ogg` | Town Theme RPG / cynicmusic | https://opengameart.org/content/town-theme-rpg | CC0 | calm/home/cabin。穏やかな町の昼 | 97.5s | 659KB | -23.8 | 0.6 |
| 夕 | `assets/audio/bgm2_evening.ogg` | JRPG Keys / Joth | https://opengameart.org/content/jrpg-keys | CC0 | slow keys ループ。夕方の鍵盤 | 24.9s | 203KB | -25.7 | 0.6 |
| 夜 | `assets/audio/bgm2_night.ogg` | Calm Ambient 3 (Lifewave 2k) / cynicmusic | https://opengameart.org/content/calm-ambient-3-lifewave-2k | CC0 | Ambient/Relax/calming piano。原曲187sの8〜104sを切り取り前後フェード。最も小さく・高域を9kHzで丸めた | 96.0s | 477KB | **-28.6** | 0.5 |
| 室内 | `assets/audio/bgm2_indoor.ogg` | JRPG2 Piano / Joth | https://opengameart.org/content/jrpg2-piano | CC0 | emotional piano ループ。家の中 | 32.0s | 161KB | -24.8 | 0.55 |
| 店 | `assets/audio/bgm2_shop.ogg` | Market theme 1（town theme 1収録）/ Geomancer | https://opengameart.org/content/town-theme-1 | CC0 | 市場のテーマ。店の軽やかさ | 40.1s | 341KB | -23.9 | 0.55 |
| 博物館 | `assets/audio/bgm2_museum.ogg` | Snowfall (Looped ver.) / Kistol | https://opengameart.org/content/snowfall | CC0 | waltz piano ループ可能版。静かな展示室 | 49.5s | 377KB | -25.3 | 0.55 |

\* 推奨音量は実装側の BGM ゲイン（0〜1）目安。ファイル自体が既に控えめ（-24〜-28.6 LUFS、
既存夕方比で約10〜15dB小さい）なので、ゲイン0.5〜0.6で「小さくほのぼの」になる想定。
環境音・SEより下に置くこと（sakurai原則: 環境音は最下位だが無音にしない、BGMはその少し上）。

代替候補（取得・実測済み、未配置）:
- Calm Piano 1 (Vaporware) / cynicmusic（CC0、164.9s、-18.5 LUFS）夕〜夜の差し替え候補
  https://opengameart.org/content/calm-piano-1-vaporware
- Slow Stride / isaiah658（CC0、131.0s、slow/chill ループ）昼の差し替え候補
  https://opengameart.org/content/slow-stride
- Mirror Lake / Joth（CC0、49.2s、slow jazz寄りだが原音-12.6 LUFSと大きい）博物館候補だが要減衰
  https://opengameart.org/content/mirror-lake
- JRPG Pack 2 Towns / JRPG Pack 4 Calm（SubspaceAudio、CC0、Juhani Junkala作の曲集zip）
  店・室内の追加候補。https://opengameart.org/content/jrpg-pack-2-towns /
  https://opengameart.org/content/jrpg-pack-4-calm

注意（正直な留保）:
- 選曲は作品ページのタグ・説明とラウドネス実測に基づく。**実聴での最終確認は未実施**のため、
  太智くんが実機で聴いて「禍々しい/うるさい」が残る曲があれば代替候補と差し替えること。
- 夜曲は原曲の一部切り取り＋フェードのため、ループ点は既存の2.2秒クロスフェード前提。
  他曲は原曲のループ/終端そのまま（昼97.5s・朝62.3sは長めで反復感は薄い）。
- CC0のため表示義務はないが、本表をクレジットとして残す（既存運用と同じ）。

### 2-C. 検証結果

- ffmpeg / ffprobe 使用可（ffmpeg 9.1）。
- 新7ファイル全て ffprobe で形式確認（Ogg Vorbis、44.1kHz、ステレオ、長さ・サイズ上表のとおり）
  ＋ ffmpeg 全デコード成功（DECODE_OK）。
- ラウドネス再実測: -23.8〜-28.6 LUFS、トゥルーピーク -8.4〜-12.7 dBTP（割れなし）。
- 既存 `bgm_*.ogg` は一切上書き・変更していない。新ファイルは `bgm2_*.ogg` として追加のみ。
- 実装側への申し送り: `js/main.js` のBGMテーブルを bgm2_* へ差し替え、室内/博物館の2枠を追加、
  ゲインは上表の推奨音量、クロスフェード2.2秒維持。公開時は既存方式（base64分割＋SW復元）に
  bgm2_* 7ファイル分（合計約2.7MB）の追加が必要。

---

## 3. 出典まとめ

- リポジトリ: §1 の各URL（2026-12-28にWeb検索で確認。ライセンスは検索結果/README表示ベース、
  「要確認」は流用前に LICENSE ファイルの直接確認が必須）
- BGM: §2-B の OpenGameArt 各作品ページ（ライセンス表示を直接確認、全てCC0）
- 既存BGM出典: `docs/graphics-research.md` §8

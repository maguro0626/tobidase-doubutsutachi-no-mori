# 調査メモ — とびだせ どうぶつたちの森（2026-12-27）

前提: PlayWebとは別の新規プロジェクト。スマホ縦画面・Webゲーム・three.js核・**非商用確定**
（非商用条件のモデル等も完成品に使ってよいが、各ライセンスの表示・条件は守る）。
キャラクター・名前・曲・素材・文章は完全オリジナル。任天堂IPはコピーしない。

## 1. 参照リポジトリ20件の役割分担

結論: **ランタイムの核は three.js のみ**。他は「オフライン制作パイプライン」か「技法の参考」。
ブラウザに全部入れるのは重さ・発熱・当たり判定の面で不利なので入れない。

| # | リポジトリ | 本作での役割 | 判断 | ライセンス |
|---|---|---|---|---|
| 1 | [mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) | Blender素材制作の自動化（住民・家具GLB） | 条件付き採用（制作のみ） | GPL-3.0。Blender内Python任意実行の高権限設計。公式/PyPIのみ・Safe Mode・類似名偽アカウント注意 |
| 2 | [FreeCAD](https://github.com/FreeCAD/FreeCAD) | 寸法正確な家具・建築設計 | 不採用（重厚） | LGPL-2.1 |
| 3 | [OpenSCAD](https://github.com/openscad/openscad) | コード記述CSGで棚・柵・橋を寸法駆動生成する発想 | 参考 | GPL-2.0-or-later |
| 4 | [CadQuery](https://github.com/CadQuery/cadquery) | Pythonで家具バリエーション量産 | 条件付き採用（制作のみ） | Apache-2.0 |
| 5 | [manifold](https://github.com/elalish/manifold) | 堅牢ブーリアン（地形掘削・DIY） | 採用候補（必要時） | Apache-2.0 |
| 6 | [gaussian-splatting](https://github.com/graphdeco-inria/gaussian-splatting) | 写真からの写実シーン再構成 | 不採用（実験のみ） | 研究・評価のみ無料。スマホ性能・判定・昼夜と相性悪い |
| 7 | [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) | 家具・小物の下書きメッシュ生成 | 条件付き採用（制作のみ） | Community License（EU/英/韓適用外・MAU条件）。後継2.1あり |
| 8 | [TRELLIS](https://github.com/microsoft/TRELLIS) | 画像→3D、家具下書き量産の本命 | 採用候補（制作のみ） | MIT（一部別）。リトポ・軽量化必須 |
| 9 | [nerfstudio](https://github.com/nerfstudio-project/nerfstudio) | NeRF/Splat学習 | 不採用 | Apache-2.0 |
| 10 | [TripoSR](https://github.com/VAST-AI-Research/TripoSR) | 単一画像から高速メッシュ化（ラフ） | 採用候補（制作のみ） | MIT |
| 11 | [three.js](https://github.com/mrdoob/three.js) | **描画・シーン・アニメーションの核** | **採用（核）r185自己ホスト** | MIT |
| 12 | [supersplat](https://github.com/playcanvas/supersplat) | Splat編集・閲覧 | 不採用（実験時のみ） | MIT |
| 13 | [model-viewer](https://github.com/google/model-viewer) | GLB単体プレビュー | 不採用（three.js内で完結） | Apache-2.0 |
| 14 | [gsplat](https://github.com/nerfstudio-project/gsplat) | CUDA Splat学習 | 不採用 | Apache-2.0。Webランタイム用ではない |
| 15 | [lygia](https://github.com/patriciogonzalezvivo/lygia) | 水面・空・ノイズ等のシェーダ部品 | 条件付き採用（技法参考・自前実装） | Prosperity（非商用無料）。表示を残し局所化 |
| 16 | [LivePortrait](https://github.com/KlingAIResearch/LivePortrait) | 静止画の顔アニメ | 不採用（表情はモーフ/パーツで自作） | コードMIT・同梱モデル非商用研究のみ |
| 17 | [Open3D](https://github.com/isl-org/Open3D) | 点群・メッシュ後処理 | 条件付き採用（制作のみ） | MIT |
| 18 | [MeshLab](https://github.com/cnr-isti-vclab/meshlab) | メッシュ修復・間引きGUI | 採用（制作ツールのみ） | GPL-3.0（ツール利用可・コード流用不可） |
| 19 | [InstantMesh](https://github.com/TencentARC/InstantMesh) | 画像→メッシュ | 不採用（保守停止） | Apache-2.0・依存重みCC-BY-NC |
| 20 | [trimesh](https://github.com/mikedh/trimesh) | メッシュ検証・変換の自動チェック | 採用（制作パイプライン） | MIT |

第1弾での実際の使い方:
- three.js r185 を自己ホスト（`lib/`、MIT表示同梱）。
- 家具・家・木・キャラは **プロシージャル生成**（OpenSCAD/CadQuery的な「パラメータ→形状」方式を
  three.jsプリミティブ＋粘土風の頂点ゆらぎで実装）。AI生成メッシュは統一感と軽さの問題で第1弾では未使用。
- 水面・空・星空は lygia 的なシェーダ部品の考え方を自前ShaderMaterialで実装（コード流用なし）。
- 静的オブジェクトはマテリアルごとに結合（trimesh/Open3D的な「素材は事前に統合」）して
  ドローコールを 888→416 に削減。
- 地面が奥へ丸く転がる湾曲は頂点シェーダのみ（判定は平面）。

## 2. X / Web 事例（Xは直接開かずWeb検索で収集）

| 事例 | URL | 活かせる点 |
|---|---|---|
| Dearwind（動物配達員コージー、three.js） | https://browsergaming.com/games/dearwind/ | 配達・お使い・貯金して家を買うループ、動物の着せ替え |
| Our Little Universe（three.jsコージー島） | https://github.com/RusherXB/our-little-universe-web | 仮想スティック、画質プリセット＋動的解像度、プロシージャルWebAudio環境音 |
| Glowin/messager（Messengerクローン） | https://github.com/glowin/messager | MeshToonMaterial＋プリミティブだけで作る密度感（技法のみ参考） |
| AlltagJS（プロシージャル家具） | https://github.com/maxliebscher/AlltagJS | 「データ定義→生成」で家具カタログ量産。MIT |
| Splat内を歩くキャラコントローラー | https://threejsamples.com/work/gaussian-splat-character-controller | Splat表示＋不可視メッシュ判定の分離（本編不採用の裏付け） |
| Highland Valley開発記 | https://dev.to/sohrabzia/how-we-improved-our-threejs-game-graphics-one-waterfall-at-a-time-254o | 草のInstancedMeshセル分割、スマホ描画ピクセル予算を先に決める |
| Animal Crossing風カメラ＆チルトシフトGist | https://gist.github.com/FadedWeiss/f8146a081df797dc06809e0e2e7469cd | 地面湾曲カメラの技法参考（断片コードは流用せず自前実装） |
| StudyGotchi世界可視化リサーチ | https://github.com/pjc0210/studygotchi/blob/HEAD/docs/research/game-art/06-world-visualization.md | 浮島ジオラマ型がブラウザで安く可愛いという比較 |

注意: 事例は検索結果ベースで実プレイ・コード監査は未実施。流用時は各ライセンスを個別確認。

## 3. 『とびだせ どうぶつの森』のシステム分解 → 本作への翻案

仕組みだけを抽象化し、固有名詞・キャラ・文章は使わない。

| 仕組み | 本作第1弾 | 第2段階 |
|---|---|---|
| 村長として村づくり（公共事業・条例） | 掲示板（村だより）のみ | 村長・公共事業（橋/街灯/ベンチ設置）・条例（夜型/朝型/お金持ち） |
| 商店街（店の成長・専門店） | うみかぜ商店1店（売買・家具） | 店の拡張、服屋・美容室・カフェ等の専門店 |
| 南の島（ツアー・稼ぎ場） | なし | 船で島へ、ミニゲームツアー、高値の虫・魚 |
| 住民（性格・会話・引っ越し・お願い） | 6人・性格6種・生活リズム・会話・プレゼント・交換依頼・仲良し度 | 引っ越し/新住民、誕生日、手紙、部屋訪問 |
| 博物館（寄贈・展示） | ずかん（魚8・虫6） | 博物館建物に寄贈・展示、化石鑑定 |
| リアルタイム連動（時計・季節・イベント） | 現実時計連動＋時間固定設定、昼夜・夕焼け・星空 | 季節変化、年中行事、天気（雨・雪） |
| 採取（釣り・虫・化石・果物・貝） | 全部実装（時間帯で出現変化） | 素潜り、木の実の種類追加、交配花 |
| 家（ローン・拡張・模様替え） | 模様替え（配置・回転・壁紙） | ローン返済で増築、2階・地下、庭 |
| 経済（売買・価格変動） | 売買・家具購入 | 価格変動商品、預金利子 |

核のループ: 「集める → 売る/登録する → 家具・暮らしに使う → 住民と仲良くなる」を
勝敗なしで回す。ご褒美（取得カード・図鑑登録・仲良し度）は骨組みと同時に用意した（sakurai原則）。

詳細調査で得た設計上の要点（第2段階で取り込む）:
- 村長権限は「家を持つ＋住民支持率100%」で解放される段階制。小さな村貢献の積み重ねが序盤目標になる
- 公共事業は「候補→場所指定→募金箱→住民も少額協力→翌日完成→式典」の流れ。
  単なる購入でなく「みんなで作った」体験と「明日開く理由」を生む。候補は住民の要望で解放
- 条例4種（美化／朝型／夜型／物価高騰）は「プレイヤーの生活リズムにゲームが寄せる」救済装置。
  夜しか遊べないスマホ勢に特に有効
- 店は利用実績で増築し街並みが成長の記録になる。日替わり品揃え＋高額買取品が来店理由
- 南の島は「別ルールの短時間遊び場＋稼ぎ場」。持ち帰り上限で物価崩壊を防ぐのが肝
- 住民は性格が会話・頼みごと・要望を決める分離設計。引っ越しは感情の山場だが
  初期に推しを失うと離脱要因になるため、引き止め可能から始める
- 博物館は「初物は寄贈、余りは金策」の判断と、展示が見える報酬が本体
- 不在ペナルティは弱く（罰より歓迎）、翌日の楽しみを常に1つ用意する

出典（システム調査）:
- https://ja.wikipedia.org/wiki/とびだせ_どうぶつの森
- https://wiki.grovyle.net/butsumori_3ds/index.php?%E5%BD%B9%E5%A0%B4
- https://nookipedia.com/wiki/Mayor
- https://wiki.grovyle.net/butsumori_3ds/index.php?%E5%8D%97%E3%81%AE%E5%B3%B6
- https://nookipedia.com/wiki/Subtype
- https://tobimori3ds.gamerch.com/%E6%9D%91%E3%81%AE%E3%82%A4%E3%83%99%E3%83%B3%E3%83%88

## 4. 参照した制作原則

- sakuraiスキル: ご褒美は真っ先に／光を描く（時間帯で変わる光・空・霧）／
  判定のある物を強調／効果音は重要度でバランス・環境音は最下位だが無音にしない／
  大事なものを大きく（アクションボタン88px）／文字は大きめ。
- playweb-uiスキル: Design Read=「縦画面で片手・のんびり・粘土細工の村」Experience画面。
  タップ対象44px以上（主88px・副52px）、100dvh、safe-area、署名要素は丸い紙カードUIに集約、
  スクショ＋実測で確認。

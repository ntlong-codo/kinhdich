// Panel Ma Trận 384: hiển thị cạnh hào động (Lá N ↔ Lá N') khi người dùng chọn quẻ + hào.

import { loadLines } from './data.js';
import { shortName } from './core.js';
import { esc, nl2br } from './render.js';
import { dm384Edge, dm384Read } from './matrix384.js';

const UI = {
  vi: {
    title: 'Ma Trận 384 · cạnh hào động',
    edge: 'Lá',
    lotNote: 'Số Lá là ô trong Ma Trận 384 (6 ô/quẻ), không phải số quẻ Văn Vương.',
    from: 'quẻ chủ',
    to: 'quẻ biến',
    bit: 'bit',
    before: 'trước',
    after: 'sau',
    position: 'Vị trí',
    lower: 'Nội quái (hào 1–3)',
    upper: 'Ngoại quái (hào 4–6)',
    cell: 'Ô chủ',
    cellTarget: 'Ô biến',
    row: 'Hàng',
    col: 'Cột',
    block: 'Khối',
    tableHead: ['Hào', 'Bit chủ', 'Bit biến', 'Lá chủ', 'Lá biến', 'Loại'],
    kindEdge: 'Cạnh động',
    kindContext: 'Dịch ngữ cảnh',
    kept: 'giữ bit',
    flipped: 'lật bit',
    digits: 'Chữ số Lá',
    odd: 'lẻ (dương)',
    even: 'chẵn (âm)',
    zero: 'số 0 (đức tin ẩn)',
    axes: 'Trục Lạc Thư nêu trong ô',
    axesShared: 'Trục chung chủ ↔ biến',
    axesNone: 'Ô không nêu trục nào.',
    canonical: 'chuẩn',
    anomaly: 'ngoại lệ',
    digitDiff: 'Chênh chữ số Lá',
    added: 'thêm',
    removed: 'mất',
    reciprocalYes: 'hai chiều xác nhận',
    reciprocalNo: 'một chiều',
    matrixText: 'Nguyên văn lời bình Ma Trận của ô',
    note: 'Ba lớp đọc tách biệt: (1) nhị phân — chỉ hào đang chọn lật bit; (2) Ma Trận 384 — cả khối 6 ô dời sang vị trí quẻ mới nên 5 hào còn vẫn đổi số Lá dù giữ bit; (3) Lạc Thư — đọc chữ số/trục của ô. Nhiều hào động không phải một cạnh mà là chuỗi cạnh.',
    unavailable: 'Chưa tính được Ma Trận 384 cho lựa chọn này.',
    quickPick: 'Thử từng hào',
    multiNote: (k) => `${k} hào động — Ma Trận 384 không có một cạnh duy nhất; đây là ${k} cạnh đọc theo chuỗi.`,
    // --- bố cục đọc hào động ---
    focusKicker: 'Hào động',
    hammingLabel: 'Cách nhau',
    linhSoLabel: 'Thơ linh số',
    readingTitle: 'Nội dung hào động',
    srcDoc: 'Hào động ở quẻ chủ',
    tgtDoc: 'Hào động ở quẻ biến',
    epigraph: 'Lời xưa',
    translation: 'Bản dịch',
    stateLabel: 'Trạng thái ô',
    analysisTitle: 'Luận giải Ma Trận 384',
    verdictLabel: 'Đoán',
    extrasLabel: 'Phụ chú',
    creditLabel: 'Nguồn',
    briefLine: 'Đại ý hào',
    hanVietLabel: 'Hán-Việt · Dịch · Giảng',
    forecastLabel: 'Dự báo · Lời khuyên',
    originalLabel: 'Nguyên văn · Tượng viết',
    kmLabel: 'Thơ Khổng Minh & giải',
    synthesisLabel: 'Tổng luận hào',
    commentLabel: 'Bàn thêm',
    lotRefsLabel: 'Lá khác được ô nêu tên',
    lotSelfYes: 'Ô tự nêu đúng số Lá của mình',
    lotSelfNo: 'Ô không nêu số Lá',
    compareTitle: 'So hai ô Ma Trận',
    structTitle: 'Cấu trúc đồ thị — ba lớp mới đo',
    palaceTitle: '京房 Bát cung và số Thế',
    palaceNote: 'Đo cả 8 cung: 6/7 bước liền kề là cạnh 384 thật, mỗi bước lật đúng hào mang số Thế của bậc đích; riêng bước Du hồn → Quy hồn lật cả ba hào nội nên cách nhau 3 bit.',
    palaceTableHead: ['Bậc', 'Quẻ', 'Bước', 'Cách quẻ gốc', 'Thế', 'Cạnh 384'],
    realEdge: 'có',
    fakeEdge: '3 bit',
    youAreHere: 'đang xem',
    autoTitle: '错 là tự đẳng cấu duy nhất',
    autoNote: 'Lật cả 6 hào (错) là phép biến duy nhất của đồ thị hào động giữ nguyên vị trí hào: với mọi cạnh, cặp 错 của nó vẫn là cạnh cùng hào. Kiểm 384/384; các phép 综/互/反 đều không bảo toàn.',
    autoTableHead: ['Phép biến', 'Cạnh giữ nguyên', 'Kết luận'],
    autoYes: 'tự đẳng cấu',
    autoNo: 'không bảo toàn',
    parallelTitle: 'Cạnh song song qua 错',
    gridTitle: 'Lưới 8×8 khối là nhóm chu trình Z8',
    gridNote: 'Trong 64 khối, nội quái = ngoại quái ⊙ cột theo phép cộng mod 8 của Z8 — khớp 64/64, nên thứ tự Ma Trận 384 suy ra bằng công thức chứ không phải bảng ghi nhớ. Nhưng lật hào thì không phải tịnh tiến Z8: mỗi hào cho nhiều giá trị dịch khác nhau.',
    shiftHead: ['Hào', 'Cung đổi', 'Dịch exp trong Z8', 'Tịnh tiến?'],
    shiftNo: 'không',
    parityTitle: 'Phân đôi chẵn–lẻ',
    moreTitle: 'Những phần khác (đã ẩn)',
    expandAll: 'Mở tất cả',
    collapseAll: 'Đóng tất cả',
    overviewSrc: 'Đại ý quẻ chủ',
    overviewTgt: 'Đại ý quẻ biến',
    sixLinesSrc: 'Sáu hào quẻ chủ',
    sixLinesTgt: 'Sáu hào quẻ biến',
    artTitle: 'Hình quẻ & tượng từ xưa',
    artFileLabel: 'Mở ảnh SVG',
    artNote: 'ảnh tự vẽ theo sáu hào, không dùng tranh của người khác',
    markNote: '○ = hào dương động · ✕ = hào âm động · hào động tô đỏ',
    shiftCol: 'độ dịch',
    relatedTitle: 'Quẻ liên quan',
    edgeTitle: 'Sơ đồ cạnh 384 chi tiết',
  },
  en: {
    title: 'Matrix 384 · moving-line edge',
    edge: 'Lot',
    lotNote: 'Lot numbers index the 384 matrix cells (6 per hexagram), not King Wen ids.',
    from: 'host hexagram',
    to: 'changed hexagram',
    bit: 'bit',
    before: 'before',
    after: 'after',
    position: 'Position',
    lower: 'Inner trigram (lines 1–3)',
    upper: 'Outer trigram (lines 4–6)',
    cell: 'Source cell',
    cellTarget: 'Target cell',
    row: 'Row',
    col: 'Col',
    block: 'Block',
    tableHead: ['Line', 'Src bit', 'Tgt bit', 'Src lot', 'Tgt lot', 'Kind'],
    kindEdge: 'Moving edge',
    kindContext: 'Context shift',
    kept: 'bit kept',
    flipped: 'bit flipped',
    digits: 'Lot digits',
    odd: 'odd (yang)',
    even: 'even (yin)',
    zero: 'digit 0 (hidden faith)',
    axes: 'Lo Shu axes stated in the cell',
    axesShared: 'Axes shared by both cells',
    axesNone: 'No axis stated in this cell.',
    canonical: 'canonical',
    anomaly: 'variant',
    digitDiff: 'Lot digit difference',
    added: 'added',
    removed: 'removed',
    reciprocalYes: 'two-way confirmed',
    reciprocalNo: 'one-way',
    matrixText: 'Original matrix commentary of the cell',
    note: 'Three separate reading layers: (1) binary — only the chosen line flips a bit; (2) Matrix 384 — the whole 6-cell block moves to the new hexagram, so the other five lines keep their bit but change lot number; (3) Lo Shu — reading the cell digits and axes. Several moving lines form a path of edges, not one edge.',
    unavailable: 'Matrix 384 is unavailable for this selection.',
    quickPick: 'Try each line',
    multiNote: (k) => `${k} moving lines — Matrix 384 has no single edge here; these are ${k} edges read as a chain.`,
    focusKicker: 'Moving line',
    hammingLabel: 'Distance',
    linhSoLabel: 'Spirit-number verse',
    readingTitle: 'Moving-line text',
    srcDoc: 'Moving line in the host hexagram',
    tgtDoc: 'Moving line in the changed hexagram',
    epigraph: 'Ancient verse',
    translation: 'Vernacular rendering',
    stateLabel: 'Cell state',
    analysisTitle: 'Matrix 384 commentary',
    verdictLabel: 'Verdict',
    extrasLabel: 'Marginal notes',
    creditLabel: 'Source',
    briefLine: 'Line gist',
    hanVietLabel: 'Classical · translation · commentary',
    forecastLabel: 'Forecast · advice',
    originalLabel: 'Original text · Image commentary',
    kmLabel: 'Khổng Minh verse & reading',
    synthesisLabel: 'Line synthesis',
    commentLabel: 'Further comment',
    lotRefsLabel: 'Other lots named in this cell',
    lotSelfYes: 'Cell names its own lot correctly',
    lotSelfNo: 'Cell states no lot number',
    compareTitle: 'Comparing the two cells',
    structTitle: 'Graph structure — three measured layers',
    palaceTitle: '京房 eight palaces and the 世 number',
    palaceNote: 'Measured across all 8 palaces: 6 of 7 consecutive steps are real Matrix 384 edges, and each step flips exactly the line carrying the target stage 世 number; only 遊魂 → 歸魂 flips all three inner lines, hence a 3-bit gap.',
    palaceTableHead: ['Stage', 'Hexagram', 'Step', 'Distance to root', '世', '384 edge'],
    realEdge: 'yes',
    fakeEdge: '3 bit',
    youAreHere: 'viewing',
    autoTitle: '錯 is the only automorphism',
    autoNote: 'Flipping all six lines (錯) is the sole transform of the moving-line graph that preserves line positions: for every edge its 錯 pair is still an edge on the same line. Verified 384/384; 綜, 互 and 反 do not hold.',
    autoTableHead: ['Transform', 'Edges preserved', 'Result'],
    autoYes: 'automorphism',
    autoNo: 'not preserved',
    parallelTitle: 'Parallel edge through 錯',
    gridTitle: 'The 8×8 block grid is a cyclic group Z8',
    gridNote: 'Across the 64 blocks, inner trigram = outer trigram ⊙ column under Z8 addition mod 8 — 64/64, so the Matrix 384 order follows a formula rather than a memorised table. Line flips are not Z8 translations though: each line yields several shifts.',
    shiftHead: ['Line', 'Trigram changed', 'exp shift in Z8', 'Translation?'],
    shiftNo: 'no',
    parityTitle: 'Even–odd bipartition',
    moreTitle: 'Everything else (collapsed)',
    expandAll: 'Expand all',
    collapseAll: 'Collapse all',
    overviewSrc: 'Host hexagram gist',
    overviewTgt: 'Changed hexagram gist',
    sixLinesSrc: 'Six lines of host',
    sixLinesTgt: 'Six lines of changed',
    artTitle: 'Hexagram image & classical symbols',
    artFileLabel: 'Open SVG image',
    artNote: 'self-drawn from the six lines — no third-party artwork',
    markNote: '○ = moving yang line · ✕ = moving yin line · moving line in red',
    shiftCol: 'shift',
    relatedTitle: 'Related hexagrams',
    edgeTitle: 'Detailed 384 edge map',
  },
  zh: {
    title: '384 矩阵 · 动爻之边',
    edge: '第',
    lotNote: '序号指 384 格（每卦 6 格），不是文王卦号。',
    from: '主卦',
    to: '变卦',
    bit: '爻象',
    before: '变前',
    after: '变后',
    position: '位置',
    lower: '内卦（初–三爻）',
    upper: '外卦（四–上爻）',
    cell: '主格',
    cellTarget: '变格',
    row: '行',
    col: '列',
    block: '块',
    tableHead: ['爻', '主象', '变象', '主序号', '变序号', '类型'],
    kindEdge: '动爻边',
    kindContext: '语境转移',
    kept: '爻象未变',
    flipped: '爻象已变',
    digits: '序号数字',
    odd: '奇（阳）',
    even: '偶（阴）',
    zero: '数字 0（阴信）',
    axes: '格文所述洛书轴',
    axesShared: '两格共通轴',
    axesNone: '此格未述轴。',
    canonical: '标准',
    anomaly: '异文',
    digitDiff: '序号数字差异',
    added: '增',
    removed: '减',
    reciprocalYes: '双向确认',
    reciprocalNo: '单向',
    matrixText: '此格矩阵原文',
    note: '三层分开读：一、二进制只有所选爻变；二、384 矩阵整块六格随新卦位移，故其余五爻虽不变象仍换序号；三、洛书读序号数字与轴。多爻动是边的路径，不是单边。',
    unavailable: '此选择无法计算 384 矩阵。',
    quickPick: '逐爻试看',
    multiNote: (k) => `${k} 爻动：384 矩阵此处没有单一边，而是 ${k} 条边依序成链。`,
    focusKicker: '动爻',
    hammingLabel: '相距',
    linhSoLabel: '灵数之诗',
    readingTitle: '动爻之文',
    srcDoc: '主卦之动爻',
    tgtDoc: '变卦之动爻',
    epigraph: '古人云',
    translation: '译文',
    stateLabel: '格之状态',
    analysisTitle: '384 矩阵论解',
    verdictLabel: '断',
    extrasLabel: '附注',
    creditLabel: '出处',
    briefLine: '爻意',
    hanVietLabel: '原文 · 译 · 解',
    forecastLabel: '占验 · 建议',
    originalLabel: '经文 · 象曰',
    kmLabel: '孔明签诗及解',
    synthesisLabel: '爻之总论',
    commentLabel: '再论',
    lotRefsLabel: '此格另举之序号',
    lotSelfYes: '此格自举序号相符',
    lotSelfNo: '此格未举序号',
    compareTitle: '两格相较',
    structTitle: '图之结构 — 新测三层',
    palaceTitle: '京房八宫与世数',
    palaceNote: '实测八卦宫：相邻七步中六步皆 384 之边，且每步所动即目标世位之爻；惟游魂之归魂全动内卦三爻，故相差三位。',
    palaceTableHead: ['世阶', '卦', '步', '距本宫', '世', '384 边'],
    realEdge: '有',
    fakeEdge: '三位',
    youAreHere: '当前',
    autoTitle: '错卦为唯一自同构',
    autoNote: '六爻全变（错）是唯一保持爻位的动爻图变换：任一边之错卦仍为同爻之边。验证 384/384；综、互、反皆不保持。',
    autoTableHead: ['变换', '边保持', '结论'],
    autoYes: '自同构',
    autoNo: '不保持',
    parallelTitle: '错卦之平行边',
    gridTitle: '八八块图为循环群 Z8',
    gridNote: '六十四块中，内卦 = 外卦 ⊙ 列（Z8 模 8 相加），六十四格全合，故 384 次序可由公式推出，非强记之表。然动爻非 Z8 平移：每爻之移位不一。',
    shiftHead: ['爻', '所变之卦', 'Z8 位移', '平移？'],
    shiftNo: '否',
    parityTitle: '奇偶二分',
    moreTitle: '其余（已收）',
    expandAll: '全部展开',
    collapseAll: '全部收起',
    overviewSrc: '主卦大意',
    overviewTgt: '变卦大意',
    sixLinesSrc: '主卦六爻',
    sixLinesTgt: '变卦六爻',
    artTitle: '卦象图与古符号',
    artFileLabel: '打开 SVG 图',
    artNote: '图依六爻自绘，未使用他人作品',
    markNote: '○ = 阳爻动 · ✕ = 阴爻动 · 动爻标红',
    shiftCol: '位移',
    relatedTitle: '相关之卦',
    edgeTitle: '384 边图详',
  },
  ja: {
    title: '384マトリクス · 動爻の辺',
    edge: '番',
    lotNote: '番号は384マス（1卦6マス）の位置で、文王の卦番号ではありません。',
    from: '主卦',
    to: '変卦',
    bit: '爻',
    before: '前',
    after: '後',
    position: '位置',
    lower: '内卦（初〜三爻）',
    upper: '外卦（四〜上爻）',
    cell: '主マス',
    cellTarget: '変マス',
    row: '行',
    col: '列',
    block: 'ブロック',
    tableHead: ['爻', '主', '変', '主番号', '変番号', '種別'],
    kindEdge: '動爻の辺',
    kindContext: '文脈の移動',
    kept: '爻は不変',
    flipped: '爻が反転',
    digits: '番号の数字',
    odd: '奇（陽）',
    even: '偶（陰）',
    zero: '数字0（陰信）',
    axes: 'マス文中の洛書の軸',
    axesShared: '両マス共通の軸',
    axesNone: 'このマスに軸の記載なし。',
    canonical: '標準',
    anomaly: '変体',
    digitDiff: '番号の数字の差',
    added: '加',
    removed: '減',
    reciprocalYes: '双方向確認',
    reciprocalNo: '単方向',
    matrixText: 'このマスのマトリクス原文',
    note: '三層を分けて読む：①二進では選んだ爻だけ反転、②384マトリクスでは6マス/blockが新卦へ移るので他5爻は爻を保っても番号が変わる、③洛書は番号の数字と軸。多爻動は辺の経路であり単一の辺ではない。',
    unavailable: 'この選択では384マトリクスを計算できません。',
    quickPick: '各爻で試す',
    multiNote: (k) => `${k}爻が動くため、384マトリクスに単一の辺は存在せず、${k}本の辺を順に読む。`,
    focusKicker: '動爻',
    hammingLabel: '距離',
    linhSoLabel: '霊数の詩',
    readingTitle: '動爻の本文',
    srcDoc: '主卦の動爻',
    tgtDoc: '変卦の動爻',
    epigraph: '古語',
    translation: '訳文',
    stateLabel: 'マスの状態',
    analysisTitle: '384マトリクスの論解',
    verdictLabel: '断',
    extrasLabel: '付記',
    creditLabel: '出典',
    briefLine: '爻の大意',
    hanVietLabel: '原文 · 訳 · 講',
    forecastLabel: '予報 · 助言',
    originalLabel: '経文 · 象曰',
    kmLabel: '孔明の簽詩と解',
    synthesisLabel: '爻の総論',
    commentLabel: '補論',
    lotRefsLabel: 'このマスが挙げる他の番号',
    lotSelfYes: 'このマスは自分の番号を正しく記す',
    lotSelfNo: 'このマスは番号を記さない',
    compareTitle: '二つのマスの比較',
    structTitle: 'グラフ構造 — 測定した三層',
    palaceTitle: '京房八宮と世数',
    palaceNote: '八宮全ての実測：連続七歩のうち六歩は384の実辺であり、各歩は目標世位の爻のみを反転する。遊魂→帰魂のみ内卦三爻を反転するため距離は3。',
    palaceTableHead: ['世階', '卦', '歩', '本宮からの距離', '世', '384辺'],
    realEdge: 'あり',
    fakeEdge: '3ビット',
    youAreHere: '閲覧中',
    autoTitle: '錯卦だけが自己同型',
    autoNote: '六爻すべて反転する錯卦は、動爻グラフで爻位置を保つ唯一の変換。あらゆる辺の錯も同じ爻の辺である。384/384で確認、綜・互・反は保たない。',
    autoTableHead: ['変換', '保たれた辺', '結論'],
    autoYes: '自己同型',
    autoNo: '非保存',
    parallelTitle: '錯による平行辺',
    gridTitle: '8×8ブロック表は巡回群 Z8',
    gridNote: '六十四ブロックでは内卦＝外卦⊙列（Z8の法8加算）が64/64成立し、384の配列は表暗記でなく公式から導かれる。ただし爻の反転はZ8の平行移動ではない。',
    shiftHead: ['爻', '変わる卦', 'Z8の移動量', '平行移動？'],
    shiftNo: 'いいえ',
    parityTitle: '奇偶の二分',
    moreTitle: 'その他の部分（畳み込み）',
    expandAll: 'すべて開く',
    collapseAll: 'すべて閉じる',
    overviewSrc: '主卦の大意',
    overviewTgt: '変卦の大意',
    sixLinesSrc: '主卦の六爻',
    sixLinesTgt: '変卦の六爻',
    artTitle: '卦象図と古典のイメージ',
    artFileLabel: 'SVG 図を開く',
    artNote: '六爻から自作した図で、第三者の画像は使っていません',
    markNote: '○ = 陽爻が動く · ✕ = 陰爻が動く · 動爻は赤字',
    shiftCol: '移動量',
    relatedTitle: '関係する卦',
    edgeTitle: '384辺図の詳細',
  },
  ko: {
    title: '384 매트릭스 · 동작 변효',
    edge: '번',
    lotNote: '번호는 384칸(괘당 6칸) 위치이며 문왕 괘번이 아닙니다.',
    from: '주괘',
    to: '변괘',
    bit: '효',
    before: '전',
    after: '후',
    position: '위치',
    lower: '내괘(초~삼효)',
    upper: '외괘(사~상효)',
    cell: '주 칸',
    cellTarget: '변 칸',
    row: '행',
    col: '열',
    block: '블록',
    tableHead: ['효', '주', '변', '주 번호', '변 번호', '종류'],
    kindEdge: '동작 변',
    kindContext: '문맥 이동',
    kept: '효 유지',
    flipped: '효 반전',
    digits: '번호 숫자',
    odd: '홀(陽)',
    even: '짝(陰)',
    zero: '숫자 0(음신)',
    axes: '칸 본문에 명시된 낙서 축',
    axesShared: '두 칸 공통 축',
    axesNone: '이 칸에는 축이 없음.',
    canonical: '표준',
    anomaly: '이형',
    digitDiff: '번호 숫자 차이',
    added: '추가',
    removed: '제거',
    reciprocalYes: '양방향 확인',
    reciprocalNo: '단방향',
    matrixText: '이 칸의 매트릭스 원문',
    note: '세 층을 나누어 읽는다: ① 이진에서는 선택한 효만 반전한다. ② 384 매트릭스는 블록의 6칸이 새 괘로 옮겨 가므로 나머지 5효도 효는 그대로라도 번호가 바뀐다. ③ 낙서는 칸의 숫자와 축으로 읽는다. 다동효는 하나의 변이 아니라 여러 변의 경로이다.',
    unavailable: '이 선택에 대해 384 매트릭스를 계산할 수 없음.',
    quickPick: '각 효로 보기',
    multiNote: (k) => `${k}개 효가 움직이면 384 매트릭스에 하나의 변은 없으며, ${k}개의 변을 순서대로 읽는다.`,
    focusKicker: '동효',
    hammingLabel: '거리',
    linhSoLabel: '영수시',
    readingTitle: '동효 본문',
    srcDoc: '주괘의 동효',
    tgtDoc: '변괘의 동효',
    epigraph: '옛 글',
    translation: '풀이',
    stateLabel: '칸의 상태',
    analysisTitle: '384 매트릭스 논해',
    verdictLabel: '断',
    extrasLabel: '부기',
    creditLabel: '출전',
    briefLine: '효의 대의',
    hanVietLabel: '원문 · 번역 · 강해',
    forecastLabel: '예단 · 조언',
    originalLabel: '경문 · 象曰',
    kmLabel: '공명 괘시와 풀이',
    synthesisLabel: '효 총론',
    commentLabel: '보론',
    lotRefsLabel: '이 칸이 적은 다른 번호',
    lotSelfYes: '자신 번호를 바르게 적음',
    lotSelfNo: '번호를 적지 않음',
    compareTitle: '두 칸 비교',
    structTitle: '그래프 구조 — 측정한 세 층',
    palaceTitle: '京房 八宮과 世 수',
    palaceNote: '여덟 궁 실측: 일곱 연속 단계 중 여섯이 384의 실제 변이며, 각 단계는 목표 世 자리 효만 뒤집는다. 遊魂→歸魂만 내괘 세 효를 뒤집어 거리가 3이다.',
    palaceTableHead: ['世 단계', '괘', '단계', '본궁 거리', '世', '384 변'],
    realEdge: '있음',
    fakeEdge: '3비트',
    youAreHere: '보는 중',
    autoTitle: '錯만 유일한 자기동형',
    autoNote: '여섯 효를 모두 뒤집는 錯은 동효 그래프에서 효 자리를 보존하는 유일한 변환이다. 모든 변의 錯 쌍은 같은 효의 변이다. 384/384 확인; 綜·互·反은 보존하지 않는다.',
    autoTableHead: ['변환', '보존된 변', '결론'],
    autoYes: '자기동형',
    autoNo: '비보존',
    parallelTitle: '錯에 의한 평행 변',
    gridTitle: '8×8 블록 표는 순환군 Z8',
    gridNote: '64블록에서 내괘 = 외괘 ⊙ 열 (Z8 법 8 덧셈)이 64/64 성립하므로 384 순서는 표 암기가 아니라 공식으로 유도된다. 단 효 반전은 Z8 평행이동이 아니다.',
    shiftHead: ['효', ' 바뀌는 괘', 'Z8 이동량', '평행이동?'],
    shiftNo: '아니오',
    parityTitle: '홀짝 이분',
    moreTitle: '나머지 항목 (접힘)',
    expandAll: '모두 열기',
    collapseAll: '모두 닫기',
    overviewSrc: '주괘 대의',
    overviewTgt: '변괘 대의',
    sixLinesSrc: '주괘 여섯 효',
    sixLinesTgt: '변괘 여섯 효',
    artTitle: '괘상도와 고대 형상',
    artFileLabel: 'SVG 그림 열기',
    artNote: '육효 기준으로 직접 그린 그림이며 제3자의 이미지를 쓰지 않았습니다',
    markNote: '○ = 陽爻 動 · ✕ = 陰爻 動 · 動爻는 붉은색',
    shiftCol: '이동량',
    relatedTitle: '관련 괘',
    edgeTitle: '384 변도 상세',
  },
};

export function dm384Lang() {
  return pickLang();
}

export function dm384Labels(lang = pickLang()) {
  return UI[lang] || UI.vi;
}

export function pickLang() {
  try {
    const saved = String(localStorage.getItem('kd-lang') || '').toLowerCase();
    for (const key of ['vi', 'en', 'zh', 'ja', 'ko']) if (saved.startsWith(key)) return key;
  } catch { /* localStorage bị chặn */ }
  const nav = typeof navigator !== 'undefined' ? String(navigator.language || '').toLowerCase() : 'vi';
  for (const key of ['zh', 'ja', 'ko']) if (nav.startsWith(key)) return key;
  return 'vi';
}

function bitGlyph(bit) {
  return bit ? '━━━' : '━━ ━━';
}

function axesList(axes, L) {
  if (!axes.length) return `<p class="muted small">${esc(L.axesNone)}</p>`;
  return `<div class="m384-axes">${axes.map((a) => `<span class="pill ${a.canonical ? 'blue' : 'red'}" title="×${a.count}">${esc(a.key)} · ${esc(a.canonical ? L.canonical : L.anomaly)} ×${a.count}</span>`).join('')}</div>`;
}

function lotBlock(label, info, L) {
  const parity = `${info.oddCount} ${esc(L.odd)} · ${info.evenCount} ${esc(L.even)}${info.zeroCount ? ` · ${info.zeroCount} ${esc(L.zero)}` : ''}`;
  return `<div class="m384-lot">
    <div class="m384-lot-head"><span class="pill gold">${esc(label)}</span><strong>${L.edge} ${info.lot}</strong></div>
    <div class="small muted">${esc(L.digits)}: <b>${info.digits.join(' · ')}</b> — ${parity}</div>
    <div class="small">${esc(L.axes)}:</div>
    ${axesList(info.explicitAxes, L)}
    ${info.matrixText ? `<details><summary>${esc(L.matrixText)}</summary><div class="body">${nl2br(info.matrixText)}</div></details>` : ''}
  </div>`;
}

export async function matrix384PanelHTML(hexId, line, opts = {}) {
  const L = UI[pickLang()];
  const id = Number(hexId);
  const n = Number(line);
  if (!id || n < 1 || n > 6) return '';
  let edge;
  try {
    edge = dm384Edge(id, n);
  } catch {
    return `<div class="card m384-panel"><p class="muted small">${esc(L.unavailable)}</p></div>`;
  }
  const [srcLines, tgtLines] = await Promise.all([
    loadLines(edge.sourceHexId).catch(() => null),
    loadLines(edge.targetHexId).catch(() => null),
  ]);
  const read = dm384Read(edge.sourceHexId, n, {
    sourceMatrix: srcLines?.[String(n)]?.matrix || '',
    targetMatrix: tgtLines?.[String(n)]?.matrix || '',
  });
  const e = read.edge;
  const src = e.sourceHex;
  const tgt = e.targetHex;
  const rows = e.lineCompare.map((r) => `<tr class="${r.bitChanged ? 'm384-changed' : ''}">
      <td>${r.line}</td>
      <td>${bitGlyph(r.sourceBit)} ${r.sourceBit}</td>
      <td>${bitGlyph(r.targetBit)} ${r.targetBit}</td>
      <td>${r.sourceLot}</td>
      <td>${r.targetLot}</td>
      <td><span class="pill ${r.kind === 'edge' ? 'red' : 'cyan'}">${esc(r.kind === 'edge' ? L.kindEdge : L.kindContext)}</span>${r.lotChanged && !r.bitChanged ? ` <span class="muted small">(${esc(L.kept)})</span>` : ''}</td>
    </tr>`).join('');
  const diff = read.digitCompare;
  const diffText = [...diff.added.map((d) => `${L.added} ${d.digit}${d.count > 1 ? `×${d.count}` : ''}`),
    ...diff.removed.map((d) => `${L.removed} ${d.digit}${d.count > 1 ? `×${d.count}` : ''}`)].join(' · ') || '—';
  const picker = opts.hrefs ? `<div class="chips m384-picker"><span class="muted small">${esc(L.quickPick)}:</span>${[1, 2, 3, 4, 5, 6].map((k) => `<a class="chip${k === n ? ' active' : ''}" href="#/que/${id}?line=${k}">${k}</a>`).join('')}</div>` : '';
  const multi = Array.isArray(opts.movingLines) && opts.movingLines.length > 1
    ? `<div class="method-note">${esc(L.multiNote(opts.movingLines.length))}</div>` : '';

  return `<div class="card m384-panel">
    ${multi}
    <div class="card-title">
      <h3>${esc(L.title)} · ${esc(L.tableHead[0])} ${n}</h3>
      <span class="pill gold">${L.edge} ${e.sourceLot} ↔ ${L.edge} ${e.targetLot}</span>
      <span class="pill ${e.reciprocal ? 'green' : 'red'}">${esc(e.reciprocal ? L.reciprocalYes : L.reciprocalNo)}</span>
    </div>
    <div class="m384-head">
      <span class="pill">${esc(shortName(src))} ${L.from}</span>
      <span class="muted">→</span>
      <span class="pill">${esc(shortName(tgt))} ${L.to}</span>
      <span class="muted small">${L.bit} ${L.before} ${e.source.bits.join('')} → ${L.after} ${e.target.bits.join('')}</span>
    </div>
    <p class="muted small">${esc(L.lotNote)} ${esc(L.position)}: ${esc(e.line <= 3 ? L.lower : L.upper)} · ${L.row} ${e.source.row + 1}→${e.target.row + 1}, ${L.col} ${e.source.col + 1}→${e.target.col + 1}, ${L.block} ${e.source.blockIndex}→${e.target.blockIndex}.</p>
    <div class="board-wrap"><table class="board m384-table" style="min-width:420px">
      <thead><tr>${L.tableHead.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="grid two m384-lots">
      ${lotBlock(L.cell, read.sourceLotInfo, L)}
      ${lotBlock(L.cellTarget, read.targetLotInfo, L)}
    </div>
    <div class="small">${esc(L.digitDiff)}: <b>${esc(diffText)}</b></div>
    <div class="small">${esc(L.axesShared)}:</div>
    ${axesList(read.sharedExplicitAxes, L)}
    ${picker}
    <div class="method-note">${esc(L.note)}</div>
  </div>`;
}

export async function matrix384PanelsHTML(hexId, lines = [], opts = {}) {
  const uniq = [...new Set(lines.map(Number).filter((n) => n >= 1 && n <= 6))];
  const parts = [];
  for (const [i, n] of uniq.entries()) parts.push(await matrix384PanelHTML(hexId, n, { ...opts, movingLines: i === 0 ? uniq : null }));
  return parts.filter(Boolean).join('');
}

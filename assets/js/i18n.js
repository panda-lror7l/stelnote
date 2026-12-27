/* =========================================================
   STELNOTE (스텔 노트) — i18n.js
   한국어 / English / 日本語 문구 전환
   화면에 이미 있는 한국어 문구를 사전에서 찾아 바꾼다.
   사전에 없는 문구(사용자가 바꾼 메뉴 이름, 공지, 멤버 소개, 방송 제목)는 그대로 둔다.
   ========================================================= */
(function () {
  "use strict";

  const KEY = "stellive-portal-lang";
  const LANGS = ["ko", "en", "ja"];

  // "한국어": [English, 日本語]
  const DICT = {
    /* 상단 메뉴 · 헤더 */
    "링크": ["Links", "リンク"],
    "멤버": ["Members", "メンバー"],
    "연혁": ["History", "沿革"],
    "라이브": ["Live", "ライブ"],
    "내 스텔라이브 기록": ["My StelLive record", "マイSTELLIVE記録"],
    "추천곡": ["Today's track", "おすすめ曲"],
    "업데이트": ["Updates", "更新"],
    "업데이트 기록": ["Changelog", "更新履歴"],
    "치지직 로그인": ["Sign in with CHZZK", "CHZZKでログイン"],
    "로그아웃": ["Sign out", "ログアウト"],
    "계정 메뉴": ["Account menu", "アカウントメニュー"],
    "꾸미기": ["Decorate", "きせかえ"],
    "꾸미기 — 배경 효과 · 최애 상징색": ["Decorate — background & favorite color", "きせかえ — 背景・推しカラー"],
    "배경 효과": ["Background effect", "背景エフェクト"],
    "배경 효과와 최애 상징색을 여기서 바꿔요. 고른 값은 이 브라우저에 남아요.": [
      "Change the background effect and your favorite member's color here. Choices stay in this browser.",
      "背景エフェクトと推しカラーはここで変更。選んだ設定はこのブラウザに保存されます。"
    ],
    "최애 상징색 테마": ["Favorite color theme", "推しカラーテーマ"],
    "기본 테마로 되돌리기": ["Back to the default theme", "デフォルトに戻す"],
    "화면 테마": ["Theme", "画面テーマ"],
    "시스템 (자동)": ["System (auto)", "システム（自動）"],
    "라이트": ["Light", "ライト"],
    "다크": ["Dark", "ダーク"],
    "테마: 시스템 (자동)": ["Theme: System (auto)", "テーマ：システム（自動）"],
    "테마: 라이트": ["Theme: Light", "テーマ：ライト"],
    "테마: 다크": ["Theme: Dark", "テーマ：ダーク"],
    "끄기": ["Off", "オフ"],
    "눈": ["Snow", "雪"],
    "별빛": ["Starlight", "星あかり"],
    "최애 컬러": ["Favorite color", "推しカラー"],
    "겨울 테마": ["Winter theme", "冬テーマ"],
    "겨울 테마 켜기": ["Turn on the winter theme", "冬テーマをオン"],
    "겨울 테마 끄기": ["Turn off the winter theme", "冬テーマをオフ"],
    "눈 내리는 겨울 밤으로 바꿔요. 끄면 원래 밤하늘로 돌아가요.": [
      "Switches to a snowing winter night. Turn it off to get the usual night sky back.",
      "雪の降る冬の夜に切り替えます。オフにすると元の夜空に戻ります。"
    ],
    "언어": ["Language", "言語"],
    "홈": ["Home", "ホーム"],
    "기록": ["Record", "記録"],

    /* 히어로 */
    "비공식 팬 제작 노트 · UNOFFICIAL FAN PROJECT": [
      "Unofficial fan-made note · UNOFFICIAL FAN PROJECT",
      "非公式ファンメイドノート · UNOFFICIAL FAN PROJECT"
    ],
    "스텔라이브 14명의 생일과 기념일을": [
      "Every birthday and anniversary of STELLIVE's 14 members,",
      "STELLIVE 14人の誕生日と記念日を"
    ],
    "1초 단위": ["to the second", "1秒単位"],
    "로 세고, 2022년부터의 발자취는 한 페이지에.": [
      "counted down, and their footsteps since 2022 on one page.",
      "で数え、2022年からの歩みを1ページに。"
    ],
    "공식 채널도 포함되어 있어요!": ["Official channels are here too!", "公式チャンネルもまとめて！"],
    "웹사이트 제작자가 만든 도구도 여기서 바로!": [
      "Fan tools made by the site's creator, right here!",
      "サイト制作者のファンツールもここから！"
    ],
    "다음 별의 날 보기": ["See the next star day", "次の星の日を見る"],
    "멤버 도감 열기": ["Open the member archive", "メンバー図鑑を開く"],
    "활동 멤버": ["Active members", "活動メンバー"],
    "기수": ["Generations", "期"],
    "공식 영상 곡": ["Official songs", "公式楽曲"],
    "연혁 기록": ["History entries", "沿革の記録"],
    "만든 날짜": ["Made on", "制作日"],

    /* D-DAY */
    "다음 별의 날까지": ["Until the next star day", "次の星の日まで"],
    "다음 별의 날": ["Next star day", "次の星の日"],
    "멤버 생일과 데뷔 기념일을 1초마다 다시 계산해요. 시간은 한국 시간(KST) 기준이고, 당일이 되면 축하 배너가 자동으로 떠요.": [
      "Birthdays and debut anniversaries, recalculated every second. Times are in KST, and a celebration banner appears on the day itself.",
      "メンバーの誕生日とデビュー記念日を1秒ごとに計算。時刻は韓国時間（KST）基準で、当日になるとお祝いバナーが自動で表示されます。"
    ],
    "가장 가까운 일정": ["Next up", "いちばん近い予定"],
    "일": ["d", "日"],
    "시간": ["h", "時間"],
    "분": ["m", "分"],
    "초": ["s", "秒"],
    "올해의 별자리": ["This year's constellation", "今年の星座"],
    "다가오는 생일 · 기념일": ["Upcoming birthdays · anniversaries", "これからの誕生日・記念日"],
    "생일은 매년, 데뷔 기념일은 데뷔한 날 기준으로 자동 반복돼요.": [
      "Birthdays and debut anniversaries repeat every year from the original date.",
      "誕生日とデビュー記念日は、その日を基準に毎年繰り返します。"
    ],
    "다음 생일 · BIRTHDAY": ["Next birthday · BIRTHDAY", "次の誕生日 · BIRTHDAY"],
    "다음 데뷔 기념일 · DEBUT ANNIVERSARY": ["Next debut anniversary · DEBUT ANNIVERSARY", "次のデビュー記念日 · DEBUT ANNIVERSARY"],
    "다음 기념일 · ANNIVERSARY": ["Next anniversary · ANNIVERSARY", "次の記念日 · ANNIVERSARY"],
    "생일": ["Birthday", "誕生日"],
    "데뷔 기념일": ["Debut anniversary", "デビュー記念日"],
    "스텔라이브 설립 기념일": ["STELLIVE founding anniversary", "STELLIVE設立記念日"],
    "졸업자": ["Graduated", "卒業生"],
    "오늘 생일이에요. 축하해 주세요! 🎂": ["It's their birthday today — send some love! 🎂", "今日は誕生日です。お祝いしてください！🎂"],
    "오늘 데뷔 기념일이에요. 함께 축하해요! ✨": ["It's a debut anniversary today — celebrate together! ✨", "今日はデビュー記念日です。一緒にお祝いしましょう！✨"],
    "오늘은 스텔라이브 설립 기념일이에요. ✨": ["It's STELLIVE's founding anniversary today. ✨", "今日はSTELLIVEの設立記念日です。✨"],
    "오늘은 그 날!": ["It's today!", "今日です！"],

    /* 한 해 달력 */
    "1~12월 전체 보기": ["Full-year view", "1〜12月をまとめて見る"],
    "1~12월 전체 달력": ["Full-year calendar", "1〜12月のカレンダー"],
    "전체 달력 접기": ["Close the year view", "年間カレンダーを閉じる"],
    "한 해의 별의 날": ["Star days of the year", "一年の星の日"],
    "1월부터 12월까지, 멤버 14명과 기수의 생일·데뷔 기념일을 달력처럼 모았어요. 오늘 날짜는 표시해 두었어요.": [
      "Every birthday and debut anniversary of the 14 members and each generation, month by month like a calendar. Today is marked.",
      "1月から12月まで、14人の誕生日とデビュー記念日・期の記念日をカレンダーのようにまとめました。今日の日付には印をつけています。"
    ],
    "생일은 매년, 데뷔·기수 기념일은 처음 그 날을 기준으로 반복돼요. 졸업한 멤버는 졸업으로 표시했어요.": [
      "Birthdays repeat every year, and debut and generation anniversaries repeat from their first date. Graduated members are marked.",
      "誕生日は毎年、デビュー・期の記念日は最初の日を基準に繰り返します。卒業したメンバーには卒業と表示しています。"
    ],
    "졸업": ["Graduated", "卒業"],

    /* 링크 */
    "올인원 링크 허브": ["All-in-one link hub", "オールインワン・リンクハブ"],
    "시작페이지처럼 쓰세요. 공식 채널과 제작자가 만든 도구를 원클릭으로.": [
      "Use it as a start page — official channels and creator-made tools in one click.",
      "スタートページのように。公式チャンネルと制作者のツールをワンクリックで。"
    ],
    "공식 채널": ["Official channels", "公式チャンネル"],
    "웹사이트 제작자가 만든 도구": ["Tools by the site's creator", "サイト制作者のツール"],

    /* 멤버 */
    "멤버 도감": ["Member archive", "メンバー図鑑"],
    "공식 프로필 기준 14명. 카드를 누르면 생일·데뷔일·상징색·공식 채널과 대표곡까지 열려요.": [
      "14 members from the official profiles. Tap a card for birthday, debut date, signature color, channels and songs.",
      "公式プロフィール準拠の14人。カードを押すと誕生日・デビュー日・推しカラー・公式チャンネル・代表曲が開きます。"
    ],
    "전체": ["All", "すべて"],
    "1기": ["Gen 1", "1期"],
    "2기": ["Gen 2", "2期"],
    "3기": ["Gen 3", "3期"],
    "4기": ["Gen 4", "4期"],
    "해당 기수의 멤버가 없어요.": ["No members in this generation.", "この期のメンバーはいません。"],
    "※ 설립자 강지(사장님)는 스텔라이브를 세운 대표로, 위 14명 멤버에는 포함되지 않습니다. 졸업한 아이리 칸나는 연혁에 기록했어요. 사진은 스텔라이브 공식 프로필 이미지를 비영리 팬 목적으로 옮겨 담았어요.": [
      "※ Founder Gangji (the CEO) leads STELLIVE and is not one of the 14 members above. Graduated Iiri Kanna is kept in the history. Photos are official STELLIVE profile images used for a non-profit fan purpose.",
      "※ 設立者のガンジ（社長）はSTELLIVEを立ち上げた代表で、上の14人には含まれません。卒業したアイリ・カンナは沿革に残しています。写真はSTELLIVE公式プロフィール画像を非営利のファン目的で使用しています。"
    ],

    /* 연혁 */
    "스텔라이브 연혁": ["STELLIVE history", "STELLIVE 沿革"],
    "2022년 스텔라이브 설립 날부터 4기 데뷔까지. 공식 공지와 위키백과를 교차 확인한 날짜만 담았어요.": [
      "From STELLIVE's founding in 2022 to the Gen 4 debut — only dates cross-checked against official notices and Wikipedia.",
      "2022年のSTELLIVE設立から4期デビューまで。公式告知とWikipediaで確認できた日付だけを載せています。"
    ],
    "데뷔 · 기수": ["Debut · generations", "デビュー・期"],
    "음원 · 콘서트": ["Releases · concerts", "音源・コンサート"],
    "주요 이벤트": ["Events", "主なイベント"],
    "조건에 맞는 기록이 없어요. 필터를 바꿔 보세요.": ["No entries match. Try another filter.", "条件に合う記録がありません。フィルターを変えてみてください。"],
    "※ 날짜는 공식 공지·공식 음원 페이지·KINTEX 행사 안내와 한국어 위키백과를 대조해 정리했습니다. 원문은 각 카드의 출처 링크에서 확인할 수 있어요.": [
      "※ Dates are cross-checked against official notices, official music pages, KINTEX event guides and Korean Wikipedia. Each card links to its source.",
      "※ 日付は公式告知・公式音源ページ・KINTEX案内・韓国語Wikipediaを照合して整理しました。原文は各カードの出典リンクで確認できます。"
    ],

    /* 추천곡 */
    "오늘의 추천곡": ["Today's track", "今日のおすすめ曲"],
    "공식 유튜브에 실제로 올라온 77곡 중에서 골라요. 재생은 유튜브 공식 플레이어로 연결됩니다.": [
      "Picked from 77 songs actually published on the official YouTube channel. Playback uses the official YouTube player.",
      "公式YouTubeに実際に上がっている77曲から選びます。再生はYouTube公式プレーヤーで行われます。"
    ],
    "눌러서 재생": ["Tap to play", "タップで再生"],
    "다른 곡 뽑기": ["Pick another", "別の曲を引く"],
    "유튜브에서 열기": ["Open on YouTube", "YouTubeで開く"],
    "총 77곡": ["77 songs in total", "全77曲"],
    "테마·멤버별로 골라 듣고 싶다면": ["To listen by theme or member,", "テーマ・メンバー別に聴きたいなら"],
    "뮤직 플레이어": ["the music player", "ミュージックプレーヤー"],
    "에서 이어서 들어 보세요.": ["is right here.", "でどうぞ。"],

    /* 자주 묻는 질문 */
    "자주 묻는 질문": ["FAQ", "よくある質問"],
    "처음 오셨다면 이 네 가지만 보면 돼요. 눌러서 펼쳐 보세요.": [
      "New here? These four answers cover the basics — tap one to open it.",
      "初めての方はこの4つだけ見れば大丈夫。タップして開いてみてください。"
    ],

    /* 푸터 */
    "비공식 팬 제작 노트 · 만든 날짜": ["Unofficial fan-made note · Made on", "非公式ファンメイドノート・制作日"],
    "비공식 프로젝트입니다.": ["This is an unofficial project.", "非公式プロジェクトです。"],
    "스텔라이브 및 각 원저작자와 제휴 관계가 없습니다.": ["It is not affiliated with STELLIVE or any original author.", "STELLIVEおよび各原著作者と提携関係はありません。"],
    "멤버 프로필 사진은 스텔라이브 공식 프로필 이미지를 비영리 팬 목적으로 인용한 것으로, 멤버 정보·사진·일정·곡의 모든 권리는 스텔라이브(STELLIVE)와 원저작자에게 있습니다.": [
      "Member photos quote official STELLIVE profile images for a non-profit fan purpose; all rights to member information, photos, schedules and songs belong to STELLIVE and the original authors.",
      "メンバー写真はSTELLIVE公式プロフィール画像を非営利のファン目的で引用したもので、メンバー情報・写真・日程・楽曲のすべての権利はSTELLIVEと原著作者にあります。"
    ],
    "정보의 원문은 항상": ["Always check the original at", "情報の原文はいつも"],
    "공지에서 확인해 주세요.": ["notices.", "のお知らせでご確認ください。"],
    "실시간 정상 작동 중": ["Live status · all good", "リアルタイムで正常稼働中"],
    "연결 확인 중": ["Checking the connection", "接続を確認中"],
    "커스텀 라이선스": ["Custom license", "カスタムライセンス"],
    "제작자가 만든 도구 모음": ["Creator's tool collection", "制作者のツール集"],
    "2차 창작 가이드라인": ["Fan-work guidelines", "二次創作ガイドライン"],

    /* 멤버 프로필 창 */
    "데뷔일": ["Debut", "デビュー日"],
    "팬네임": ["Fandom", "ファンネーム"],
    "키": ["Height", "身長"],
    "나이": ["Age", "年齢"],
    "캐릭터 원화": ["Character design", "キャラ原画"],
    "상징색": ["Signature color", "シグネチャーカラー"],
    "복사": ["Copy", "コピー"],
    "대표곡": ["Signature songs", "代表曲"],
    "🎧 대표곡 듣기": ["🎧 Listen to their songs", "🎧 代表曲を聴く"],
    "뮤직 플레이어에서 이 멤버 곡만 모아 들어요": [
      "Hear only this member's songs in the music player",
      "このメンバーの曲だけをミュージックプレーヤーで"
    ],
    "지금 생방송 중": ["live now", "配信中"],
    "오시마크": ["Oshi mark", "推しマーク"],

    /* 내 기록: 뱃지 해금 조건 · 필터 */
    "해금 조건 보기": ["How to unlock", "解放条件を見る"],
    "아직 팔로우한 멤버가 없어요": ["No members followed yet", "まだフォローしたメンバーがいません"],
    "아직 팔로우한 멤버가 없어요.": ["No members followed yet.", "まだフォローしたメンバーがいません。"],
    "아직 구독 중인 멤버가 없어요.": ["No subscriptions yet.", "まだ購読中のメンバーがいません。"],
    "팔로우 중": ["Following", "フォロー中"],
    "구독 중": ["Subscribed", "購読中"],
    "팔로우": ["Follows", "フォロー"],
    "구독": ["Subs", "購読"],
    "지금 새로고침": ["Refresh now", "今すぐ更新"],
    "첫 팔로우로 바로 해금!": ["Unlocks with your first follow!", "初フォローですぐ解放！"],
    "멤버 10명 팔로우 시 해금!": ["Unlocks when you follow 10 members!", "メンバー10人フォローで解放！"],
    "멤버 100일 팔로우 시 해금!": ["Unlocks after 100 days of following!", "100日フォローで解放！"],
    "멤버 200일 팔로우 시 해금!": ["Unlocks after 200 days of following!", "200日フォローで解放！"],
    "멤버 365일(1년) 팔로우 시 해금!": ["Unlocks after 365 days (1 year)!", "365日（1年）フォローで解放！"],
    "첫 구독으로 바로 해금!": ["Unlocks with your first subscription!", "初購読ですぐ解放！"],
    "멤버 3개월 구독 시 해금!": ["Unlocks after 3 months of subscribing!", "3ヶ月購読で解放！"],
    "멤버 6개월 구독 시 해금!": ["Unlocks after 6 months of subscribing!", "6ヶ月購読で解放！"],
    "출처": ["Source", "出典"],
    "설립자": ["Founder", "設立者"],
    "(사장님) — 스텔라이브를 세운 대표로, 위 14명 멤버에는 포함되지 않아요. 치지직에서 방송해요.": [
      "(the CEO) — founded StelLive, so the 14 members above don't include them. They stream on CHZZK.",
      "（社長）— ステライブを立ち上げた代表で、上の14人には含まれません。CHZZKで配信しています。"
    ],
    " — 연혁에 기록해 두었어요.": ["— kept in the history timeline.", "— 沿革に記録しています。"],
    "사진은 스텔라이브 공식 프로필 이미지를 비영리 팬 목적으로 옮겨 담았어요.": [
      "Photos are the official StelLive profile images, used for non-profit fan purposes.",
      "写真はステライブ公式プロフィール画像を、非営利のファン目的で掲載しています。"
    ],
    "에버리스": ["Everys", "Everys"],
    "유니버스": ["Universe", "ユニバース"],
    "클리셰": ["Cliché", "クリシェ"],
    "어비스": ["Abyss", "アビス"],
    "설립 날": ["Founding day", "設立日"],
    "2기 유니버스": ["Gen 2 Universe", "2期ユニバース"],
    "3기 클리셰": ["Gen 3 Cliché", "3期クリシェ"],
    "4기 어비스": ["Gen 4 Abyss", "4期アビス"],
    "오리지널": ["Original", "オリジナル"],
    "커버": ["Cover", "カバー"],
    "단체": ["Group", "グループ"],
    "신나는 곡": ["Upbeat", "ノリノリ"],
    "새벽 감성": ["Late night", "夜の雰囲気"],
    "공식 유튜브": ["Official YouTube", "公式YouTube"],
    "대표곡 듣기": ["Listen to their songs", "代表曲を聴く"],
    "공식 프로필": ["Official profile", "公式プロフィール"],
    "상징색은 공식 프로필 페이지의 포인트 컬러에서 가져왔어요.": [
      "The signature color comes from the point color on the official profile page.",
      "推しカラーは公式プロフィールページのポイントカラーから取得しています。"
    ],
    "공식 유튜브 채널에서 보기": ["Watch on the official YouTube channel", "公式YouTubeチャンネルで見る"],
    "누르면 로그아웃": ["Tap to sign out", "押すとログアウト"],
    "내 치지직 기록": ["My CHZZK record", "CHZZKの記録"],

    /* 라이브 페이지 */
    "LIVE NOW · 실시간 생방송": ["LIVE NOW · live right now", "LIVE NOW · リアルタイム配信"],
    "지금, ": ["Right now, ", "いま、"],
    "스텔라이브": ["STELLIVE", "STELLIVE"],
    "활동 멤버 14명과 설립자 강지의 치지직 채널을 30초마다 살펴보고, 지금 켜져 있는 방송과 확정된 방송 일정을 한 페이지에 모았어요. 보고 싶은 방송은 눌러서 바로 치지직으로.": [
      "We check the CHZZK channels of the 14 active members and founder Gangji every 30 seconds, with what is on air now and confirmed schedules on one page. Tap a stream to open it on CHZZK.",
      "活動メンバー14人と設立者ガンジのCHZZKチャンネルを30秒ごとに確認し、いま配信中の番組と確定スケジュールを1ページにまとめました。見たい配信は押すとすぐCHZZKで開きます。"
    ],
    "새로고침": ["Refresh", "更新"],
    "명": ["", "人"],
    "건": ["", "件"],
    "지금 생방송": ["On air now", "いま配信中"],
    "치지직 채널 상태를 직접 확인한 결과예요. 새로고침을 누르면 바로 다시 확인해요.": [
      "Checked directly on CHZZK. Press refresh to check again right away.",
      "CHZZKのチャンネル状態を直接確認した結果です。更新を押すとすぐ再確認します。"
    ],
    "지금은 쉬는 시간": ["Taking a break", "休憩中"],
    "켜져 있는 방송이 없어요. 방송이 시작되면 이 자리에 바로 올라와요.": [
      "No stream is on right now. It will appear here the moment it starts.",
      "いま配信中の番組はありません。始まるとここにすぐ表示されます。"
    ],
    "아래 확정 일정도 확인해 보세요.": ["Check the confirmed schedule below too.", "下の確定スケジュールもどうぞ。"],
    "확정 방송 일정": ["Confirmed schedule", "確定スケジュール"],
    "오늘부터 2주 안에 확정된 방송만 모았어요. 휴방·졸업자 일정은 빼고 최대 12건.": [
      "Only broadcasts confirmed within two weeks from today — no days off or graduated members, up to 12.",
      "今日から2週間以内に確定した配信だけ。休配・卒業生の予定は除き、最大12件。"
    ],
    "확정된 일정을 불러오는 중…": ["Loading confirmed schedules…", "確定スケジュールを読み込み中…"],
    "캘린더에 추가": ["Add to calendar", "カレンダーに追加"],
    "KST 옆 작은 시간은 지금 보는 기기의 현지 시간이에요.": [
      "The small time next to KST is the local time on this device.",
      "KSTの横の小さな時刻は、いま見ている端末の現地時間です。"
    ],
    "예정": ["Upcoming", "予定"],
    "생방송 상태를 불러오지 못했어요. 잠시 뒤": ["Couldn't load live status. Please press", "配信状況を読み込めませんでした。しばらくして"],
    "을 눌러 주세요.": ["in a moment.", "を押してください。"],
    "※ 생방송 상태는 치지직 공개 API, 일정은": ["※ Live status comes from the public CHZZK API and schedules from", "※ 配信状況はCHZZK公開API、日程は"],
    "에 올라온 확정 일정을 30초 캐시로 받아 옵니다. 방송 시간은 사정에 따라 바뀔 수 있으니 공식 공지를 함께 확인해 주세요. 이 페이지는 스텔라이브와 제휴하지 않은 비공식 팬 페이지입니다.": [
      "confirmed schedules, cached for 30 seconds. Times can change — check the official notices too. This is an unofficial fan page, not affiliated with STELLIVE.",
      "に掲載された確定スケジュールを30秒キャッシュで取得しています。配信時間は変更されることがあるため公式告知もご確認ください。このページはSTELLIVEと提携していない非公式ファンページです。"
    ],

    /* 방송 알림 */
    "방송 알림": ["Live alerts", "配信通知"],
    "방송 알림 켜기": ["Turn on live alerts", "配信通知をオン"],
    "최애가 방송을 켜면 이 브라우저로 알려 드려요. 사이트를 열어 둔 동안에만 울리고, 앱을 완전히 닫으면 오지 않아요.": [
      "Get a browser alert when a member you picked goes live. It rings only while a StelNote page is open; with the app fully closed it can't arrive.",
      "推しが配信を始めたらこのブラウザでお知らせします。サイトを開いている間だけ鳴り、アプリを完全に閉じていると届きません。"
    ],
    "알림받을 멤버": ["Members to alert", "通知するメンバー"],
    "모든 멤버": ["All members", "全メンバー"],
    "모두 해제": ["Clear all", "すべて解除"],
    "브라우저 알림이 꺼져 있어요. 주소창 옆 자물쇠에서 알림을 허용해 주세요.": [
      "Browser notifications are blocked. Allow notifications from the lock icon next to the address bar.",
      "ブラウザの通知がブロックされています。アドレスバー横の鍵アイコンから通知を許可してください。"
    ],
    "알림을 켜면 브라우저가 권한을 물어봐요.": ["Turning it on asks the browser for permission.", "オンにするとブラウザが許可を尋ねます。"],
    "켜 두면 사이트를 여는 동안 새 방송을 60초마다 확인해요. 앱을 완전히 닫으면 알림이 오지 않아요.": [
      "While a StelNote page is open we check for new streams every 60 seconds. With the app fully closed, alerts can't arrive.",
      "サイトを開いている間は60秒ごとに新しい配信を確認します。アプリを完全に閉じていると通知は届きません。"
    ],
    "이 브라우저는 알림을 지원하지 않아요.": ["This browser doesn't support notifications.", "このブラウザは通知に対応していません。"],
    "아이폰에서는 공유 버튼 → ‘홈 화면에 추가’로 연 뒤에 방송 알림을 켤 수 있어요.": [
      "On iPhone, open this page from Share → Add to Home Screen first — live alerts can be turned on there.",
      "iPhoneでは共有 → 「ホーム画面に追加」で開いてから配信通知をオンにできます。"
    ],
    "켜짐": ["On", "オン"],
    "꺼짐": ["Off", "オフ"],
    "지금 켜져 있는 방송": ["On air now", "いま配信中"],

    /* 내 기록 페이지 */
    "내 치지직 계정으로 스텔라이브 15명(활동 멤버 14명 + 설립자 강지)을": [
      "With your CHZZK account: when you started following STELLIVE's 15 channels (14 members + founder Gangji),",
      "CHZZKアカウントでSTELLIVE 15人（活動メンバー14人＋設立者ガンジ）を"
    ],
    "언제부터 팔로우했는지, 구독은 몇 개월째인지 한 페이지에 모았어요.": [
      "and how many months you've been subscribed — all on one page.",
      "いつからフォローしたか、サブスクは何か月目かを1ページにまとめました。"
    ],
    "오래 좋아한 순서대로 줄을 세워 볼 수도 있어요.": ["You can sort by how long you've liked them.", "長く応援している順に並べることもできます。"],
    "정렬": ["Sort", "並び替え"],
    "오래 팔로우한 순": ["Longest followed", "フォローが長い順"],
    "최근 팔로우한 순": ["Recently followed", "最近フォローした順"],
    "구독 많은 순": ["Most subscribed", "サブスクが多い順"],
    "기본 순서": ["Default order", "基本順"],
    "팔로우 중인 멤버": ["Members you follow", "フォロー中のメンバー"],
    "구독 중인 멤버": ["Members you subscribe", "サブスク中のメンバー"],
    "가장 오래 팔로우한 멤버": ["Longest-followed member", "いちばん長くフォローしている人"],
    "내 뱃지 · 마일스톤": ["My badges · milestones", "マイバッジ・マイルストーン"],
    "치지직으로 로그인하면 내 기록이 보여요": ["Sign in with CHZZK to see your record", "CHZZKでログインすると記録が表示されます"],
    "다시 시도": ["Try again", "再試行"],
    "기록을 불러오지 못했어요": ["Couldn't load your record", "記録を読み込めませんでした"],

    /* 업데이트 페이지 */
    "스텔 노트가": ["The record of", "StelNoteが"],
    "자라온 기록": ["how StelNote grew", "育ってきた記録"],
    "버전별 업데이트": ["Updates by version", "バージョン別アップデート"],
    "최신": ["Latest", "最新"],
    "신규": ["New", "新規"],
    "개선": ["Improved", "改善"],
    "수정": ["Fixed", "修正"],
    "문구": ["Copy", "文言"],
    "커밋 기록": ["Commit history", "コミット履歴"],
    "최신 업데이트 핵심 요약": ["Latest update at a glance", "最新アップデートの要点"],
    "핵심 3줄": ["Top 3", "要点3行"],
    "맨 위 버전 카드에서 세 가지만 골라 왔어요. 새 버전이 올라오면 이 요약도 함께 바뀌어요.": [
      "Three highlights picked from the newest version card. They change along with each new version.",
      "一番上のバージョンカードから3つだけを抜き出しました。新しいバージョンが上がると、このまとめも一緒に変わります。"
    ],
    "커밋 기록 보기": ["View commit history", "コミット履歴を見る"],
    "스텔 노트 메인으로": ["Back to StelNote", "StelNoteメインへ"],
    "이메일 문의": ["Email us", "メールでのお問い合わせ"],
    "만들기로 마음먹은 날": ["The day it was decided", "作りたいと思った日"],
    "스텔 노트를 처음 만든 날": ["The day StelNote was first made", "StelNoteを初めて作った日"],
    "이제 별 하나로 알아볼 수 있게": [
      "Now one star is enough to spot it",
      "星ひとつで見分けられるように"
    ],
    "하늘빛에서 연보라로 넘어가는 네 갈래 별로 로고를 새로 그렸어요. 홈 화면 아이콘부터 탭 아이콘, 맨 위 로고와 라이브 카드의 별까지 같은 모양으로 맞췄어요.": [
      "The logo is drawn again as a four-point star that fades from sky blue into lavender. The home-screen icons, the tab icon, the mark at the top and the star on live cards all follow the same shape.",
      "空色からラベンダーへ移ろう四つ角の星で、ロゴを描き直しました。ホーム画面のアイコンからタブアイコン、上部のロゴ、ライブカードの星まで同じ形にそろえています。"
    ],
    "새 로고": ["New logo", "新しいロゴ"],
    "— 가운데가 볼록하고 끝이 뾰족한 네 갈래 별이에요. 위에서 아래로 하늘빛에서 연보라로 흐르고, 뒤에는 옅은 빛을 깔았어요. 홈 화면 아이콘(192 · 512 · 마스커블)과 애플 터치 아이콘을 이 별로 새로 그렸어요": [
      "— a four-point star, full in the middle and sharp at the tips, running from sky blue at the top to lavender at the bottom with a soft glow behind it. The home-screen icons (192 · 512 · maskable) and the Apple touch icon are drawn again with it",
      "— 真ん中はふくらみ、先は鋭い四つ角の星。上から下へ空色からラベンダーへ変わり、後ろに淡い光を敷いています。ホーム画面アイコン（192・512・マスカブル）とAppleタッチアイコンもこの星で描き直しました"
    ],
    "탭 아이콘도 같은 별": ["Same star on the tab", "タブアイコンも同じ星"],
    "— 최애를 고르면 탭 아이콘이 그 멤버의 상징색으로 바뀌는데, 여기에 있던 얇은 별도 새 로고와 같은 실루엣으로 바꿨어요. 최애를 풀면 기본 아이콘으로 돌아가는 건 그대로예요": [
      "— choose a favorite member and the tab icon takes that member's color; the thin star that used to sit there is now the same silhouette as the new logo, and clearing your favorite still brings the default icon back",
      "— 推しを選ぶとタブアイコンがそのメンバーのイメージカラーに変わります。そこにあった細い星も新ロゴと同じシルエットに。推しを外すと元のアイコンに戻るのも今までどおりです"
    ],
    "별이 있던 자리 전부": ["Every place the star appears", "星があった場所すべて"],
    "— 맨 위 StelNote 마크와 아래 브랜드 마크, 라이브 카드 가운데의 ON AIR 별, 오프라인 안내 화면까지 예전 별이 남아 있던 자리를 새 별로 맞췄어요": [
      "— the StelNote mark at the top, the brand mark at the bottom, the ON AIR star in the middle of live cards and the offline page all use the new star now",
      "— 上部のStelNoteマーク、下部のブランドマーク、ライブカード中央のON AIRの星、オフライン案内画面まで、昔の星が残っていた場所を新しい星にそろえました"
    ],
    "바로 보이게": ["Visible right away", "すぐに表示"],
    "— 새 아이콘이 예전 화면에 가려 늦게 뜨지 않도록 캐시 버전을 올렸어요. 이미 열어 둔 화면은 새로고침 한 번이면 새 별로 바뀌어요": [
      "— the cache version went up so the new icons aren't held back by an old screen. If the site is already open, one refresh brings the new star in",
      "— 新しいアイコンが古い画面に隠れて遅れないよう、キャッシュのバージョンを上げました。すでに開いている画面は再読み込み1回で新しい星に変わります"
    ],
    "크리스마스 콘서트까지 한눈에": ["The Christmas concert at a glance", "クリスマスコンサートまでひと目で"],
    "홈 맨 위에 《STELLIVE : OUR LITTLE CHRISTMAS》 온라인 콘서트 배너가 떴어요. 12월 20일 일요일 저녁 7시까지 남은 시간을 1초마다 세고, 치지직 공식 채널로 바로 갈 수 있어요.": [
      "A banner for the STELLIVE : OUR LITTLE CHRISTMAS online concert now sits at the top of the home page. It counts down to 7 p.m. on Sunday, December 20 every second, with a shortcut to the official CHZZK channel.",
      "ホームの一番上に《STELLIVE : OUR LITTLE CHRISTMAS》オンラインコンサートのバナーが登場しました。12月20日（日）19時までの残り時間を1秒ごとに数え、CHZZK公式チャンネルへすぐ移動できます。"
    ],
    "크리스마스 콘서트 배너": ["Christmas concert banner", "クリスマスコンサートバナー"],
    "— 《STELLIVE : OUR LITTLE CHRISTMAS》 온라인 콘서트가 2026. 12. 20 (일) 19:00 KST에 열린다는 안내가 홈 맨 위에 한 줄로 떠요. 공연이 시작되면 LIVE 진행 중!으로 바뀌고, 끝나는 밤 10시가 지나면 스스로 사라져요": [
      "— a one-line notice at the top of the home page tells you the STELLIVE : OUR LITTLE CHRISTMAS online concert starts at 19:00 KST on Sunday, December 20, 2026. When the show begins it turns into LIVE now!, and it hides itself after 10 p.m. KST when the concert ends",
      "— 《STELLIVE : OUR LITTLE CHRISTMAS》オンラインコンサートが2026年12月20日（日）19:00 KSTに開かれることをホームの一番上に一行でお知らせします。開演するとLIVE 配信中!に変わり、終了する午後10時を過ぎると自動で消えます"
    ],
    "1초 카운트다운": ["One-second countdown", "1秒カウントダウン"],
    "— 공연 전에는 D-2 · HH:MM:SS 남음처럼 남은 시간을 1초마다 다시 세고, 당일에는 오늘 19:00이라고 알려 줘요. 시간은 모두 한국 시간(KST) 기준이에요": [
      "— before the show it recounts the time left every second as D-2 · HH:MM:SS left; on the day it says Today, 19:00. All times are in Korean Standard Time (KST)",
      "— 開演前はD-2 · HH:MM:SS 後のように残り時間を1秒ごとに数え、当日は本日 19:00とお知らせします。時刻はすべて韓国時間（KST）基準です"
    ],
    "치지직 바로가기": ["CHZZK shortcut", "CHZZKへの近道"],
    "— 배너의 버튼을 누르면 스텔라이브 공식 치지직 채널이 새 탭으로 열려요. 오른쪽 위 닫기 버튼으로 접으면 이 브라우저에서는 다시 뜨지 않아요": [
      "— press the button on the banner and the official STELLIVE CHZZK channel opens in a new tab. Close it with the × button and it stays tucked away in this browser",
      "— バナーのボタンを押すと、STELLIVE公式CHZZKチャンネルが新しいタブで開きます。右上の閉じるボタンで閉じると、このブラウザではもう表示されません"
    ],
    "세 언어": ["Three languages", "3つの言語"],
    "— 배너 문구와 날짜 표기도 한국어 · English · 日本語로 함께 바뀌어요": [
      "— the banner text and date follow Korean, English and Japanese together",
      "— バナーの文章と日付の表記も韓国語・English・日本語に合わせて切り替わります"
    ],
    "홈 위쪽에 작은 크리스마스가 내려앉았어요": [
      "A little Christmas has settled onto the top of the home page",
      "ホームの上に小さなクリスマスがやってきました"
    ],
    "콘서트 시즌인 12월 19일부터 25일까지, 홈 첫 화면에 전구 줄과 작은 크리스마스 트리 두 그루가 함께 떠요. 은은한 눈송이도 같이 흩날려요.": [
      "Through the concert season from December 19 to 25, a string of lights and two little Christmas trees share the first screen of the home page, with soft snow drifting down with them.",
      "コンサートシーズンの12月19日から25日まで、ホームの最初の画面に電飾のラインと小さなクリスマスツリーが2本並び、淡い雪も一緒に舞い降ります。"
    ],
    "전구 줄": ["String of lights", "電飾のライン"],
    "— 고정 메뉴 바로 아래로 알록달록한 전구가 줄줄이 걸려요. 골드 · 로즈 · 아이스 · 민트 네 가지 불빛이 조금씩 다른 박자로 천천히 깜빡여요": [
      "— colourful bulbs hang in swags right under the sticky menu, and four shades of gold, rose, ice and mint blink slowly at their own pace",
      "— 固定メニューのすぐ下に色とりどりの電球が連なって下がり、ゴールド・ローズ・アイス・ミントの4色の光がそれぞれのテンポでゆっくり瞬きます"
    ],
    "트리 두 그루": ["Two trees", "ツリーが2本"],
    "— 홈 제목 양옆에 작은 크리스마스 트리가 나란히 서요. 꼭대기 별과 트리 안쪽 전구도 은은하게 빛나요": [
      "— a little Christmas tree stands on each side of the home title, with softly glowing stars on top and lights tucked inside the branches",
      "— ホームのタイトルの両脇に小さなクリスマスツリーが並んで立ちます。てっぺんの星と木の中の電球も淡く光ります"
    ],
    "홈 위쪽 눈송이": ["Snow over the home", "ホーム上部の雪"],
    "— 첫 화면 위쪽으로 크리스마스 눈송이가 천천히 내려요. 겨울 테마를 켜 두었을 때만 나오고, 꾸미기에서 배경 효과 '눈'을 고르면 겹치지 않게 잠시 쉬어요": [
      "— Christmas snowflakes drift slowly over the first screen. They appear only while the winter theme is on, and rest when the background effect Snow is chosen in Decorate so the two never overlap",
      "— 最初の画面の上にクリスマスの雪がゆっくり降ります。冬テーマをオンにしているときだけ現れ、きせかえで背景エフェクトの「雪」を選ぶと重ならないよう休みます"
    ],
    "12월 25일이 지나면 알아서": ["Gone after December 25", "12月25日を過ぎたら自動で"],
    "— 이 효과는 12월 19일 0시부터 25일이 끝나는 밤까지(한국 시간) 홈에서만 보여요. 기간이 지나면 아무것도 남지 않아요": [
      "— the effect shows only on the home page from midnight on December 19 until the end of December 25 (KST). Once the period is over, nothing is left behind",
      "— この演出は12月19日0時から25日が終わる夜まで（韓国時間）、ホームにだけ表示されます。期間を過ぎると何も残りません"
    ],
    "읽는 데 방해 없이": ["Nothing in your way", "読む邪魔をせず"],
    "— 전구 줄과 눈, 트리는 모두 배경에만 겹쳐 있어서 글씨를 가리거나 누르는 걸 막지 않아요. 기기에서 움직임 줄이기를 켜 두면 눈은 멈추고 전구도 깜빡이지 않아요": [
      "— the lights, snow and trees sit only in the background, so they never cover text or block a tap. With Reduce Motion turned on on your device, the snow stops and the bulbs hold still",
      "— 電飾・雪・ツリーはすべて背景にだけ重ねてあり、文字を隠したりタップを邪魔したりしません。端末で「視差効果を減らす／動きを減らす」をオンにしていると、雪は止まり電球も瞬きません"
    ],
    "기기 설정을 따라가고, 탭은 손가락으로 넘겨요": [
      "It follows your device, and tabs flip with a swipe",
      "端末の設定に合わせて、タブは指ですっと切り替え"
    ],
    "라이트·다크를 기기 설정에 맞춰 자동으로 바꿔 주는 시스템 모드가 생겼어요. 최애를 고르면 홈의 버튼과 배지, 배경 빛까지 그 멤버의 상징색으로 물들고, 모바일에서는 아래 탭을 좌우로 밀어 다음 페이지로 넘어가요.": [
      "A new System mode follows your device's light or dark setting automatically. Pick a favorite member and the home buttons, badges and even the glow in the sky take on that member's signature color — and on mobile you can swipe the bottom tabs left or right to move between pages.",
      "端末のライト・ダーク設定に合わせて自動で切り替わるシステムモードができました。推しを選ぶとホームのボタンやバッジ、背景の光までそのメンバーのイメージカラーに染まり、スマホでは下のタブを左右にスワイプして次のページへ進めます。"
    ],
    "시스템 (자동) 테마": ["System (auto) theme", "システム（自動）テーマ"],
    "— 꾸미기 창의 화면 테마에서 시스템 (자동)을 고르면 기기의 라이트·다크 설정을 그대로 따라가요. 기기 설정이 바뀌면 사이트도 바로 따라 바뀌어요": [
      "— choose System (auto) under Theme in Decorate and the site follows your device's light or dark setting. When the device setting changes, the site switches right along with it",
      "— きせかえの画面テーマでシステム（自動）を選ぶと、端末のライト・ダーク設定をそのまま追いかけます。端末の設定が変わるとサイトもすぐに切り替わります"
    ],
    "최애 컬러로 홈 꾸미기": ["Dress the home in your favorite color", "推しカラーでホームを飾る"],
    "— 최애 멤버를 고르면 홈 버튼·강조 글씨·그라데이션·배지·배경 위쪽 빛까지 그 멤버의 상징색으로 맞춰져요. 라이트·다크 모두에서 글자가 잘 읽히도록 밝기를 자동으로 다듬어요": [
      "— pick a favorite member and the home buttons, highlighted text, gradients, badges and the glow above the sky all shift to that member's signature color. Brightness is tuned automatically so the text stays easy to read in both light and dark",
      "— 推しメンバーを選ぶと、ホームのボタン・強調文字・グラデーション・バッジ・背景上部の光までそのメンバーのイメージカラーに揃います。ライト・ダークのどちらでも文字が読みやすいよう、明るさを自動で整えます"
    ],
    "하단 탭 좌우 스와이프": ["Swipe between bottom tabs", "下タブを左右スワイプ"],
    "— 모바일에서 화면을 왼쪽으로 밀면 다음 탭, 오른쪽으로 밀면 이전 탭으로 넘어가요. 홈 → 라이브 → 기록 → 추천곡 → 업데이트 순서예요": [
      "— on mobile, swipe left to move to the next tab or right to go back one. The order is Home → Live → Record → Today's track → Updates",
      "— スマホで画面を左にスワイプすると次のタブ、右にスワイプすると前のタブへ移動します。ホーム → ライブ → 記録 → おすすめ曲 → 更新の順番です"
    ],
    "스크롤과 입력은 그대로": ["Scrolling and typing stay put", "スクロールと入力はそのまま"],
    "— 표·시간표처럼 옆으로 스크롤하는 곳과 입력창 안에서 시작한 터치는 넘기기로 잡지 않아요. 위아래로 스크롤할 때도 탭이 바뀌지 않아요": [
      "— touches that start on sideways-scrolling tables and timetables or inside input fields are never taken as a swipe. Scrolling up or down does not change tabs either",
      "— 表や時間割のように横スクロールする場所や入力欄の中で始まったタッチは、スワイプとして扱いません。上下にスクロールするときもタブは変わりません"
    ],
    "열린 창은 건드리지 않아요": ["Open windows stay untouched", "開いている窓はそのまま"],
    "— 꾸미기 창이나 멤버 프로필, 검색, 제보 창이 열려 있을 때는 스와이프로 페이지가 넘어가지 않아요": [
      "— while Decorate, a member profile, search or the feedback window is open, swiping will not move you to another page",
      "— きせかえやメンバーのプロフィール、検索、ご意見の窓が開いている間は、スワイプしてもページは切り替わりません"
    ],

    "구글 캘린더에 추가": ["Add to Google Calendar", "Google カレンダーに追加"],
    "회": [" streams", "回"],
    "치지직에서 보기": ["Watch on CHZZK", "CHZZKで見る"],
    "마지막 확인": ["Last checked", "最終確認"],
    "일정 정보를 확인하지 못했어요.": ["Schedules unavailable.", "予定を取得できませんでした。"],
    "뮤직": ["Music", "音楽"],
    "새 기능": ["New features", "新機能"],
    "CHANGELOG · 업데이트 기록": ["CHANGELOG · Updates", "CHANGELOG · 更新履歴"],
    "도구 모음": ["Tools", "ツール"],
    "MY STELLIVE · 내 기록": ["MY STELLIVE · My records", "MY STELLIVE · マイ記録"],
    "🏅 내 뱃지 · 마일스톤": ["🏅 My badges and milestones", "🏅 バッジとマイルストーン"],
    "미리보기": ["Preview", "プレビュー"],
    "첫 발걸음": ["First step", "はじめの一歩"],
    "스텔 컬렉터": ["Stel collector", "ステルコレクター"],
    "100일": ["100 days", "100日"],
    "200일": ["200 days", "200日"],
    "1주년": ["One year", "1周年"],
    "첫 구독": ["First subscription", "初サブスク"],
    "3개월 구독": ["3 months subscribed", "サブスク3か月"],
    "6개월 단골": ["6-month regular", "6か月の常連"],
    "치지직으로 로그인하면 내 팔로우·구독 기록으로 뱃지가 하나씩 채워져요.": [
      "Sign in with CHZZK to earn badges for follows and subscriptions.",
      "CHZZKでログインすると、フォローとサブスクの記録でバッジを獲得できます。"
    ],
    "달성한 뱃지는 멤버 상징색으로 빛나요. 기록이 바뀌면 다음 목표도 다시 계산돼요.": [
      "Earned badges glow in member colors. Your next goals update with your records.",
      "獲得したバッジはメンバーカラーで光ります。記録に応じて次の目標も更新されます。"
    ],
    /* 통합 검색 */
    "통합 검색": ["Search", "横断検索"],
    "검색어를 입력하세요": ["Type to search", "検索語を入力"],
    "곡": ["Songs", "曲"],
    "페이지": ["Pages", "ページ"],
    "추천 검색어": ["Try", "おすすめ"],
    "찾는 게 없어요. 다른 말로 한 번 더 찾아보세요.": ["Nothing found. Try another word.", "見つかりません。別の言葉で試してください。"],
    "최근 업데이트": ["Recent updates", "最近の更新"],
    "멤버 도감에서 열기": ["Open in member archive", "メンバー図鑑で開く"],
    "이동": ["Go", "移動"],
    "닫기": ["Close", "閉じる"],

    /* 미니 플레이어 */
    "미니 플레이어": ["Mini player", "ミニプレーヤー"],
    "미니 플레이어 닫기": ["Close the mini player", "ミニプレーヤーを閉じる"],
    "뮤직 플레이어에서 열기": ["Open in the music player", "ミュージックプレーヤーで開く"],
    "이전 곡": ["Previous track", "前の曲"],
    "다음 곡": ["Next track", "次の曲"],
    "재생": ["Play", "再生"],
    "일시정지": ["Pause", "一時停止"],
    "이어서 재생": ["Resume", "続きから再生"],
    "재생 위치": ["Playback position", "再生位置"],
    "멈추기": ["Stop", "停止"],
    "다른 페이지로 넘어가도 미니 플레이어에서 같은 자리로 이어져요. 소리는 유튜브 공식 플레이어로 재생해요.": [
      "Keep listening in the mini player from the same spot on another page. Sound plays through the official YouTube player.",
      "ほかのページに移っても、ミニプレーヤーが同じ位置から続けます。音はYouTube公式プレーヤーで再生されます。"
    ],
    "방송 시작 후": ["since going live", "配信開始から"],
    "이어 붙이는 중…": ["Reconnecting…", "つないでいます…"],

    /* 멤버 비주얼 */
    "공식 전신": ["Official full art", "公式全身イラスト"],
    "프로필": ["Profile", "プロフィール"],
    "비주얼 보기": ["View visuals", "ビジュアルを見る"],
    "스텔라이브 공식 프로필 이미지를 비영리 팬 목적으로 인용했어요.": [
      "Official STELLIVE profile image, quoted for a non-profit fan purpose.",
      "STELLIVE公式プロフィール画像を非営利のファン目的で引用しています。"
    ],
    "멤버 전신 비주얼도 스텔라이브 공식 프로필 이미지를 그대로 인용했어요.": [
      "The members' full-body visuals also quote the official STELLIVE profile images as they are.",
      "メンバーの全身ビジュアルも、STELLIVE公式プロフィール画像をそのまま引用しています。"
    ],

    /* 최애 스포트라이트 */
    "내 최애 스포트라이트": ["My favorite spotlight", "推しスポットライト"],
    "프로필 열기": ["Open profile", "プロフィールを開く"],
    "치지직 채널": ["CHZZK channel", "CHZZKチャンネル"],
    "최애 바꾸기": ["Change favorite", "推しを変更"],
    "최애 고르기": ["Choose your favorite", "推しを選ぶ"],
    "최애로 지정": ["Set as favorite", "推しに設定"],
    "최애로 지정됨": ["Your favorite", "推しに設定済み"],
    "최애에서 빼기": ["Remove from favorites", "推しから外す"],
    "다시 누르면 최애에서 빼요": ["Tap again to remove from favorites", "もう一度押すと推しから外れます"],
    "홈 위쪽에 이 멤버의 최애 카드가 떠요": [
      "This member's spotlight card appears at the top of the home page",
      "ホーム上部にこのメンバーの推しカードが表示されます"
    ],
    "최애를 해제했어요": ["Removed from your favorites", "推しを外しました"],
    "최애로 지정했어요": ["saved as your favorite", "を推しに設定しました"],
    "최애 멤버를 고르면 홈 위쪽이 최애 중심으로 바뀌어요.": [
      "Pick your favorite member and the top of the home page becomes theirs.",
      "推しメンバーを選ぶと、ホーム上部が推し中心に変わります。"
    ],
    "고른 최애는 홈 위쪽 스포트라이트 카드에 바로 떠요.": [
      "Your favorite also shows up in the spotlight card at the top of the home page.",
      "選んだ推しはホーム上部のスポットライトカードに表示されます。"
    ],
    "다음 방송": ["Next stream", "次の配信"],
    "방송": ["Stream", "配信"],
    "방송 중": ["on air", "配信中"],
    "아직 잡힌 일정이 없어요": ["No confirmed schedule yet", "確定した予定はまだありません"],
    "일정을 확인하는 중…": ["Checking the schedule…", "予定を確認しています…"],
    "다음 생일": ["Next birthday", "次の誕生日"],
    "다음 데뷔 기념일": ["Next debut anniversary", "次のデビュー記念日"],
    "기념일": ["Anniversary", "記念日"],
    "오늘": ["Today", "今日"],
    "내일": ["Tomorrow", "明日"],

    /* 주간 시간표 */
    "목록 보기": ["List", "リスト"],
    "주간 시간표": ["Weekly timetable", "週間タイムテーブル"],
    "이번 주": ["This week", "今週"],
    "이번 주 시간표를 불러오는 중…": ["Loading this week's timetable…", "今週のタイムテーブルを読み込み中…"],
    "이번 주에는 아직 확정된 일정이 없어요.": ["No confirmed shows this week yet.", "今週はまだ確定した予定がありません。"],
    "이번 주 시간표를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.": [
      "Couldn't load this week's timetable. Please open it again in a moment.",
      "今週のタイムテーブルを読み込めませんでした。しばらくしてから開き直してください。"
    ],

    /* 오늘의 방송 타임라인 */
    "오늘의 방송 타임라인": ["Today's stream timeline", "今日の配信タイムライン"],
    "오늘 하루 누가 몇 시에 방송을 켰고 몇 시에 예정인지 한 줄로 모았어요. 이 브라우저가 본 방송은 이 기기에만 기록돼요.": [
      "Who went live today and when, alongside what is scheduled — all on one line. Streams seen in this browser are recorded on this device only.",
      "今日だれが何時に配信したか・配信予定かを一本にまとめました。このブラウザが見た配信はこの端末にだけ記録されます。"
    ],
    "지난 일정": ["Finished", "終了した予定"],
    "방송 기록": ["Seen here", "ここで記録"],
    "지금": ["Now", "いま"],
    "오늘은 아직 방송 기록이 없어요. 방송이 시작되면 여기에 바로 쌓여요.": [
      "No stream recorded today yet. It will appear here as soon as one starts.",
      "今日はまだ配信の記録がありません。配信が始まるとここにすぐ表示されます。"
    ],
    "※ 오늘 타임라인은 치지직 생방송 시작 시각(openDate), 확정 일정, 이 브라우저가 본 기록을 합쳐 그려요. 다른 기기에서 본 방송은 여기에 나오지 않아요.": [
      "※ Today's timeline combines CHZZK's stream start time (openDate), confirmed schedules, and what this browser has seen. Streams seen on other devices do not appear here.",
      "※ 今日のタイムラインはCHZZKの配信開始時刻（openDate）、確定スケジュール、このブラウザが見た記録を合わせて描いています。他の端末で見た配信はここには出ません。"
    ],
    "옆으로 밀어서 다른 요일도 볼 수 있어요.": ["Swipe sideways to see the other days.", "横にスワイプすると他の曜日も見られます。"],
    "일정 없음": ["No shows", "予定なし"],
    "확정": ["Confirmed", "確定"],
    "※ 이번 주(월~일)에 확정된 일정을 모두 담았어요. StelLight에는 종료 시각이 없어서 한 칸을 1시간으로 그렸고, 같은 시간에 겹치면 칸을 옆으로 나눠요.": [
      "※ Every confirmed show this week (Mon–Sun). StelLight has no end time, so each show is drawn as one hour, and overlapping shows split the column.",
      "※ 今週（月〜日）に確定した予定をすべて掲載。StelLightには終了時刻がないため、1番組を1時間として描き、重なる場合は列を横に分けています。"
    ],

    /* 홈 맨 위 기념일 한 줄 */
    "기념일 배너": ["Anniversary banner", "記念日バナー"],
    "홈 맨 위에 최애의 다음 생일·기념일까지 남은 날을 한 줄로 보여 줘요.": [
      "Shows the days left until your favorite's next birthday or anniversary in one line at the top of the home page.",
      "ホーム上部に推しの次の誕生日・記念日までの残り日数を一行で表示します。"
    ],
    "기념일 배너 닫기": ["Close the anniversary banner", "記念日バナーを閉じる"],
    "기념일 배너를 껐어요. 꾸미기에서 다시 켤 수 있어요.": [
      "Anniversary banner is off. Turn it back on in Decorate.",
      "記念日バナーをオフにしました。きせかえから再びオンにできます。"
    ],

    /* 홈 맨 위 크리스마스 콘서트 배너 */
    "2026. 12. 20 (일) 19:00 KST": ["Sun, Dec 20, 2026 · 19:00 KST", "2026. 12. 20 (日) 19:00 KST"],
    "치지직 공식 채널 바로가기": ["Open the official CHZZK channel", "CHZZK公式チャンネルへ"],
    "콘서트 배너 닫기": ["Close the concert banner", "コンサートバナーを閉じる"],
    "콘서트 배너를 닫았어요.": ["Concert banner closed.", "コンサートバナーを閉じました。"],
    "남음": ["left", "後"],
    "오늘 19:00": ["Today, 19:00", "本日 19:00"],
    "LIVE 진행 중!": ["LIVE now!", "LIVE 配信中!"],

    /* 오류 · 문의 제보 */
    "오류 · 문의 제보": ["Report a problem or ask", "不具合・問い合わせを送る"],
    "사이트를 쓰다가 고장 난 곳이나 불편한 점을 알려 주세요. 보낸 내용은 만든 사람에게 바로 전해져요.": [
      "Tell us what broke or felt awkward while using the site. Your message goes straight to the person who made it.",
      "サイトを使っていて壊れているところや不便な点を教えてください。送った内容は制作者にすぐ届きます。"
    ],
    "고장 난 곳이나 바라는 점을 알려 주시면 만든 사람에게 바로 전해져요.": [
      "Tell us about anything broken or anything you wish for — it goes straight to the maker.",
      "壊れているところや、こうなったらいいなという点を教えていただければ制作者にすぐ届きます。"
    ],
    "종류": ["Type", "種類"],
    "오류 제보": ["Report a bug", "不具合の報告"],
    "기능 건의": ["Suggest a feature", "機能の提案"],
    "기타 문의": ["Other question", "その他の問い合わせ"],
    "내용": ["Details", "内容"],
    "필수": ["required", "必須"],
    "선택": ["optional", "任意"],
    "답변 받을 곳": ["Where to reply", "返信先"],
    "지금 보고 있는 페이지와 화면 크기가 함께 전달돼요.": [
      "The page you are on and your screen size go along with it.",
      "今見ているページと画面サイズも一緒に送られます。"
    ],
    "로그인 정보·비밀번호·토큰은 보내지 않아요. 연락처를 적으면 답장에만 써요.": [
      "Your login, password and tokens are never sent. A contact address is used only for a reply.",
      "ログイン情報・パスワード・トークンは送りません。連絡先は返信にだけ使います。"
    ],
    "보내기": ["Send", "送信"],
    "보내는 중…": ["Sending…", "送信中…"],
    "잘 보냈어요. 고마워요!": ["All sent — thank you!", "送信しました。ありがとうございます！"],
    "5자 이상 적어 주세요.": ["Please write at least 5 characters.", "5文字以上で入力してください。"],
    "너무 자주 보냈어요. 잠시 뒤 다시 보내 주세요.": [
      "That was a bit too quick. Please try again in a moment.",
      "送信が続いています。しばらくしてからもう一度お試しください。"
    ],
    "보내지 못했어요. 잠시 뒤 다시 시도해 주세요.": [
      "Couldn't send it. Please try again in a moment.",
      "送信できませんでした。しばらくしてからもう一度お試しください。"
    ],
    "생방송 상태를 불러오는 중…": ["Loading live status…", "配信状況を読み込み中…"],

    /* 내 즐겨찾기(★) 퀵바 */
    "내 즐겨찾기": ["My favorites", "お気に入り"],
    "편집": ["Edit", "編集"],
    "완료": ["Done", "完了"],
    "즐겨찾기에 담기": ["Save to favorites", "お気に入りに追加"],
    "즐겨찾기에서 빼기": ["Remove from favorites", "お気に入りから削除"],
    "이 곡을 즐겨찾기에 담기": ["Save this song to favorites", "この曲をお気に入りに追加"],
    "★ 즐겨찾기에 담았어요. 위쪽 퀵바에서 바로 열 수 있어요.": [
      "★ Saved to favorites. Open it any time from the bar at the top.",
      "★ お気に入りに追加しました。上部のバーからいつでも開けます。"
    ],
    "★ 즐겨찾기에서 뺐어요": ["★ Removed from favorites", "★ お気に入りから削除しました"],
    "즐겨찾기는 40개까지 담을 수 있어요": [
      "You can keep up to 40 favorites.",
      "お気に入りは40件まで保存できます。"
    ],
    "즐겨찾기": ["Favorites", "お気に入り"],

    /* 최근 7일 방송 기록 */
    "멤버·곡·연혁·업데이트를 한 번에 찾아요. Ctrl+K (⌘K)": [
      "Search members, songs, history and updates at once. Ctrl+K (⌘K)",
      "メンバー・曲・沿革・更新を一度に検索。Ctrl+K (⌘K)"
    ],
    "최근 7일 방송 기록": ["Broadcast log · last 7 days", "直近7日の配信記録"],


    /* 최근 7일 방송 기록 */
    "최근 7일 방송 시간": ["Hours in the last 7 days", "直近7日の配信時間"],
    "다시보기 목록": ["Replay list", "アーカイブ一覧"],
    "방송 편수": ["Streams", "配信本数"],
    "총 방송 시간 1위": ["Most time live", "合計配信時間1位"],
    "마지막 기록": ["Last saved", "最終記録"],
    "방송 기록을 모으는 중이에요": ["Collecting the broadcast log", "配信記録を集めています"],
    "치지직 다시보기가 올라오면 이 자리에 멤버별 타임라인이 채워져요.": [
      "When the CHZZK replay goes up, each member's timeline fills this space.",
      "チジクのアーカイブが上がると、ここにメンバーごとのタイムラインが埋まります。"
    ],
    "보통 방송이 끝난 뒤 몇 분 안에 들어와요.": [
      "It usually arrives a few minutes after a stream ends.",
      "通常、配信が終わって数分で入ります。"
    ],
    "지난 한 주 동안 누가 몇 시에 방송을 켜고 몇 시간 했는지 한눈에 모았어요. 칸의 왼쪽은 0시, 오른쪽은 24시고, 막대 길이가 방송 시간이에요. 방송 기록은 치지직에 남은 다시보기로 계산해요.": [
      "The past week at a glance: who went live when, and for how long. Each cell runs from 0 to 24 o'clock, and the bar length is the run time. The log is built from the replays CHZZK keeps.",
      "この一週間、誰がいつ配信を始めてどれくらい配信したかを一目で。マスの左が0時、右が24時で、バーの長さが配信時間です。記録はチジクに残ったアーカイブから計算します。"
    ],
    "※ 방송이 끝나면 올라오는 다시보기의 길이와 올라온 시각으로 뱅온·방종 시각을 계산해요. 다시보기를 남기지 않은 방송은 빠지고, 방송이 자정을 넘기면 다음 날 칸으로 이어져요. 기록은 하루 몇 번 자동으로 모아요. 막대를 누르면 그 방송의 치지직 다시보기가 열려요.": [
      "* Start and end times come from the replay's length and upload time. Streams without a replay are missing, and a stream running past midnight continues in the next day's cell. The log is collected automatically a few times a day; tap a bar to open that replay on CHZZK.",
      "※ 配信終了後に上がるアーカイブの長さと公開時刻から開始・終了時刻を計算します。アーカイブが残っていない配信は含まれず、日付をまたいだ配信は翌日のマスに続きます。記録は1日に数回自動で集め、バーを押すとその配信のアーカイブが開きます。"
    ],
  };

  const ext = (href, text) => '<a href="' + href + '" target="_blank" rel="noopener">' + text + '</a>';

  // 자주 묻는 질문은 굵은 글씨·링크가 섞여 있어 문장 조각 대신 항목 하나를 통째로 바꾼다.
  const FAQ = {
    unofficial: {
      q: { en: "Is this an unofficial fan site?", ja: "非公式のファンサイトですか？" },
      a: {
        en: "Yes — it's an <b>unofficial note made by one fan who loves STELLIVE</b>. It isn't affiliated with STELLIVE and isn't officially approved by them, and you can use it right away without a separate sign-up or any paid purchase. " +
          "Signing in with CHZZK is optional and only needed if you want to check your own follow and subscription records; even without signing in you can see every member, schedule and song. " +
          "All rights to the member information, photos, schedules and songs belong to STELLIVE and the original creators, so please always check the original source in the " + ext("https://stellive.me/", "stellive.me") + " announcements. We also follow the " + ext("https://stellive.me/guideline", "fan-work guidelines") + ".",
        ja: "はい、<b>STELLIVEが好きなファンが一人で作った非公式ノート</b>です。STELLIVEと提携したり、公式の許可を受けたサイトではなく、別途の会員登録や有料決済なしでそのまま使えます。自分のフォロー・サブスクの記録を確認したいときだけ、任意でCHZZKログインを連携すればよく、ログインしなくてもメンバー・スケジュール・曲はすべて見られます。メンバー情報・写真・スケジュール・曲のすべての権利はSTELLIVEと原著作者にあり、情報の原文は必ず" + ext("https://stellive.me/", "stellive.me") + "のお知らせで確認してください。" + ext("https://stellive.me/guideline", "二次創作ガイドライン") + "も一緒に守っています。"
      }
    },
    privacy: {
      q: { en: "Is my CHZZK login and information safe?", ja: "CHZZKの情報やログインは安全ですか？" },
      a: {
        en: "You sign in only on <b>CHZZK's official login page</b>, and your password never passes through StelNote. The login result comes back as a <b>one-time code that works for 60 seconds</b>, and it is never left in the address bar. " +
          "The only things the site remembers are your <b>nickname and channel ID</b>, and they stay in your browser. " +
          "Follow and subscription records are read from CHZZK on your own account each time you look (cached for up to 3 minutes) and are not collected on a server. " +
          "Visits are counted as <b>numbers only</b> — who you are and where you came from are never kept.",
        ja: "ログインは<b>CHZZK公式のログイン画面</b>でのみ行われ、パスワードがStelNoteを通ることはありません。戻ってきたログイン結果は<b>60秒間だけ使える1回限りのコード</b>に置き換えて受け取り、アドレスバーには残しません。" +
          "サイトが覚えているのは<b>ニックネームとチャンネルID</b>だけで、その値は自分のブラウザにだけ保存されます。" +
          "フォロー・サブスクの記録は見るたびにCHZZKから自分のアカウントで読み込み（最大3分キャッシュ）、サーバーに別途ためることはしません。" +
          "アクセス数は<b>数字だけ</b>を数え、誰がどこから来たかは記録しません。"
      }
    },
    source: {
      q: { en: "Where do the stream and schedule data come from?", ja: "配信・スケジュールのデータはどこから来ますか？" },
      a: {
        en: "Live status and viewer counts come from the <b>CHZZK public API</b> with a 30-second cache, and confirmed schedules are taken as they are from the confirmed shows on " + ext("https://stellight.fans/", "stellight.fans") +
          " (from today for two weeks, up to 12 entries, leaving out days off and graduated members). " +
          "Either source can be late or empty depending on circumstances, and <b>stream times can change</b>, so please check the official announcements as well.",
        ja: "配信状態と視聴者数は<b>CHZZKの公開API</b>から30秒キャッシュで取得し、確定した配信スケジュールは" + ext("https://stellight.fans/", "stellight.fans") + "に掲載された確定予定をそのまま取得します" +
          "（今日から2週間・最大12件、休配や卒業メンバーの予定は除く）。" +
          "どちらも状況によって遅れたり空だったりすることがあり、<b>配信時間は変わることもある</b>ので公式のお知らせもあわせて確認してください。"
      }
    },
    install: {
      q: { en: "Can I add it to my phone's home screen like an app?", ja: "スマホのホーム画面にアプリのように追加できますか？" },
      a: {
        en: "Yes. On <b>iPhone Safari</b> tap the Share button → <b>Add to Home Screen</b>, and on <b>Android Chrome</b> use <b>Install app</b> in the menu (or Add to Home screen). " +
          "It installs as <b>StelNote</b> and opens without an address bar. " +
          "Stream alerts only arrive while the site is open, and they stop if you close the app completely.",
        ja: "はい。<b>iPhoneのSafari</b>は共有ボタン→<b>ホーム画面に追加</b>、<b>AndroidのChrome</b>はメニューの<b>アプリをインストール</b>（またはホーム画面に追加）を押してください。" +
          "<b>StelNote</b>という名前で入り、アドレスバーなしで開きます。" +
          "配信通知はサイトを開いている間だけ届き、アプリを完全に閉じると届きません。"
      }
    }
  };

  const normLang = (v) => {
    const s = String(v || "").toLowerCase();
    return LANGS.indexOf(s) >= 0 ? s : "ko";
  };

  // 여러 줄로 나뉜 문단도 같은 문구로 찾을 수 있게 공백을 하나로 줄여 둔다.
  const NORM = {};
  Object.keys(DICT).forEach((key) => {
    NORM[key.replace(/\s+/g, " ").trim()] = DICT[key];
  });

  let lang = "ko";
  try { lang = normLang(localStorage.getItem(KEY)); } catch (e) {}

  const pick = (entry) => (lang === "ja" ? entry[1] : entry[0]);

  function tr(text) {
    if (lang === "ko") return text;
    const entry = NORM[String(text).replace(/\s+/g, " ").trim()];
    return entry ? pick(entry) : text;
  }

  const SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1, PRE: 1 };

  function keyOf(node) {
    if (node.__stelnoteKoKey) return node.__stelnoteKoKey;
    const text = String(node.nodeValue || "").replace(/\s+/g, " ").trim();
    if (!text) return "";
    return Object.prototype.hasOwnProperty.call(NORM, text) ? text : "";
  }

  function paintable(node) {
    if (!node || node.nodeType !== 3) return false;
    const parent = node.parentNode;
    if (!parent || SKIP_TAGS[parent.nodeName]) return false;
    if (parent.closest && (parent.closest("[data-no-i18n]") || parent.closest("[data-faq]"))) return false;
    return !!keyOf(node);
  }

  function paint(node) {
    if (!paintable(node)) return;
    const raw = node.nodeValue;
    if (!node.__stelnoteKoKey) {
      node.__stelnoteKoKey = keyOf(node);
      node.__stelnoteKoRaw = raw;
      // 앞뒤 공백은 처음 값을 기준으로 한 번만 떼어 둔다. 매번 다시 계산하면
      // 번역문이 공백으로 시작할 때 공백이 계속 덧붙어 글자가 무한히 늘어난다.
      node.__stelnoteKoLead = (raw.match(/^\s*/) || [""])[0];
      node.__stelnoteKoTrail = (raw.match(/\s*$/) || [""])[0];
    }
    const out = lang === "ko" ? null : pick(NORM[node.__stelnoteKoKey]);
    if (out === null) {
      if (node.nodeValue !== node.__stelnoteKoRaw) node.nodeValue = node.__stelnoteKoRaw;
      return;
    }
    const lead = node.__stelnoteKoLead;
    const trail = node.__stelnoteKoTrail;
    const next = lead + out + trail;
    if (next !== raw) node.nodeValue = next;
  }

  function walk(root) {
    const base = root || document.body;
    if (!base) return;
    if (base.nodeType === 3) { paint(base); return; }
    const walker = document.createTreeWalker(base, NodeFilter.SHOW_TEXT, null, false);
    const list = [];
    while (walker.nextNode()) list.push(walker.currentNode);
    list.forEach(paint);
  }

  // 새로 그려진 목록(멤버 카드·D-DAY 숫자 등)과 사전에 있는 문구만 다시 칠한다.
  let observer = null;
  function observe() {
    if (observer || typeof MutationObserver !== "function") return;
    // 바뀐 글자는 한 번에 몰려 온다. 이 안내 일을 하나로 모아 다음 차례에 처리해
    // 화면이 크게 바뀌는 순간에도 브라우저가 멈추지 않게 한다.
    const pendingText = new Set();
    const pendingEls = [];
    let flushPlanned = false;
    function planFlush() {
      if (flushPlanned) return;
      flushPlanned = true;
      setTimeout(() => {
        flushPlanned = false;
        const texts = Array.from(pendingText);
        pendingText.clear();
        texts.forEach(paint);
        const els = pendingEls.splice(0, pendingEls.length);
        els.forEach(walk);
      }, 0);
    }
    observer = new MutationObserver((records) => {
      records.forEach((rec) => {
        if (rec.type === "characterData") { pendingText.add(rec.target); return; }
        rec.addedNodes.forEach((node) => {
          if (node.nodeType === 3) pendingText.add(node);
          else if (node.nodeType === 1) pendingEls.push(node);
        });
      });
      planFlush();
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function applyFaq() {
    if (!document.body) return;
    const items = document.querySelectorAll("[data-faq]");
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const entry = FAQ[item.getAttribute("data-faq")];
      if (!entry) continue;
      const q = item.querySelector(".faq__qt");
      const a = item.querySelector(".faq__a");
      if (!q || !a) continue;
      if (!item.__stelnoteKoFaq) item.__stelnoteKoFaq = { q: q.textContent, a: a.innerHTML };
      const ko = item.__stelnoteKoFaq;
      if (lang === "ko") {
        if (q.textContent !== ko.q) q.textContent = ko.q;
        if (a.innerHTML !== ko.a) a.innerHTML = ko.a;
        continue;
      }
      const tq = entry.q[lang] || entry.q.en;
      const ta = entry.a[lang] || entry.a.en;
      if (q.textContent !== tq) q.textContent = tq;
      if (a.innerHTML !== ta) a.innerHTML = ta;
    }
  }

  const FAV_LABEL = {
    ko: { base: "꾸미기 — 배경 효과 · 최애 상징색", one: (name) => "꾸미기 — 최애 상징색 " + name + " · 배경 효과" },
    en: { base: "Decorate — background & favorite color", one: (name) => "Decorate — favorite color " + name + " · background" },
    ja: { base: "きせかえ — 背景・推しカラー", one: (name) => "きせかえ — 推しカラー " + name + " · 背景" }
  };

  function favName() {
    let v = null;
    try { v = JSON.parse(localStorage.getItem("stellive-portal-fav") || "null"); } catch (e) {}
    if (!v || !v.id) return "";
    const data = window.PORTAL_DATA || {};
    const list = Array.isArray(data.members) ? data.members.slice() : [];
    if (data.founder) list.push(data.founder);
    const m = list.filter((x) => x && x.id === v.id)[0];
    return (m && (m.name || m.id)) || v.id;
  }

  // 언어를 바꾸면 브라우저 탭 제목도 같은 언어로 바꾼다. (라이브는 live.js가 방송 수를 붙여 다시 쓴다)
  const TITLES = {
    home: {
      ko: "스텔 노트 · StelNote — 스텔라이브 팬 노트",
      en: "StelNote — a STELLIVE fan note",
      ja: "ステルノート · StelNote — STELLIVEファンノート"
    },
    live: {
      ko: "라이브 · StelNote — 지금 스텔라이브 생방송",
      en: "Live · StelNote — STELLIVE streams now",
      ja: "ライブ · StelNote — 今、STELLIVE生配信"
    },
    records: {
      ko: "내 스텔라이브 기록 · StelNote",
      en: "My StelLive record · StelNote",
      ja: "マイSTELLIVE記録 · StelNote"
    },
    updates: {
      ko: "업데이트 기록 · StelNote — 스텔 노트가 자라온 기록",
      en: "Changelog · StelNote — how the note grew",
      ja: "更新履歴 · StelNote — ステルノートの歩み"
    }
  };

  function applyTitle() {
    const page = document.documentElement.getAttribute("data-page")
      || (document.documentElement.hasAttribute("data-records-page") ? "records" : "");
    const t = TITLES[page];
    if (t) document.title = t[lang] || t.ko;
  }

  function applyChrome() {
    document.documentElement.setAttribute("lang", lang === "ko" ? "ko" : lang);
    applyTitle();
    const label = FAV_LABEL[lang] || FAV_LABEL.ko;
    const name = favName();
    const text = name ? label.one(name) : label.base;
    const btn = document.getElementById("favBtn");
    if (btn) {
      btn.setAttribute("aria-label", text);
      btn.title = label.base;
    }
    const pop = document.getElementById("favPop");
    if (pop) pop.setAttribute("aria-label", label.base);
  }

  function paintPicker() {
    document.querySelectorAll("[data-lang]").forEach((b) => {
      const on = b.getAttribute("data-lang") === lang;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }

  function set(id, silent) {
    lang = normLang(id);
    try { localStorage.setItem(KEY, lang); } catch (e) {}
    applyChrome();
    applyFaq();
    walk(document.body);
    paintPicker();
    if (!silent) document.dispatchEvent(new CustomEvent("stelnote:lang", { detail: { lang: lang } }));
  }

  window.STELNOTE = window.STELNOTE || {};
  window.STELNOTE.i18n = {
    lang: () => lang,
    set: set,
    t: tr,
    favLabel: (name) => (name ? (FAV_LABEL[lang] || FAV_LABEL.ko).one(name) : (FAV_LABEL[lang] || FAV_LABEL.ko).base),
    list: LANGS.slice()
  };

  applyChrome();
  if (document.body) {
    walk(document.body);
    applyFaq();
    observe();
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      walk(document.body);
      applyFaq();
      observe();
    });
  }
  document.addEventListener("DOMContentLoaded", function () {
    applyChrome();
    applyFaq();
  });
  document.addEventListener("stelnote:lang", paintPicker);
  document.addEventListener("stelnote:fav", applyChrome);
})();

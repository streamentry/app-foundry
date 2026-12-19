// Translated App Store listings for Gridwell, part B, written natively on 2026-12-19 (not word for word) and checked
// against the English listing in store.config.js. Native-speaker review is still pending. The app UI is translated into
// these languages. Same limits as English: offline, no ads, no account, no tracking; no "best" or health claims.

/** Joins intro, bullets and closing into one description. */
function d(intro, bullets, closing) {
  return [intro, '', ...bullets.map((b) => `• ${b}`), '', closing].join('\n');
}

module.exports = {
  ja: {
    title: 'ナンプレ オフライン: Gridwell',
    subtitle: '毎日の問題、広告なし、通信不要',
    promoText: 'どこでも静かに楽しめる数独。毎日の新しい問題、4つのレベル、鉛筆メモ、元に戻す機能。広告なし、アカウント不要、通信不要です。',
    keywords: ['数独', 'パズル', '脳トレ', '論理', '数字', 'メモ', '初級', '上級', 'クラシック', '無料', 'ゲーム', '暇つぶし', '飛行機', '頭の体操'],
    releaseNotes:
      '• Gridwellが34言語に対応しました。VoiceOverのラベルも含まれます\n• 一時停止すると盤面が隠れ、タイマーも止まります\n• 前日の問題を終えていれば、日付が変わると新しいデイリー問題が開きます\n• 「ミスを表示」をオフにしても、行・列・ブロックで重複した数字には印が付きます\n• レベルの最速記録を更新すると「自己ベスト」の印が付きます\n• 大きな文字サイズでも、統計とヘッダーがきれいに収まります',
    description: d(
      'Gridwellは、あるべき姿の数独です。すっきりした盤面と鉛筆だけ。\n\nすべての問題は端末上で作られ、解がちょうど1つであることを確認済みです。推測ではなく、論理だけで解けます。毎朝、新しいデイリー問題が届き、機内モードでも遊べます。',
      [
        'デイリー問題に加え、初級・中級・上級・エキスパートの問題が無限に遊べます',
        '数字を入れると自動で消える鉛筆メモ',
        '元に戻す、消去、各数字の残り個数の表示',
        'ミスをその場で表示。オフにして純粋に解くこともできます',
        '盤面を隠す一時停止、アプリを離れると止まるタイマー、レベルごとの自己ベスト',
        '手を打った瞬間にゲームを自動保存',
        '34言語対応。ライト/ダーク表示、大きなタップ領域、VoiceOverラベルにも対応',
        '広告なし、アカウント不要、トラッキングなし、通信不要',
      ],
      '電車の中でも、飛行機でも、電波の届かない山小屋でも、続きからすぐ再開。Gridwellは無料です。',
    ),
  },
  ko: {
    title: '스도쿠 오프라인: Gridwell',
    subtitle: '매일 새 퍼즐, 광고 없음, 인터넷 없이',
    promoText: '어디서나 조용히 즐기는 스도쿠. 매일 새로운 퍼즐, 4가지 난이도, 연필 메모, 되돌리기. 광고도, 계정도, 인터넷도 필요 없습니다.',
    keywords: ['퍼즐', '두뇌', '논리', '숫자', '메모', '초급', '고급', '클래식', '무료', '게임', '비행기', '숫자퍼즐', '심심풀이'],
    releaseNotes:
      '• Gridwell이 34개 언어를 지원합니다. VoiceOver 레이블도 포함됩니다\n• 일시정지하면 격자가 가려지고 타이머가 멈춥니다\n• 어제 퍼즐을 끝냈다면 새로운 날에 새 오늘의 퍼즐이 열립니다\n• 실수 표시를 꺼도 행, 열, 블록에서 겹치는 숫자에는 표시가 붙습니다\n• 난이도별 최단 기록을 깨면 새 최고 기록 표시가 나타납니다\n• 큰 글자 크기에서도 통계와 머리글이 깔끔하게 보입니다',
    description: d(
      'Gridwell은 스도쿠다운 스도쿠입니다. 깔끔한 격자와 연필, 그것뿐입니다.\n\n모든 퍼즐은 휴대폰에서 만들어지고 해답이 정확히 하나인지 확인됩니다. 추측 없이 논리만으로 풀 수 있습니다. 매일 아침 새로운 오늘의 퍼즐이 기다리고, 비행기 모드에서도 열립니다.',
      [
        '오늘의 퍼즐, 그리고 쉬움, 보통, 어려움, 전문가 난이도의 끝없는 퍼즐',
        '숫자를 넣으면 저절로 지워지는 연필 메모',
        '되돌리기, 지우개, 숫자별 남은 개수 표시',
        '풀면서 실수를 표시하거나, 끄고 순수하게 풀 수 있습니다',
        '격자를 가리는 일시정지, 앱을 떠나면 멈추는 타이머, 난이도별 최고 기록',
        '한 수를 두는 순간 게임이 저장됩니다',
        '34개 언어, 라이트 및 다크 모드, 큰 터치 영역, VoiceOver 레이블 지원',
        '광고 없음, 계정 없음, 추적 없음, 인터넷 불필요',
      ],
      '기차에서도, 비행기에서도, 신호 없는 오두막에서도 하던 곳에서 바로 이어 하세요. Gridwell은 무료입니다.',
    ),
  },
  'zh-Hans': {
    title: '数独离线版: Gridwell',
    subtitle: '每日一题，无广告，无需联网',
    promoText: '随时随地安静地玩数独：每日新题、四种难度、铅笔标记和撤销。无广告，无需账号，无需联网。',
    keywords: ['益智', '逻辑', '数字', '烧脑', '标记', '简单', '困难', '专家', '经典', '免费', '游戏', '飞机', '休闲', '解谜'],
    releaseNotes:
      '• Gridwell 现已支持 34 种语言，包括 VoiceOver 标签\n• 暂停会隐藏棋盘并停止计时\n• 昨天的题目完成后，新的一天会开启新的每日一题\n• 关闭“显示错误”后，行、列或宫内重复的数字仍会被标出\n• 刷新某个难度的最快用时时，会显示“新纪录”标记\n• 大字体下，统计和页眉依然整齐',
    description: d(
      'Gridwell 是本来该有的数独：一张干净的棋盘，一支铅笔，别无其他。\n\n每道题都在你的手机上生成，并经过检验，保证只有唯一解，因此你可以靠逻辑推理，而不必猜测。每天早晨都有新的每日一题，即使在飞行模式下也能玩。',
      [
        '每日一题，另有无限的简单、中等、困难和专家级题目',
        '填入数字后会自动清除的铅笔标记',
        '撤销、擦除，并显示每个数字还剩几个',
        '边玩边显示错误，也可以关闭，纯粹靠自己解题',
        '暂停时隐藏棋盘，离开时计时自动停止，并记录每个难度的最佳用时',
        '每走一步，游戏立即保存',
        '支持 34 种语言，浅色与深色外观，大点击区域，以及 VoiceOver 标签',
        '无广告，无需账号，无跟踪，无需联网',
      ],
      '在火车上、飞机上、没有信号的山间小屋里，都能从上次的进度继续。Gridwell 免费。',
    ),
  },
  'zh-Hant': {
    title: '數獨離線版: Gridwell',
    subtitle: '每日一題，無廣告，免連網',
    promoText: '隨時隨地安靜地玩數獨：每日新題、四種難度、鉛筆筆記與復原。沒有廣告，不需帳號，不用上網。',
    keywords: ['益智', '邏輯', '數字', '燒腦', '筆記', '簡單', '困難', '專家', '經典', '免費', '遊戲', '飛機', '休閒', '解謎'],
    releaseNotes:
      '• Gridwell 現在支援 34 種語言，包括 VoiceOver 標籤\n• 暫停會隱藏棋盤並停止計時\n• 完成昨天的題目後，新的一天會開啟新的每日一題\n• 關閉「顯示錯誤」後，同一列、行或宮內重複的數字仍會標示\n• 刷新某個難度的最快時間時，會出現「新紀錄」標記\n• 在大字體下，統計與標題依然整齊',
    description: d(
      'Gridwell 是本來該有的數獨：一張乾淨的棋盤，一支鉛筆，別無其他。\n\n每道題都在你的手機上產生，並經過檢驗，確保只有唯一解，所以你可以靠邏輯推理，不必猜測。每天早上都有新的每日一題，即使在飛航模式下也能玩。',
      [
        '每日一題，另有無限的簡單、中等、困難與專家級題目',
        '填入數字後會自動清除的鉛筆筆記',
        '復原、擦除，並顯示每個數字還剩幾個',
        '邊玩邊顯示錯誤，也可以關閉，純粹靠自己解題',
        '暫停時隱藏棋盤，離開時計時自動停止，並記錄各難度的最佳時間',
        '每下一步，遊戲立即儲存',
        '支援 34 種語言，淺色與深色外觀，大型點按區域，以及 VoiceOver 標籤',
        '沒有廣告，不需帳號，不追蹤，不用上網',
      ],
      '在火車上、飛機上、沒有訊號的山中小屋裡，都能從上次的進度繼續。Gridwell 免費。',
    ),
  },
  tr: {
    title: 'Sudoku Çevrimdışı: Gridwell',
    subtitle: 'Günlük bulmaca, reklamsız',
    promoText: 'Her yerde çalışan sakin bir sudoku: her gün yeni bulmaca, dört seviye, kurşun kalem notları ve geri alma. Reklam yok, hesap yok, internet gerekmez.',
    keywords: ['zeka', 'mantık', 'sayı', 'not', 'kolay', 'zor', 'uzman', 'klasik', 'ücretsiz', 'oyun', 'uçak', 'rahatlama', 'internetsiz'],
    releaseNotes:
      '• Gridwell artık 34 dilde: VoiceOver etiketleri de dahil\n• Duraklatınca ızgara gizlenir ve süre durur\n• Dünün bulmacası bittiyse yeni gün yeni günlük bulmacayı açar\n• Hataları göster kapalıyken bile satır, sütun veya kutuda tekrar eden sayılar işaretlenir\n• Bir seviyedeki en hızlı süreni geçtiğinde Yeni rekor işareti çıkar\n• İstatistikler ve üst başlık büyük yazı boyutlarında düzenli kalır',
    description: d(
      'Gridwell olması gerektiği gibi sudoku: temiz bir ızgara, bir kurşun kalem ve başka hiçbir şey.\n\nHer bulmaca telefonunda üretilir ve tam olarak tek çözümü olduğu kontrol edilir; yani tahmin etmeden, yalnızca mantıkla çözersin. Her sabah yeni bir günlük bulmaca seni bekler, uçak modunda bile.',
      [
        'Günlük bulmaca ve sonsuz Kolay, Orta, Zor ve Uzman bulmacalar',
        'Bir sayı yerleştirince kendiliğinden silinen kurşun kalem notları',
        'Geri al, sil ve her sayıdan kaç tane kaldığını gösteren sayaç',
        'Hataları oynarken göster ya da tamamen kendi başına çözmek için kapat',
        'Izgarayı gizleyen duraklatma, uygulamadan çıkınca duran süre ve seviye başına en iyi süreler',
        'Oyunun, hamle yaptığın anda kaydedilir',
        '34 dilde; açık ve koyu görünüm, büyük dokunma alanları ve VoiceOver etiketleri ile',
        'Reklam yok, hesap yok, takip yok, internet gerekmez',
      ],
      'Trende, uçakta ya da çekmeyen bir dağ evinde kaldığın yerden devam et. Gridwell ücretsizdir.',
    ),
  },
  id: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Teka-teki harian, tanpa iklan',
    promoText: 'Sudoku yang tenang dan jalan di mana saja: teka-teki harian baru, empat level, catatan pensil, dan urungkan. Tanpa iklan, tanpa akun, tanpa internet.',
    keywords: ['logika', 'angka', 'otak', 'catatan', 'mudah', 'sulit', 'ahli', 'klasik', 'gratis', 'permainan', 'pesawat', 'santai'],
    releaseNotes:
      '• Gridwell kini tersedia dalam 34 bahasa, termasuk label VoiceOver\n• Jeda menyembunyikan kisi dan menghentikan waktu\n• Hari baru membuka teka-teki harian baru jika yang kemarin sudah selesai\n• Saat Tampilkan kesalahan mati, angka yang berulang di baris, kolom, atau kotak tetap ditandai\n• Tanda Rekor baru muncul saat kamu mengalahkan waktu tercepatmu di suatu level\n• Statistik dan header tetap rapi pada ukuran teks besar',
    description: d(
      'Gridwell adalah sudoku apa adanya: kisi yang bersih, sebatang pensil, dan tidak ada yang lain.\n\nSetiap teka-teki dibuat di ponselmu dan diperiksa agar hanya punya satu solusi, jadi kamu bisa menyelesaikannya dengan logika, bukan menebak. Teka-teki harian baru menunggu setiap pagi, bahkan dalam mode pesawat.',
      [
        'Teka-teki harian, ditambah teka-teki Mudah, Sedang, Sulit, dan Ahli tanpa batas',
        'Catatan pensil yang terhapus sendiri saat kamu menaruh angka',
        'Urungkan, hapus, dan hitungan sisa tiap angka',
        'Tampilkan kesalahan saat bermain, atau matikan untuk bermain murni',
        'Jeda yang menyembunyikan kisi, waktu yang berhenti saat kamu keluar, dan waktu terbaik per level',
        'Permainanmu tersimpan begitu kamu melangkah',
        'Dalam 34 bahasa, dengan tampilan terang dan gelap, area ketuk besar, dan label VoiceOver',
        'Tanpa iklan, tanpa akun, tanpa pelacakan, tanpa internet',
      ],
      'Lanjutkan dari tempat terakhir di kereta, di pesawat, atau di pondok tanpa sinyal. Gridwell gratis.',
    ),
  },
  vi: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Đố hằng ngày, không quảng cáo',
    promoText: 'Sudoku yên tĩnh chơi ở đâu cũng được: câu đố mới mỗi ngày, bốn cấp độ, ghi chú bút chì và hoàn tác. Không quảng cáo, không tài khoản, không cần internet.',
    keywords: ['logic', 'con số', 'trí tuệ', 'ghi chú', 'dễ', 'khó', 'chuyên gia', 'cổ điển', 'miễn phí', 'trò chơi', 'máy bay', 'thư giãn', 'giải đố'],
    releaseNotes:
      '• Gridwell nay có 34 ngôn ngữ, gồm cả nhãn VoiceOver\n• Tạm dừng sẽ ẩn bảng và dừng đồng hồ\n• Sang ngày mới, câu đố hằng ngày mới sẽ mở nếu bạn đã xong câu của hôm qua\n• Khi tắt Hiện lỗi, các số lặp trong hàng, cột hoặc ô vuông vẫn được đánh dấu\n• Dấu Kỷ lục mới xuất hiện khi bạn phá thời gian nhanh nhất ở một cấp độ\n• Thống kê và tiêu đề vẫn gọn gàng ở cỡ chữ lớn',
    description: d(
      'Gridwell là sudoku đúng nghĩa: một bảng sạch sẽ, một cây bút chì và không gì khác.\n\nMỗi câu đố được tạo ngay trên điện thoại của bạn và được kiểm tra để chỉ có đúng một lời giải, nên bạn giải bằng logic chứ không phải đoán mò. Mỗi sáng đều có câu đố hằng ngày mới, kể cả khi bật chế độ máy bay.',
      [
        'Câu đố hằng ngày, cùng vô số câu đố Dễ, Trung bình, Khó và Chuyên gia',
        'Ghi chú bút chì tự xóa khi bạn điền một số',
        'Hoàn tác, xóa, và bộ đếm còn lại bao nhiêu số của mỗi chữ số',
        'Hiện lỗi ngay khi chơi, hoặc tắt đi để tự mình giải trọn vẹn',
        'Tạm dừng ẩn bảng, đồng hồ dừng khi bạn rời đi, và thời gian tốt nhất theo từng cấp độ',
        'Ván chơi được lưu ngay khi bạn đi một nước',
        'Có 34 ngôn ngữ, giao diện sáng và tối, vùng chạm lớn và nhãn VoiceOver',
        'Không quảng cáo, không tài khoản, không theo dõi, không cần internet',
      ],
      'Chơi tiếp từ chỗ đang dở trên tàu, trên máy bay hay trong căn nhà gỗ không có sóng. Gridwell miễn phí.',
    ),
  },
  th: {
    title: 'ซูโดกุ ออฟไลน์: Gridwell',
    subtitle: 'โจทย์รายวัน ไร้โฆษณา ไร้เน็ต',
    promoText: 'ซูโดกุสงบๆ เล่นได้ทุกที่ มีโจทย์ใหม่ทุกวัน สี่ระดับ โน้ตดินสอ และย้อนกลับ ไม่มีโฆษณา ไม่ต้องมีบัญชี ไม่ต้องใช้อินเทอร์เน็ต',
    keywords: ['ปริศนา', 'ตรรกะ', 'ตัวเลข', 'สมอง', 'โน้ต', 'ง่าย', 'ยาก', 'ผู้เชี่ยวชาญ', 'คลาสสิก', 'ฟรี', 'เกม', 'เครื่องบิน', 'ผ่อนคลาย', 'เกมตัวเลข'],
    releaseNotes:
      '• Gridwell รองรับ 34 ภาษาแล้ว รวมถึงป้ายกำกับ VoiceOver\n• การหยุดชั่วคราวจะซ่อนตารางและหยุดเวลา\n• เมื่อขึ้นวันใหม่ จะเปิดโจทย์รายวันใหม่ หากโจทย์เมื่อวานเล่นจบแล้ว\n• แม้ปิดแสดงข้อผิดพลาด ตัวเลขที่ซ้ำในแถว คอลัมน์ หรือกล่อง ก็ยังถูกทำเครื่องหมายไว้\n• เครื่องหมายสถิติใหม่จะขึ้นเมื่อคุณทำเวลาเร็วที่สุดของระดับนั้นได้ดีขึ้น\n• สถิติและส่วนหัวยังเป็นระเบียบเมื่อใช้ตัวอักษรขนาดใหญ่',
    description: d(
      'Gridwell คือซูโดกุอย่างที่ควรเป็น ตารางสะอาดๆ ดินสอหนึ่งแท่ง และไม่มีอะไรอื่น\n\nทุกโจทย์สร้างบนโทรศัพท์ของคุณและตรวจแล้วว่ามีคำตอบเดียวเท่านั้น คุณจึงแก้ด้วยตรรกะ ไม่ต้องเดา ทุกเช้ามีโจทย์รายวันใหม่รออยู่ แม้ในโหมดเครื่องบิน',
      [
        'โจทย์รายวัน และโจทย์ระดับง่าย กลาง ยาก และผู้เชี่ยวชาญไม่จำกัด',
        'โน้ตดินสอที่ลบตัวเองเมื่อคุณใส่ตัวเลข',
        'ย้อนกลับ ลบ และตัวนับว่าแต่ละตัวเลขเหลืออีกกี่ตัว',
        'แสดงข้อผิดพลาดระหว่างเล่น หรือปิดเพื่อแก้โจทย์แบบเต็มๆ ด้วยตัวเอง',
        'การหยุดชั่วคราวที่ซ่อนตาราง เวลาที่หยุดเมื่อคุณออกจากแอป และเวลาที่ดีที่สุดแยกตามระดับ',
        'เกมของคุณถูกบันทึกทันทีที่คุณเดิน',
        'รองรับ 34 ภาษา โหมดสว่างและมืด พื้นที่แตะขนาดใหญ่ และป้ายกำกับ VoiceOver',
        'ไม่มีโฆษณา ไม่ต้องมีบัญชี ไม่ติดตาม ไม่ต้องใช้อินเทอร์เน็ต',
      ],
      'เล่นต่อจากที่ค้างไว้บนรถไฟ บนเครื่องบิน หรือในกระท่อมที่ไม่มีสัญญาณ Gridwell ใช้ฟรี',
    ),
  },
  ms: {
    title: 'Sudoku Luar Talian: Gridwell',
    subtitle: 'Teka-teki harian, tanpa iklan',
    promoText: 'Sudoku tenang yang berfungsi di mana-mana: teka-teki harian baharu, empat tahap, nota pensel dan buat asal. Tiada iklan, tiada akaun, tiada internet diperlukan.',
    keywords: ['logik', 'nombor', 'otak', 'nota', 'mudah', 'sukar', 'pakar', 'klasik', 'percuma', 'permainan', 'kapal terbang', 'santai'],
    releaseNotes:
      '• Gridwell kini dalam 34 bahasa, termasuk label VoiceOver\n• Jeda menyembunyikan grid dan menghentikan jam\n• Hari baharu membuka teka-teki harian baharu jika yang semalam sudah selesai\n• Apabila Tunjuk kesilapan dimatikan, nombor yang berulang dalam baris, lajur atau kotak masih ditanda\n• Tanda Rekod baharu muncul apabila anda mengatasi masa terpantas anda bagi sesuatu tahap\n• Statistik dan pengepala kekal kemas pada saiz teks besar',
    description: d(
      'Gridwell ialah sudoku sebagaimana yang sepatutnya: grid yang bersih, sebatang pensel dan tiada yang lain.\n\nSetiap teka-teki dibuat pada telefon anda dan disemak supaya hanya ada satu penyelesaian, jadi anda menyelesaikannya dengan logik, bukan meneka. Teka-teki harian baharu menanti setiap pagi, malah dalam mod pesawat.',
      [
        'Teka-teki harian, serta teka-teki Mudah, Sederhana, Sukar dan Pakar tanpa had',
        'Nota pensel yang terpadam sendiri apabila anda meletakkan nombor',
        'Buat asal, padam, dan kiraan baki setiap nombor',
        'Tunjuk kesilapan semasa bermain, atau matikan untuk penyelesaian tulen',
        'Jeda yang menyembunyikan grid, pemasa yang berhenti apabila anda keluar, dan masa terbaik bagi setiap tahap',
        'Permainan anda disimpan sebaik sahaja anda membuat langkah',
        'Dalam 34 bahasa, dengan paparan cerah dan gelap, kawasan ketik yang besar dan label VoiceOver',
        'Tiada iklan, tiada akaun, tiada penjejakan, tiada internet diperlukan',
      ],
      'Sambung dari tempat anda berhenti di dalam kereta api, di dalam kapal terbang atau di pondok tanpa isyarat. Gridwell percuma.',
    ),
  },
  cs: {
    title: 'Sudoku offline: Gridwell',
    subtitle: 'Denní hádanka, bez reklam',
    promoText: 'Klidné sudoku, které funguje všude: nová denní hádanka, čtyři úrovně, tužkové poznámky a krok zpět. Bez reklam, bez účtu, bez internetu.',
    keywords: ['logika', 'čísla', 'mozek', 'poznámky', 'lehké', 'těžké', 'expert', 'klasika', 'zdarma', 'hra', 'letadlo', 'relax'],
    releaseNotes:
      '• Gridwell mluví vaším jazykem: 34 jazyků včetně popisků pro VoiceOver\n• Pauza skryje mřížku a zastaví čas\n• Nový den otevře novou denní hádanku, pokud je ta včerejší dokončená\n• Při vypnutém Zobrazení chyb se čísla opakující se v řádku, sloupci nebo bloku stále označí\n• Když překonáte svůj nejlepší čas v dané úrovni, objeví se značka Nový rekord\n• Statistiky a záhlaví zůstávají přehledné i při velkém písmu',
    description: d(
      'Gridwell je sudoku tak, jak má být: čistá mřížka, tužka a nic jiného.\n\nKaždá hádanka vzniká ve vašem telefonu a je ověřená, že má právě jedno řešení, takže ji vyřešíte logikou, ne hádáním. Každé ráno čeká nová denní hádanka, i v režimu letadla.',
      [
        'Denní hádanka a nekonečně mnoho hádanek úrovní Lehká, Střední, Těžká a Expert',
        'Tužkové poznámky, které se samy smažou, když vložíte číslo',
        'Krok zpět, guma a počítadlo, kolik kterých čísel ještě zbývá',
        'Zobrazení chyb za chodu, nebo je vypněte pro čisté řešení',
        'Pauza, která skryje mřížku, čas, který se zastaví po odchodu z aplikace, a nejlepší časy pro každou úroveň',
        'Hra se uloží ve chvíli, kdy udělíte tah',
        'Ve 34 jazycích, se světlým a tmavým vzhledem, velkými dotykovými plochami a popisky pro VoiceOver',
        'Bez reklam, bez účtu, bez sledování a bez internetu',
      ],
      'Pokračujte tam, kde jste skončili, ve vlaku, v letadle nebo na chatě bez signálu. Gridwell je zdarma.',
    ),
  },
  sk: {
    title: 'Sudoku offline: Gridwell',
    subtitle: 'Denná hádanka, bez reklám',
    promoText: 'Pokojné sudoku, ktoré funguje všade: nová denná hádanka, štyri úrovne, ceruzkové poznámky a krok späť. Bez reklám, bez účtu, bez internetu.',
    keywords: ['logika', 'čísla', 'mozog', 'poznámky', 'ľahké', 'ťažké', 'expert', 'klasika', 'zadarmo', 'hra', 'lietadlo', 'relax'],
    releaseNotes:
      '• Gridwell hovorí vaším jazykom: 34 jazykov vrátane popisov pre VoiceOver\n• Pauza skryje mriežku a zastaví čas\n• Nový deň otvorí novú dennú hádanku, ak je tá včerajšia dokončená\n• Pri vypnutom Zobrazení chýb sa čísla opakujúce sa v riadku, stĺpci alebo bloku stále označia\n• Keď prekonáte svoj najlepší čas v danej úrovni, zobrazí sa značka Nový rekord\n• Štatistiky a hlavička zostávajú prehľadné aj pri veľkom písme',
    description: d(
      'Gridwell je sudoku tak, ako má byť: čistá mriežka, ceruzka a nič iné.\n\nKaždá hádanka vzniká vo vašom telefóne a je overená, že má presne jedno riešenie, takže ju vyriešite logikou, nie hádaním. Každé ráno čaká nová denná hádanka, aj v režime lietadla.',
      [
        'Denná hádanka a nekonečne veľa hádaniek úrovní Ľahká, Stredná, Ťažká a Expert',
        'Ceruzkové poznámky, ktoré sa samy zmažú, keď vložíte číslo',
        'Krok späť, guma a počítadlo, koľko ktorých čísel ešte zostáva',
        'Zobrazenie chýb za pochodu, alebo ho vypnite pre čisté riešenie',
        'Pauza, ktorá skryje mriežku, čas, ktorý sa zastaví po odchode z aplikácie, a najlepšie časy pre každú úroveň',
        'Hra sa uloží v okamihu, keď urobíte ťah',
        'V 34 jazykoch, so svetlým a tmavým vzhľadom, veľkými dotykovými plochami a popismi pre VoiceOver',
        'Bez reklám, bez účtu, bez sledovania a bez internetu',
      ],
      'Pokračujte tam, kde ste skončili, vo vlaku, v lietadle alebo na chate bez signálu. Gridwell je zadarmo.',
    ),
  },
  hu: {
    title: 'Sudoku offline: Gridwell',
    subtitle: 'Napi feladvány, reklámmentes',
    promoText: 'Nyugodt sudoku, ami bárhol működik: új napi feladvány, négy szint, ceruzás jegyzetek és visszavonás. Nincs reklám, nincs fiók, nem kell internet.',
    keywords: ['logika', 'számok', 'agy', 'jegyzet', 'könnyű', 'nehéz', 'profi', 'klasszikus', 'ingyenes', 'játék', 'repülő', 'kikapcsolódás'],
    releaseNotes:
      '• A Gridwell most már 34 nyelven szól, a VoiceOver-címkékkel együtt\n• A szünet elrejti a rácsot, és megállítja az órát\n• Új nap új napi feladványt nyit, ha a tegnapit befejezted\n• Kikapcsolt Hibák mutatása mellett is jelölve lesznek a sorban, oszlopban vagy blokkban ismétlődő számok\n• Új rekord jelzés mutatja, ha megdöntöd a leggyorsabb idődet egy szinten\n• A statisztika és a fejléc nagy betűméretnél is rendezett marad',
    description: d(
      'A Gridwell olyan sudoku, amilyennek lennie kell: tiszta rács, egy ceruza, és semmi más.\n\nMinden feladvány a telefonodon készül, és ellenőrzött, hogy pontosan egy megoldása van, így logikával oldhatod meg, találgatás nélkül. Minden reggel új napi feladvány vár, még repülő üzemmódban is.',
      [
        'Napi feladvány, emellett végtelen Könnyű, Közepes, Nehéz és Profi feladvány',
        'Ceruzás jegyzetek, amelyek maguktól törlődnek, ha számot írsz be',
        'Visszavonás, törlés, és számláló arról, hogy melyik számból hány maradt',
        'Hibák mutatása játék közben, vagy kikapcsolva a tiszta megoldásért',
        'Szünet, amely elrejti a rácsot, óra, amely megáll, ha kilépsz, és legjobb idők szintenként',
        'A játékod elmentődik, mihelyt lépsz',
        '34 nyelven, világos és sötét megjelenéssel, nagy érintési felületekkel és VoiceOver-címkékkel',
        'Nincs reklám, nincs fiók, nincs követés, nem kell internet',
      ],
      'Folytasd ott, ahol abbahagytad, vonaton, repülőn vagy térerő nélküli faházban. A Gridwell ingyenes.',
    ),
  },
  uk: {
    title: 'Судоку офлайн: Gridwell',
    subtitle: 'Щоденна задача, без реклами',
    promoText: 'Спокійне судоку, що працює де завгодно: нова щоденна задача, чотири рівні, олівцеві нотатки та скасування. Без реклами, без облікового запису, без інтернету.',
    keywords: ['логіка', 'числа', 'мозок', 'нотатки', 'легкий', 'складний', 'експерт', 'класика', 'безкоштовно', 'гра', 'літак', 'релакс', 'головоломка'],
    releaseNotes:
      '• Gridwell тепер 34 мовами, зокрема з підписами для VoiceOver\n• Пауза ховає сітку й зупиняє таймер\n• Новий день відкриває нову щоденну задачу, якщо вчорашню завершено\n• Коли Показ помилок вимкнено, числа, що повторюються в рядку, стовпці чи блоці, усе одно позначаються\n• Позначка Новий рекорд з’являється, коли ви побили свій найшвидший час на рівні\n• Статистика й заголовок залишаються охайними за великого розміру тексту',
    description: d(
      'Gridwell — це судоку таким, яким воно має бути: чиста сітка, олівець і більше нічого.\n\nКожна задача створюється на вашому телефоні та перевіряється на те, що має рівно один розв’язок, тож ви розв’язуєте її логікою, а не навмання. Щоранку на вас чекає нова щоденна задача, навіть у режимі польоту.',
      [
        'Щоденна задача й безмежно багато задач рівнів Легкий, Середній, Складний та Експерт',
        'Олівцеві нотатки, що стираються самі, коли ви ставите число',
        'Скасування, гумка та лічильник, скількох чисел кожного виду ще лишилося',
        'Показ помилок під час гри, або вимкніть його для чистого розв’язання',
        'Пауза, що ховає сітку, таймер, який зупиняється, коли ви виходите, і найкращий час для кожного рівня',
        'Гру збережено в ту мить, коли ви робите хід',
        '34 мовами, зі світлим і темним виглядом, великими областями дотику та підписами для VoiceOver',
        'Без реклами, без облікового запису, без стеження, без інтернету',
      ],
      'Продовжуйте з того місця, де зупинилися, у поїзді, в літаку чи в хатині без зв’язку. Gridwell безкоштовний.',
    ),
  },
  ru: {
    title: 'Судоку офлайн: Gridwell',
    subtitle: 'Задача дня, без рекламы',
    promoText: 'Спокойное судоку, которое работает везде: новая задача дня, четыре уровня, карандашные пометки и отмена. Без рекламы, без аккаунта, без интернета.',
    keywords: ['логика', 'числа', 'мозг', 'заметки', 'лёгкий', 'сложный', 'эксперт', 'классика', 'бесплатно', 'игра', 'самолёт', 'релакс', 'головоломка'],
    releaseNotes:
      '• Gridwell теперь на 34 языках, включая подписи для VoiceOver\n• Пауза скрывает сетку и останавливает таймер\n• Наступил новый день, а вчерашняя задача решена: открывается новая задача дня\n• При выключенном показе ошибок числа, повторяющиеся в строке, столбце или блоке, всё равно помечаются\n• Отметка «Новый рекорд» появляется, когда вы улучшаете своё лучшее время на уровне\n• Статистика и заголовок остаются аккуратными при крупном шрифте',
    description: d(
      'Gridwell — это судоку таким, каким оно должно быть: чистая сетка, карандаш и ничего лишнего.\n\nКаждая задача создаётся на вашем телефоне и проверяется на единственность решения, поэтому её можно решить логикой, а не наугад. Каждое утро вас ждёт новая задача дня, даже в режиме полёта.',
      [
        'Задача дня и бесконечные задачи уровней «Лёгкий», «Средний», «Сложный» и «Эксперт»',
        'Карандашные пометки, которые стираются сами, когда вы ставите число',
        'Отмена, ластик и счётчик: сколько цифр каждого вида осталось',
        'Показ ошибок по ходу игры или отключите его для чистого решения',
        'Пауза, скрывающая сетку, таймер, который останавливается, когда вы выходите, и лучшее время по каждому уровню',
        'Игра сохраняется в тот момент, когда вы делаете ход',
        '34 языка, светлая и тёмная темы, крупные области нажатия и подписи для VoiceOver',
        'Без рекламы, без аккаунта, без слежки, без интернета',
      ],
      'Продолжайте с того места, где остановились, в поезде, в самолёте или в избушке без связи. Gridwell бесплатен.',
    ),
  },
  el: {
    title: 'Sudoku Offline: Gridwell',
    subtitle: 'Παζλ ημέρας, χωρίς διαφημίσεις',
    promoText: 'Ένα ήρεμο sudoku που παίζει παντού: νέο καθημερινό παζλ, τέσσερα επίπεδα, σημειώσεις με μολύβι και αναίρεση. Χωρίς διαφημίσεις, λογαριασμό και ίντερνετ.',
    keywords: ['λογική', 'αριθμοί', 'μυαλό', 'σημειώσεις', 'εύκολο', 'δύσκολο', 'ειδικός', 'κλασικό', 'δωρεάν', 'παιχνίδι', 'αεροπλάνο', 'χαλάρωση'],
    releaseNotes:
      '• Το Gridwell μιλά τη γλώσσα σου: 34 γλώσσες, με ετικέτες VoiceOver\n• Η παύση κρύβει το πλέγμα και σταματά το χρονόμετρο\n• Μια νέα μέρα ανοίγει το νέο καθημερινό παζλ, αν έχεις τελειώσει το χθεσινό\n• Με απενεργοποιημένη την Εμφάνιση λαθών, οι αριθμοί που επαναλαμβάνονται σε γραμμή, στήλη ή περιοχή σημειώνονται ακόμη\n• Η ένδειξη Νέο ρεκόρ εμφανίζεται όταν βελτιώνεις τον γρηγορότερο χρόνο σου σε ένα επίπεδο\n• Τα στατιστικά και η κεφαλίδα μένουν τακτοποιημένα με μεγάλα γράμματα',
    description: d(
      'Το Gridwell είναι το sudoku όπως πρέπει να είναι: ένα καθαρό πλέγμα, ένα μολύβι και τίποτε άλλο.\n\nΚάθε παζλ φτιάχνεται στο τηλέφωνό σου και ελέγχεται ώστε να έχει ακριβώς μία λύση, οπότε το λύνεις με λογική και όχι με μαντεψιές. Κάθε πρωί σε περιμένει νέο καθημερινό παζλ, ακόμη και σε λειτουργία πτήσης.',
      [
        'Καθημερινό παζλ και ατελείωτα παζλ επιπέδων Εύκολο, Μεσαίο, Δύσκολο και Ειδικός',
        'Σημειώσεις με μολύβι που σβήνουν μόνες τους όταν βάζεις έναν αριθμό',
        'Αναίρεση, σβήσιμο και μετρητής για το πόσα από κάθε αριθμό απομένουν',
        'Εμφάνιση λαθών την ώρα του παιχνιδιού ή απενεργοποίησή της για καθαρή λύση',
        'Παύση που κρύβει το πλέγμα, χρονόμετρο που σταματά όταν φεύγεις και καλύτεροι χρόνοι ανά επίπεδο',
        'Το παιχνίδι σου αποθηκεύεται τη στιγμή που κάνεις κίνηση',
        'Σε 34 γλώσσες, με φωτεινή και σκούρα εμφάνιση, μεγάλες περιοχές αφής και ετικέτες VoiceOver',
        'Χωρίς διαφημίσεις, λογαριασμό, παρακολούθηση και ίντερνετ',
      ],
      'Συνέχισε από εκεί που σταμάτησες, στο τρένο, στο αεροπλάνο ή σε ένα καταφύγιο χωρίς σήμα. Το Gridwell είναι δωρεάν.',
    ),
  },
  he: {
    title: 'סודוקו אופליין: Gridwell',
    subtitle: 'חידה יומית, בלי פרסומות',
    promoText: 'סודוקו רגוע שעובד בכל מקום: חידה יומית חדשה, ארבע רמות, הערות בעיפרון וביטול. בלי פרסומות, בלי חשבון ובלי אינטרנט.',
    keywords: ['היגיון', 'מספרים', 'מוח', 'הערות', 'קל', 'קשה', 'מומחה', 'קלאסי', 'חינם', 'משחק', 'מטוס', 'הרגעה', 'בלי אינטרנט', 'פאזל'],
    releaseNotes:
      '• Gridwell מדבר בשפה שלך: 34 שפות, כולל תוויות VoiceOver\n• השהיה מסתירה את הלוח ועוצרת את השעון\n• יום חדש פותח את החידה היומית החדשה אם סיימת את זו של אתמול\n• כשהצגת טעויות כבויה, מספרים החוזרים בשורה, בעמודה או בריבוע עדיין מסומנים\n• סימן שיא חדש מופיע כשאתה משפר את הזמן המהיר ביותר שלך ברמה\n• הסטטיסטיקה והכותרת נשארות מסודרות גם בגודל טקסט גדול',
    description: d(
      'Gridwell הוא סודוקו כמו שצריך: לוח נקי, עיפרון ותו לא.\n\nכל חידה נוצרת בטלפון שלך ונבדקת כך שיהיה לה פתרון אחד בלבד, אז אפשר לפתור בהיגיון ולא בניחושים. בכל בוקר מחכה חידה יומית חדשה, גם במצב טיסה.',
      [
        'חידה יומית, ובנוסף חידות אינסופיות ברמות קל, בינוני, קשה ומומחה',
        'הערות בעיפרון שנמחקות מעצמן כשמציבים מספר',
        'ביטול, מחיקה, וספירה של כמה מכל מספר נותרו',
        'הצגת טעויות תוך כדי משחק, או כיבוי שלה לפתרון טהור',
        'השהיה שמסתירה את הלוח, שעון שנעצר כשיוצאים, וזמנים הטובים ביותר לכל רמה',
        'המשחק נשמר ברגע שעושים מהלך',
        'ב-34 שפות, עם מראה בהיר וכהה, אזורי מגע גדולים ותוויות VoiceOver',
        'בלי פרסומות, בלי חשבון, בלי מעקב ובלי אינטרנט',
      ],
      'המשיכו מאיפה שהפסקתם ברכבת, במטוס או בבקתה בלי קליטה. Gridwell חינמי.',
    ),
  },
  'ar-SA': {
    title: 'سودوكو بلا إنترنت: Gridwell',
    subtitle: 'لغز يومي، بلا إعلانات',
    promoText: 'سودوكو هادئ يعمل في كل مكان: لغز يومي جديد وأربعة مستويات وملاحظات بالقلم الرصاص وتراجع. بلا إعلانات ولا حساب ولا حاجة إلى الإنترنت.',
    keywords: ['منطق', 'أرقام', 'ذكاء', 'ملاحظات', 'سهل', 'صعب', 'خبير', 'كلاسيكي', 'مجاني', 'لعبة', 'طائرة', 'استرخاء', 'ألغاز', 'تحدي'],
    releaseNotes:
      '• أصبح Gridwell بلغتك: 34 لغة، مع تسميات VoiceOver\n• يؤدي الإيقاف المؤقت إلى إخفاء الشبكة وإيقاف المؤقّت\n• يفتح اليوم الجديد اللغز اليومي الجديد إذا أنهيت لغز الأمس\n• عند إيقاف إظهار الأخطاء، تبقى الأرقام المتكررة في الصف أو العمود أو المربع معلَّمة\n• تظهر علامة رقم قياسي جديد عندما تتفوق على أسرع وقت لك في مستوى ما\n• تبقى الإحصاءات والترويسة مرتبة مع أحجام الخط الكبيرة',
    description: d(
      'Gridwell هو السودوكو كما يجب أن يكون: شبكة نظيفة وقلم رصاص ولا شيء غير ذلك.\n\nيُنشأ كل لغز على هاتفك ويُتحقق من أن له حلًّا واحدًا فقط، فتحلّه بالمنطق لا بالتخمين. ينتظرك لغز يومي جديد كل صباح، حتى في وضع الطيران.',
      [
        'لغز يومي، إضافةً إلى ألغاز لا تنتهي بمستويات سهل ومتوسط وصعب وخبير',
        'ملاحظات بالقلم الرصاص تُمحى تلقائيًا عند وضع رقم',
        'تراجع وممحاة وعدّاد يبيّن كم بقي من كل رقم',
        'إظهار الأخطاء أثناء اللعب، أو إيقافه لحلّ خالص',
        'إيقاف مؤقت يخفي الشبكة، ومؤقّت يتوقف عند مغادرتك، وأفضل الأوقات لكل مستوى',
        'تُحفظ لعبتك لحظة قيامك بأي حركة',
        'بـ 34 لغة، بمظهر فاتح وداكن، ومساحات لمس كبيرة، وتسميات VoiceOver',
        'بلا إعلانات، ولا حساب، ولا تتبّع، ولا حاجة إلى الإنترنت',
      ],
      'تابع من حيث توقفت في القطار أو في الطائرة أو في كوخ بلا إشارة. Gridwell مجاني.',
    ),
  },
  hi: {
    title: 'सुडोकू ऑफ़लाइन: Gridwell',
    subtitle: 'रोज़ नई पहेली, विज्ञापन नहीं',
    promoText: 'हर जगह चलने वाला शांत सुडोकू: रोज़ नई पहेली, चार स्तर, पेंसिल नोट्स और पूर्ववत। न विज्ञापन, न अकाउंट, न इंटरनेट की ज़रूरत।',
    keywords: ['तर्क', 'अंक', 'दिमाग', 'नोट्स', 'आसान', 'कठिन', 'एक्सपर्ट', 'क्लासिक', 'मुफ़्त', 'गेम', 'हवाई जहाज़', 'आराम', 'बिना इंटरनेट', 'पज़ल'],
    releaseNotes:
      '• Gridwell अब आपकी भाषा में: 34 भाषाएँ, VoiceOver लेबल सहित\n• रोकने पर ग्रिड छिप जाता है और घड़ी थम जाती है\n• कल की पहेली पूरी होने पर नया दिन नई रोज़ की पहेली खोलता है\n• गलतियाँ दिखाएँ बंद होने पर भी पंक्ति, स्तंभ या बॉक्स में दोहराए अंकों पर निशान लगता है\n• किसी स्तर में अपना सबसे तेज़ समय तोड़ने पर नया रिकॉर्ड का निशान दिखता है\n• बड़े टेक्स्ट साइज़ पर भी आँकड़े और हेडर सुव्यवस्थित रहते हैं',
    description: d(
      'Gridwell वैसा सुडोकू है जैसा उसे होना चाहिए: साफ़ ग्रिड, एक पेंसिल और बस।\n\nहर पहेली आपके फ़ोन पर बनती है और जाँची जाती है कि उसका ठीक एक ही हल हो, इसलिए आप अंदाज़े से नहीं, तर्क से हल करते हैं। हर सुबह एक नई रोज़ की पहेली इंतज़ार करती है, एयरप्लेन मोड में भी।',
      [
        'रोज़ की पहेली, साथ में आसान, मध्यम, कठिन और एक्सपर्ट स्तर की अनगिनत पहेलियाँ',
        'पेंसिल नोट्स जो अंक भरते ही अपने आप मिट जाते हैं',
        'पूर्ववत, मिटाएँ, और हर अंक कितनी बार बचा है उसकी गिनती',
        'खेलते समय गलतियाँ दिखाएँ, या शुद्ध हल के लिए इसे बंद करें',
        'ग्रिड छिपाने वाला विराम, ऐप छोड़ने पर रुकने वाला टाइमर, और हर स्तर का सर्वश्रेष्ठ समय',
        'चाल चलते ही आपका खेल सहेज लिया जाता है',
        '34 भाषाओं में, लाइट और डार्क रूप, बड़े टैप क्षेत्र और VoiceOver लेबल के साथ',
        'न विज्ञापन, न अकाउंट, न ट्रैकिंग, न इंटरनेट की ज़रूरत',
      ],
      'ट्रेन में, हवाई जहाज़ में या बिना सिग्नल वाली कुटिया में, जहाँ छोड़ा था वहीं से शुरू करें। Gridwell मुफ़्त है।',
    ),
  },
  hr: {
    title: 'Sudoku offline: Gridwell',
    subtitle: 'Dnevna zagonetka, bez oglasa',
    promoText: 'Mirni sudoku koji radi svugdje: nova dnevna zagonetka, četiri razine, bilješke olovkom i poništavanje. Bez oglasa, bez računa, bez interneta.',
    keywords: ['logika', 'brojevi', 'mozak', 'bilješke', 'lako', 'teško', 'stručnjak', 'klasika', 'besplatno', 'igra', 'zrakoplov', 'opuštanje'],
    releaseNotes:
      '• Gridwell govori vaš jezik: 34 jezika, uključujući oznake za VoiceOver\n• Pauza skriva mrežu i zaustavlja sat\n• Novi dan otvara novu dnevnu zagonetku ako je jučerašnja završena\n• Kad je Prikaz pogrešaka isključen, brojevi koji se ponavljaju u retku, stupcu ili bloku i dalje su označeni\n• Oznaka Novi rekord pojavi se kad pobijedite svoje najbrže vrijeme na nekoj razini\n• Statistika i zaglavlje ostaju uredni i pri velikoj veličini teksta',
    description: d(
      'Gridwell je sudoku kakav treba biti: čista mreža, olovka i ništa drugo.\n\nSvaka zagonetka nastaje na vašem telefonu i provjerena je da ima točno jedno rješenje, pa je rješavate logikom, a ne nagađanjem. Svako jutro čeka nova dnevna zagonetka, čak i u načinu rada u zrakoplovu.',
      [
        'Dnevna zagonetka te beskonačno mnogo zagonetki razina Lako, Srednje, Teško i Stručnjak',
        'Bilješke olovkom koje se same brišu kad upišete broj',
        'Poništavanje, brisanje i brojač koliko je kojeg broja ostalo',
        'Prikaz pogrešaka tijekom igre ili ga isključite za čisto rješavanje',
        'Pauza koja skriva mrežu, sat koji staje kad izađete i najbolja vremena po razini',
        'Igra se sprema čim odigrate potez',
        'Na 34 jezika, sa svijetlim i tamnim izgledom, velikim površinama za dodir i oznakama za VoiceOver',
        'Bez oglasa, bez računa, bez praćenja i bez interneta',
      ],
      'Nastavite gdje ste stali, u vlaku, u zrakoplovu ili u kolibi bez signala. Gridwell je besplatan.',
    ),
  },
};

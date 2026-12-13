import type { DrawQuestionDef } from './drawQuestions';

export const DRAW_BANK_5: DrawQuestionDef[] = [
  {
    id: 'q101_sunflower_fan',
    opts: ['Hoa hướng dương', 'Quạt máy để bàn', 'Bánh xe màu sắc', 'Cái đồng hồ hoa'],
    ok: 1,
    lure: [0],
    why: 'Cụm cánh tròn vàng xòe quanh tâm nâu ở giữa tưởng bông hoa hướng dương rực rỡ, nhưng bọc lồng lưới thép và gắn chân đế có nút bấm thì là Quạt máy!',
    quip: 'Hoa hướng dương này thổi gió mát rượi giữa trưa nắng!',
    stages: [
      {
        cam: [62, 22, 116, 94],
        art: [
          '<ellipse cx="120" cy="46" rx="10" ry="20" fill="url(#gYe)"/>',
          '<ellipse cx="120" cy="92" rx="10" ry="20" fill="url(#gYe)"/>',
          '<ellipse cx="97" cy="69" rx="20" ry="10" fill="url(#gYe)"/>',
          '<ellipse cx="143" cy="69" rx="20" ry="10" fill="url(#gYe)"/>',
          '<circle cx="120" cy="69" r="10" fill="url(#gBr)"/>',
        ],
        z: [1, 1, 1, 1, 3],
      },
      {
        cam: [44, 14, 152, 114],
        art: [
          '<circle cx="120" cy="69" r="42" fill="none"/>',
          '<path d="M90 39 L150 99 M150 39 L90 99 M120 27 L120 111 M78 69 L162 69" fill="none"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<rect x="114" y="111" width="12" height="22" fill="url(#gBl)"/>',
          '<ellipse cx="120" cy="138" rx="34" ry="8" fill="url(#gBl)"/>',
        ],
        z: [0, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="108" cy="138" r="2.5" fill="url(#gWh)"/><circle cx="120" cy="138" r="2.5" fill="url(#gRd)"/><circle cx="132" cy="138" r="2.5" fill="url(#gWh)"/>',
          '<path d="M52 54 Q66 46 74 58 M48 76 Q64 70 72 82 M166 56 Q180 48 188 60" fill="none"/>',
        ],
        z: [3, 4],
      },
    ],
  },
  {
    id: 'q102_sugarapple_beehive',
    opts: ['Trái mãng cầu (na)', 'Tổ ong mật trên cây', 'Trái sầu riêng non', 'Cái đèn lồng vàng'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối bầu xanh vàng chia nhiều múi tròn phồng rộp nhìn y hệt trái na dai chín tới, nhưng có lỗ tối chính giữa kèm bầy ong bay vo ve thì là Tổ ong mật!',
    quip: 'Đừng thò tay hái trái na này kẻo sưng vù cả mặt luôn!',
    stages: [
      {
        cam: [64, 34, 112, 92],
        art: [
          '<ellipse cx="120" cy="82" rx="36" ry="42" fill="url(#gYe)"/>',
          '<path d="M90 66 Q120 74 150 66 M84 86 Q120 94 156 86 M92 106 Q120 114 148 106" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 20, 152, 118],
        art: [
          '<ellipse cx="120" cy="96" rx="9" ry="12" fill="url(#gDk)"/>',
        ],
        z: [3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<path d="M56 36 L184 36" fill="none"/>',
          '<path d="M114 36 L114 42 M126 36 L126 42" fill="none"/>',
          '<ellipse cx="120" cy="124" rx="5" ry="7" fill="url(#gOr)"/>',
        ],
        z: [0, 0, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<ellipse cx="72" cy="64" rx="7" ry="5" fill="url(#gYe)"/><ellipse cx="172" cy="72" rx="7" ry="5" fill="url(#gYe)"/><ellipse cx="164" cy="108" rx="7" ry="5" fill="url(#gYe)"/>',
          '<ellipse cx="72" cy="57" rx="4" ry="3" fill="url(#gWh)"/><ellipse cx="172" cy="65" rx="4" ry="3" fill="url(#gWh)"/>',
        ],
        z: [4, 5],
      },
    ],
  },
  {
    id: 'q103_potato_seal',
    opts: ['Củ khoai tây', 'Con hải cẩu mũm mĩm', 'Hòn đá cuội', 'Bánh mì ổ'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân tròn múp màu xám nâu trơn láng giống hệt củ khoai tây tròn trịa, nhưng thêm ria mép, mũi đen, vây vỗ và tảng băng trôi thì là Chú hải cẩu!',
    quip: 'Củ khoai tây này biết vỗ tay giữ thăng bằng quả bóng trên mũi luôn!',
    stages: [
      {
        cam: [54, 42, 132, 86],
        art: [
          '<path d="M68 96 C68 62 110 56 146 68 C172 78 182 98 176 112 C160 122 86 122 68 96 Z" fill="url(#gGr)"/>',
        ],
        z: [1],
      },
      {
        cam: [38, 28, 164, 108],
        art: [
          '<circle cx="88" cy="78" r="4" fill="url(#gDk)"/><circle cx="106" cy="78" r="4" fill="url(#gDk)"/>',
          '<ellipse cx="96" cy="88" rx="6" ry="4" fill="url(#gDk)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [20, 14, 200, 134],
        art: [
          '<path d="M84 90 L70 86 M84 94 L70 96 M108 90 L122 86 M108 94 L122 96" fill="none"/>',
          '<path d="M126 102 C140 102 146 116 130 118 Z" fill="url(#gGr)"/>',
          '<polygon points="174,104 196,94 190,114" fill="url(#gGr)"/>',
        ],
        z: [3, 2, 0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="36,120 204,120 192,144 48,144" fill="url(#gWh)"/>',
          '<circle cx="96" cy="36" r="14" fill="url(#gRd)"/>',
        ],
        z: [0, 3],
      },
    ],
  },
  {
    id: 'q104_sugarcanedrink_testtube',
    opts: ['Ly nước mía siêu sạch', 'Ống nghiệm thí nghiệm', 'Ly sinh tố chanh', 'Bình hoa thủy tinh'],
    ok: 1,
    lure: [0, 2],
    why: 'Ống tròn trong suốt đựng chất lỏng vàng xanh sủi bọt nhìn thèm như ly nước mía ép, nhưng đặt vào giá gỗ phòng Lab cùng cặp ống nghiệm khác thì là Ống nghiệm hóa học!',
    quip: 'Uống nhầm ống nghiệm này coi chừng biến thành siêu nhân đó nha!',
    stages: [
      {
        cam: [68, 24, 104, 108],
        art: [
          '<path d="M104 34 L136 34 L136 114 A16 16 0 0 1 104 114 Z" fill="url(#gWh)"/>',
          '<path d="M106 68 L134 68 L134 114 A14 14 0 0 1 106 114 Z" fill="url(#gGn)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [46, 16, 148, 122],
        art: [
          '<rect x="98" y="28" width="44" height="7" rx="3" fill="url(#gBl)"/>',
          '<circle cx="116" cy="94" r="3" fill="url(#gWh)"/><circle cx="124" cy="82" r="2.5" fill="url(#gWh)"/><circle cx="118" cy="54" r="3" fill="url(#gGn)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<path d="M62 38 L86 38 L86 114 A12 12 0 0 1 62 114 Z" fill="url(#gBl)"/>',
          '<path d="M154 38 L178 38 L178 114 A12 12 0 0 1 154 114 Z" fill="url(#gPk)"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="46" y="130" width="148" height="10" rx="2" fill="url(#gBr)"/>',
          '<rect x="46" y="72" width="148" height="7" rx="2" fill="url(#gBr)"/>',
          '<line x1="54" y1="72" x2="54" y2="130"/><line x1="186" y1="72" x2="186" y2="130"/>',
        ],
        z: [3, 3, 2],
      },
    ],
  },
  {
    id: 'q105_jujube_beetle',
    opts: ['Trái táo tàu nâu', 'Con bọ cánh cứng', 'Hạt cà phê rang', 'Quả nhãn khô'],
    ok: 1,
    lure: [0, 2],
    why: 'Mai bầu dục màu nâu đỏ bóng loáng có rãnh dọc ở giữa tưởng trái táo tàu hay hạt cà phê, nhưng mọc ra cặp sừng kẹp to đùng và 6 chân thì là Bọ cánh cứng!',
    quip: 'Hạt cà phê này biết kẹp tay đau điếng luôn đó nha!',
    stages: [
      {
        cam: [64, 34, 112, 92],
        art: [
          '<ellipse cx="120" cy="88" rx="32" ry="40" fill="url(#gBr)"/>',
          '<line x1="120" y1="62" x2="120" y2="128"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 20, 152, 118],
        art: [
          '<path d="M92 64 Q120 58 148 64" fill="none"/>',
          '<circle cx="110" cy="54" r="2.5" fill="url(#gWh)"/><circle cx="130" cy="54" r="2.5" fill="url(#gWh)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<path d="M108 50 C98 32 104 18 114 24 M132 50 C142 32 136 18 126 24" fill="none"/>',
        ],
        z: [2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M90 72 L72 60 L66 68 M88 92 L68 92 L64 102 M94 112 L74 124 L72 134 M150 72 L168 60 L174 68 M152 92 L172 92 L176 102 M146 112 L166 124 L168 134" fill="none"/>',
        ],
        z: [0],
      },
    ],
  },
  {
    id: 'q106_springroll_scroll',
    opts: ['Cuốn chả giò rế', 'Cuộn tranh thư pháp', 'Bánh tráng cuốn', 'Cây nến cuộn'],
    ok: 1,
    lure: [0, 2],
    why: 'Tấm cuộn tròn màu kem vàng buộc ngang thân nhìn tưởng cuốn gỏi cuốn hay bánh tráng, nhưng xòe hai thanh trục gỗ và bông hoa mai đỏ thì là Cuộn tranh thư pháp!',
    quip: 'Tranh thư pháp treo tiệm đón Tết chứ không chấm nước mắm tỏi ớt được đâu!',
    stages: [
      {
        cam: [58, 30, 124, 96],
        art: [
          '<rect x="76" y="40" width="88" height="84" fill="url(#gCr)"/>',
        ],
        z: [1],
      },
      {
        cam: [42, 20, 156, 118],
        art: [
          '<rect x="66" y="34" width="108" height="10" rx="4" fill="url(#gBr)"/>',
          '<rect x="66" y="120" width="108" height="10" rx="4" fill="url(#gBr)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<circle cx="120" cy="82" r="14" fill="url(#gRd)"/>',
          '<path d="M92 98 C108 86 126 84 146 98" fill="none"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M96 34 L120 14 L144 34" fill="none"/>',
          '<circle cx="120" cy="14" r="3" fill="url(#gYe)"/>',
          '<rect x="136" y="62" width="14" height="14" rx="2" fill="url(#gRd)"/>',
        ],
        z: [1, 2, 3],
      },
    ],
  },
  {
    id: 'q107_passionfruit_medal',
    opts: ['Trái chanh dây tím', 'Huy chương vàng vô địch', 'Cái đồng hồ quả quýt', 'Bánh quy mứt dâu'],
    ok: 1,
    lure: [0, 2],
    why: 'Mặt tròn vàng óng có viền tròn nổi bật ở giữa tưởng trái chanh dây cắt đôi hay đồng hồ quả quýt, nhưng nối dải ruy-băng đỏ xanh đeo cổ thì là Huy chương vàng!',
    quip: 'Chiếc huy chương vàng dành cho nhà vô địch Đấu Trường Cú Lừa!',
    stages: [
      {
        cam: [64, 42, 112, 92],
        art: [
          '<circle cx="120" cy="96" r="34" fill="url(#gYe)"/>',
          '<circle cx="120" cy="96" r="26" fill="url(#gOr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 24, 152, 120],
        art: [
          '<polygon points="120,76 125,89 138,89 128,97 132,110 120,102 108,110 112,97 102,89 115,89" fill="url(#gYe)"/>',
        ],
        z: [3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<polygon points="84,18 106,18 122,62 104,62" fill="url(#gRd)"/>',
          '<polygon points="156,18 134,18 118,62 136,62" fill="url(#gBl)"/>',
        ],
        z: [0, 0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="112" y="58" width="16" height="8" rx="2" fill="url(#gSt)"/>',
          '<text x="58" y="88" font-size="16">✨</text><text x="166" y="88" font-size="16">🏆</text>',
        ],
        z: [2, 4],
      },
    ],
  },
  {
    id: 'q108_turmeric_whistle',
    opts: ['Củ nghệ vàng', 'Cái còi trọng tài', 'Cái tẩu thuốc', 'Con ốc vàng'],
    ok: 1,
    lure: [0, 3],
    why: 'Khối tròn vàng cam nối phần đuôi thuôn dài bên phải nhìn tưởng củ nghệ tươi hay con ốc, nhưng thêm lỗ thổi khí, móc dây đeo cổ thì là Cái còi trọng tài!',
    quip: 'Thổi còi tuýt một phát là cả sạp đứng nghiêm luôn!',
    stages: [
      {
        cam: [54, 42, 132, 86],
        art: [
          '<circle cx="96" cy="90" r="32" fill="url(#gYe)"/>',
          '<polygon points="116,66 172,66 172,88 124,96" fill="url(#gYe)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [38, 28, 164, 108],
        art: [
          '<rect x="134" y="62" width="14" height="6" rx="1" fill="url(#gDk)"/>',
          '<circle cx="96" cy="90" r="14" fill="url(#gOr)"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [20, 14, 200, 134],
        art: [
          '<circle cx="62" cy="84" r="7" fill="none"/>',
          '<path d="M56 84 C36 84 36 42 74 34" fill="none"/>',
        ],
        z: [0, 0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M182 62 L198 52 M184 74 L204 74 M182 86 L198 96" fill="none"/>',
          '<text x="188" y="42" font-size="16">🎵</text>',
        ],
        z: [3, 4],
      },
    ],
  },
  {
    id: 'q109_milkfruit_cat',
    opts: ['Trái vú sữa trắng', 'Chú mèo trắng chơi len', 'Quả cầu tuyết', 'Bánh mochi kem'],
    ok: 1,
    lure: [0, 3],
    why: 'Thân bầu trắng hồng tròn trĩnh nhìn mềm mịn như trái vú sữa Lò Rèn, nhưng mọc thêm đôi tai nhọn, ria mép và cuộn len đỏ bên cạnh thì là Chú mèo trắng!',
    quip: 'Trái vú sữa này biết kêu meo meo đòi ăn cá nục đó nha!',
    stages: [
      {
        cam: [62, 34, 116, 94],
        art: [
          '<circle cx="120" cy="84" r="38" fill="url(#gWh)"/>',
        ],
        z: [1],
      },
      {
        cam: [44, 20, 152, 118],
        art: [
          '<polygon points="88,60 84,30 108,48" fill="url(#gWh)"/><polygon points="152,60 156,30 132,48" fill="url(#gWh)"/>',
          '<polygon points="90,54 88,38 102,48" fill="url(#gPk)"/><polygon points="150,54 152,38 138,48" fill="url(#gPk)"/>',
        ],
        z: [0, 2],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<circle cx="106" cy="78" r="4.5" fill="url(#gBl)"/><circle cx="134" cy="78" r="4.5" fill="url(#gBl)"/>',
          '<polygon points="116,88 124,88 120,93" fill="url(#gPk)"/>',
          '<path d="M92 86 L72 82 M92 92 L72 94 M148 86 L168 82 M148 92 L168 94" fill="none"/>',
        ],
        z: [3, 3, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="176" cy="120" r="16" fill="url(#gRd)"/>',
          '<path d="M164 114 Q176 124 188 114 M162 126 Q176 116 190 126 M160 128 Q138 138 114 132" fill="none"/>',
        ],
        z: [2, 3],
      },
    ],
  },
  {
    id: 'q110_mulberry_featherduster',
    opts: ['Trái dâu tằm chín', 'Cây chổi lông gà', 'Chùm nho đen', 'Cây kem socola'],
    ok: 1,
    lure: [0, 2],
    why: 'Cụm quả bầu dục xếp lớp màu tím đen nâu sẫm nhìn tưởng trái dâu tằm hay chùm nho đen, nhưng gắn cán tre dài bóng loáng thì đích thị Cây chổi lông gà!',
    quip: 'Đừng tưởng trái dâu mà hái bỏ miệng, cây chổi quét bụi sạp trái cây đó!',
    stages: [
      {
        cam: [62, 24, 116, 86],
        art: [
          '<ellipse cx="120" cy="48" rx="18" ry="14" fill="url(#gBr)"/>',
          '<ellipse cx="104" cy="66" rx="18" ry="14" fill="url(#gPu)"/><ellipse cx="136" cy="66" rx="18" ry="14" fill="url(#gPu)"/>',
          '<ellipse cx="120" cy="84" rx="22" ry="16" fill="url(#gOr)"/>',
        ],
        z: [3, 2, 1],
      },
      {
        cam: [44, 16, 152, 118],
        art: [
          '<rect x="115" y="96" width="10" height="44" rx="3" fill="url(#gWf)"/>',
        ],
        z: [0],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<rect x="112" y="94" width="16" height="8" rx="2" fill="url(#gRd)"/>',
          '<circle cx="120" cy="140" r="4" fill="url(#gRd)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M68 54 Q58 44 48 54 M172 54 Q182 44 192 54 M66 80 Q54 74 44 82" fill="none"/>',
          '<circle cx="52" cy="66" r="3" fill="url(#gSt)"/><circle cx="188" cy="68" r="3" fill="url(#gSt)"/>',
        ],
        z: [3, 3],
      },
    ],
  },
  {
    id: 'q111_yellowmelon_windsurf',
    opts: ['Miếng dưa hấu vàng', 'Ván lướt buồm trên biển', 'Miếng bánh bông lan', 'Cờ tam giác'],
    ok: 1,
    lure: [0, 2],
    why: 'Cánh tam giác màu vàng tươi viền xanh ở cạnh cong nhìn cực giống lát dưa hấu ruột vàng, nhưng đặt trên ván lướt sóng và biển xanh thì là Thuyền lướt ván buồm!',
    quip: 'Miếng dưa hấu vàng này lướt sóng ầm ầm ngoài Vũng Tàu luôn!',
    stages: [
      {
        cam: [62, 22, 116, 94],
        art: [
          '<path d="M98 28 L98 106 L158 92 C152 58 130 34 98 28 Z" fill="url(#gYe)"/>',
          '<path d="M106 54 L142 54 M104 76 L150 76" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 14, 152, 118],
        art: [
          '<line x1="98" y1="22" x2="98" y2="116"/>',
          '<path d="M98 76 L154 76" fill="none"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<path d="M62 118 Q120 112 184 114 Q168 128 84 126 Z" fill="url(#gRd)"/>',
        ],
        z: [2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M22 128 Q54 116 86 128 T150 128 T218 128 L218 150 L22 150 Z" fill="url(#gBl)"/>',
          '<circle cx="118" cy="84" r="6" fill="url(#gSk)"/>',
          '<path d="M118 90 L114 114 M118 94 L102 82" fill="none"/>',
        ],
        z: [4, 2, 2],
      },
    ],
  },
  {
    id: 'q112_apricot_chick',
    opts: ['Trái mơ vàng chín', 'Chú gà con mới nở', 'Bóng bàn vàng', 'Cái bánh bao kim sa'],
    ok: 1,
    lure: [0, 3],
    why: 'Khối tròn vàng ươm mũm mĩm nhìn y hệt trái mơ chín mọng, nhưng nứt vỏ trứng trắng bên dưới kèm mỏ cam tí hon và mắt đen tròn thì là Chú gà con!',
    quip: 'Chú gà con chiếp chiếp chứ không ngâm rượu mơ được đâu nha!',
    stages: [
      {
        cam: [66, 30, 108, 94],
        art: [
          '<circle cx="120" cy="76" r="34" fill="url(#gYe)"/>',
        ],
        z: [1],
      },
      {
        cam: [46, 20, 148, 116],
        art: [
          '<path d="M84 94 L98 84 L110 96 L122 84 L134 96 L146 84 L156 94 C156 126 138 136 120 136 C102 136 84 126 84 94 Z" fill="url(#gWh)"/>',
        ],
        z: [2],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<circle cx="106" cy="68" r="4" fill="url(#gDk)"/><circle cx="134" cy="68" r="4" fill="url(#gDk)"/>',
          '<polygon points="114,74 126,74 120,82" fill="url(#gOr)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M116 42 Q112 30 120 26 Q126 32 124 42" fill="none"/>',
          '<path d="M86 72 C70 68 68 82 86 84 M154 72 C170 68 172 82 154 84" fill="url(#gYe)"/>',
        ],
        z: [2, 0],
      },
    ],
  },
  {
    id: 'q113_jicama_pendantlamp',
    opts: ['Củ đậu (củ sắn nước)', 'Đèn thả trần nhà', 'Con quay trắng', 'Cái phễu rót nước'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối chóp tròn trắng kem vát nhọn xuống đáy nhìn rất giống củ đậu gọt vỏ, nhưng treo dây thẳng từ trần nhà xuống kèm bóng đèn phát sáng thì là Đèn thả trần!',
    quip: 'Củ sắn này treo giữa quán ăn chiếu sáng lung linh luôn!',
    stages: [
      {
        cam: [60, 32, 120, 88],
        art: [
          '<path d="M120 42 C90 42 74 72 72 96 L168 96 C166 72 150 42 120 42 Z" fill="url(#gCr)"/>',
        ],
        z: [2],
      },
      {
        cam: [42, 16, 156, 114],
        art: [
          '<line x1="120" y1="8" x2="120" y2="42"/>',
          '<rect x="110" y="34" width="20" height="10" rx="2" fill="url(#gDk)"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [22, 8, 196, 138],
        art: [
          '<circle cx="120" cy="98" r="10" fill="url(#gYe)"/>',
        ],
        z: [1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="72,96 42,146 198,146 168,96" fill="url(#gYe)" opacity="0.35"/>',
          '<line x1="40" y1="8" x2="200" y2="8"/>',
        ],
        z: [0, 2],
      },
    ],
  },
  {
    id: 'q114_bananabunch_robothand',
    opts: ['Nải chuối xanh', 'Bàn tay người máy', 'Bàn chải đánh răng', 'Đàn phím gỗ'],
    ok: 1,
    lure: [0],
    why: 'Các thanh cong màu xanh bạc xếp sát nhau đều tăm tắp nhìn y như nải chuối già xanh, nhưng gắn lòng bàn tay vuông, khớp nối và cổ tay thép thì là Bàn tay Robot!',
    quip: 'Nải chuối xanh này bóp nát quả dừa khô trong 1 giây luôn!',
    stages: [
      {
        cam: [54, 24, 132, 86],
        art: [
          '<rect x="74" y="34" width="14" height="44" rx="6" fill="url(#gGn)"/><rect x="94" y="24" width="14" height="54" rx="6" fill="url(#gGn)"/><rect x="114" y="28" width="14" height="50" rx="6" fill="url(#gGn)"/><rect x="134" y="38" width="14" height="40" rx="6" fill="url(#gGn)"/>',
        ],
        z: [2],
      },
      {
        cam: [38, 16, 164, 118],
        art: [
          '<rect x="74" y="74" width="76" height="46" rx="8" fill="url(#gSt)"/>',
        ],
        z: [3],
      },
      {
        cam: [20, 10, 200, 138],
        art: [
          '<path d="M150 96 L176 78 L184 88 L156 112 Z" fill="url(#gGn)"/>',
          '<rect x="88" y="120" width="48" height="22" rx="4" fill="url(#gDk)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="112" cy="96" r="10" fill="url(#gBl)"/>',
          '<path d="M74 54 L88 54 M94 50 L108 50 M114 52 L128 52 M134 56 L148 56" fill="none"/>',
        ],
        z: [4, 4],
      },
    ],
  },
  {
    id: 'q115_ambarella_f1car',
    opts: ['Trái cóc xanh', 'Xe đua F1 (nhìn từ trên)', 'Con bọ ngựa xanh', 'Chiếc ván trượt'],
    ok: 1,
    lure: [0, 3],
    why: 'Thân bầu dục xanh lá nhọn nhẹ hai đầu nhìn tưởng trái cóc non giòn tan, nhưng mọc ra 4 bánh xe đen to đùng và cánh gió đua thì là Xe đua công thức 1!',
    quip: 'Trái cóc này chạy tốc độ 300km/h đi giao trái cây bao nhanh!',
    stages: [
      {
        cam: [60, 24, 120, 108],
        art: [
          '<ellipse cx="120" cy="82" rx="22" ry="52" fill="url(#gGn)"/>',
          '<circle cx="120" cy="86" r="10" fill="url(#gDk)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [42, 14, 156, 128],
        art: [
          '<rect x="76" y="42" width="16" height="26" rx="4" fill="url(#gDk)"/><rect x="148" y="42" width="16" height="26" rx="4" fill="url(#gDk)"/><rect x="74" y="102" width="18" height="28" rx="4" fill="url(#gDk)"/><rect x="148" y="102" width="18" height="28" rx="4" fill="url(#gDk)"/>',
        ],
        z: [1],
      },
      {
        cam: [22, 8, 196, 142],
        art: [
          '<rect x="86" y="22" width="68" height="10" rx="2" fill="url(#gRd)"/>',
          '<rect x="82" y="132" width="76" height="12" rx="2" fill="url(#gRd)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="120" cy="86" r="7" fill="url(#gYe)"/>',
          '<path d="M50 18 L50 142 M190 18 L190 142" stroke-dasharray="8 8" fill="none"/>',
        ],
        z: [4, 0],
      },
    ],
  },
  {
    id: 'q116_dorayaki_ufo',
    opts: ['Bánh rán Dorayaki', 'Đĩa bay người ngoài hành tinh', 'Cái bánh Hamburger', 'Cái nón lá'],
    ok: 1,
    lure: [0, 2],
    why: 'Đĩa dẹt tròn màu xám bạc phồng giữa tưởng cái bánh rán Dorayaki hay hamburger, nhưng gắn vòm kính xanh trên nóc và tia sáng chiếu xuống mặt đất thì là Đĩa bay UFO!',
    quip: 'Đĩa bay tới hút hết sầu riêng của tiệm về sao Hỏa rồi!',
    stages: [
      {
        cam: [52, 42, 136, 76],
        art: [
          '<ellipse cx="120" cy="80" rx="64" ry="18" fill="url(#gSt)"/>',
          '<path d="M84 72 C84 44 156 44 156 72 Z" fill="url(#gBl)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [36, 28, 168, 102],
        art: [
          '<circle cx="84" cy="80" r="4" fill="url(#gYe)"/><circle cx="108" cy="84" r="4" fill="url(#gYe)"/><circle cx="132" cy="84" r="4" fill="url(#gYe)"/><circle cx="156" cy="80" r="4" fill="url(#gYe)"/>',
        ],
        z: [3],
      },
      {
        cam: [18, 12, 204, 136],
        art: [
          '<circle cx="120" cy="60" r="8" fill="url(#gGn)"/>',
          '<circle cx="117" cy="58" r="2" fill="url(#gDk)"/><circle cx="123" cy="58" r="2" fill="url(#gDk)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="96,96 144,96 168,148 72,148" fill="url(#gYe)" opacity="0.45"/>',
          '<circle cx="48" cy="36" r="2.5" fill="url(#gWh)"/><circle cx="192" cy="38" r="2.5" fill="url(#gWh)"/>',
        ],
        z: [0, 0],
      },
    ],
  },
  {
    id: 'q117_jackseed_computermouse',
    opts: ['Hột mít luộc', 'Chuột máy tính', 'Cục xà phòng', 'Con rùa nhỏ'],
    ok: 1,
    lure: [0, 2],
    why: 'Hình bầu dục thuôn tròn màu xám bạc có đường chia đôi ở đỉnh nhìn giống hột mít luộc tách vỏ, nhưng gắn bánh xe lăn và dây nối uốn lượn thì là Chuột máy tính!',
    quip: 'Hột mít này bấm click chuột trái phải lia lịa luôn nha!',
    stages: [
      {
        cam: [64, 34, 112, 98],
        art: [
          '<rect x="90" y="48" width="60" height="86" rx="28" fill="url(#gSt)"/>',
          '<line x1="90" y1="84" x2="150" y2="84"/><line x1="120" y1="48" x2="120" y2="84"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 22, 152, 118],
        art: [
          '<rect x="116" y="58" width="8" height="16" rx="3" fill="url(#gDk)"/>',
        ],
        z: [3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<path d="M120 48 C120 26 154 26 164 16 C174 8 192 14 196 28" fill="none"/>',
        ],
        z: [0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="48,54 48,78 56,72 62,84 66,82 60,70 68,70" fill="url(#gWh)"/>',
        ],
        z: [4],
      },
    ],
  },
  {
    id: 'q118_sugarcane_telescope',
    opts: ['Khúc mía tím', 'Kính thiên văn ngắm sao', 'Ống tre thổi lửa', 'Cây súng đồ chơi'],
    ok: 1,
    lure: [0, 2],
    why: 'Ống dài chia đốt màu tím xanh đặt nghiêng giống hệt khúc mía tím chặt khúc, nhưng gắn lên chân giá 3 càng hướng lên bầu trời sao thì là Kính thiên văn!',
    quip: 'Cây mía tím này dùng để ngắm chị Hằng trên cung trăng đó!',
    stages: [
      {
        cam: [52, 30, 136, 92],
        art: [
          '<polygon points="62,92 162,46 174,68 72,110" fill="url(#gPu)"/>',
          '<line x1="106" y1="72" x2="116" y2="92"/><line x1="138" y1="58" x2="148" y2="78"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [34, 20, 172, 116],
        art: [
          '<ellipse cx="168" cy="57" rx="7" ry="13" transform="rotate(-24 168 57)" fill="url(#gBl)"/>',
          '<rect x="52" y="98" width="16" height="10" transform="rotate(-24 60 103)" fill="url(#gDk)"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [16, 12, 208, 136],
        art: [
          '<line x1="114" y1="86" x2="86" y2="144"/><line x1="114" y1="86" x2="114" y2="146"/><line x1="114" y1="86" x2="144" y2="144"/>',
        ],
        z: [0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="196" cy="28" r="3" fill="url(#gYe)"/><circle cx="212" cy="44" r="2.5" fill="url(#gYe)"/><circle cx="182" cy="18" r="2" fill="url(#gWh)"/>',
          '<path d="M36 30 A10 10 0 1 0 48 44 A8 8 0 1 1 36 30 Z" fill="url(#gYe)"/>',
        ],
        z: [0, 0],
      },
    ],
  },
  {
    id: 'q119_redbean_pencilcup',
    opts: ['Ly chè thập cẩm', 'Cốc đựng bút thước', 'Chậu hoa nhiều màu', 'Hộp bắp rang bơ'],
    ok: 1,
    lure: [0, 2],
    why: 'Chiếc cốc trụ tròn đầy ắp những thanh nhiều màu sắc nhô lên miệng cốc tưởng ly chè thập cẩm hay kem đá bào, nhưng lộ đầu tẩy, thước kẻ và kéo thì là Cốc đựng bút!',
    quip: 'Hút nhầm cây thước kẻ trong ly chè này là tắt thở luôn!',
    stages: [
      {
        cam: [62, 34, 116, 98],
        art: [
          '<polygon points="84,78 156,78 148,136 92,136" fill="url(#gBl)"/>',
          '<rect x="94" y="42" width="12" height="36" fill="url(#gYe)"/><rect x="114" y="34" width="14" height="44" fill="url(#gRd)"/><rect x="134" y="48" width="12" height="30" fill="url(#gGn)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [44, 20, 152, 120],
        art: [
          '<polygon points="94,42 106,42 100,26" fill="url(#gSk)"/>',
          '<polygon points="97,32 103,32 100,26" fill="url(#gDk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<line x1="118" y1="42" x2="124" y2="42"/><line x1="118" y1="50" x2="124" y2="50"/><line x1="118" y1="58" x2="124" y2="58"/><line x1="118" y1="66" x2="124" y2="66"/>',
        ],
        z: [2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="140" cy="40" r="6" fill="url(#gPk)"/>',
          '<path d="M52 136 L188 136" fill="none"/>',
        ],
        z: [1, 3],
      },
    ],
  },
  {
    id: 'q120_pomelo_globe',
    opts: ['Trái bưởi da xanh', 'Quả địa cầu học tập', 'Quả dưa hấu tròn', 'Bóng chuyền xanh'],
    ok: 1,
    lure: [0, 2],
    why: 'Quả cầu tròn màu xanh lá có đốm vàng nhạt trên vỏ nhìn y hệt trái bưởi da xanh năm roi, nhưng gắn trục nghiêng kim loại, vĩ tuyến và chân đế gỗ thì là Quả địa cầu!',
    quip: 'Quả bưởi này chứa cả năm châu bốn biển bên trong luôn!',
    stages: [
      {
        cam: [62, 24, 116, 98],
        art: [
          '<circle cx="120" cy="74" r="42" fill="url(#gGn)"/>',
          '<circle cx="102" cy="56" r="4" fill="url(#gYe)"/><circle cx="136" cy="62" r="3" fill="url(#gYe)"/><circle cx="114" cy="92" r="4" fill="url(#gYe)"/><circle cx="138" cy="86" r="3" fill="url(#gYe)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 14, 152, 120],
        art: [
          '<path d="M120 24 A50 50 0 0 1 120 124" fill="none"/>',
          '<line x1="120" y1="24" x2="120" y2="32"/><line x1="120" y1="116" x2="120" y2="124"/>',
        ],
        z: [5, 5],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<line x1="120" y1="124" x2="120" y2="138"/>',
          '<polygon points="92,146 148,146 140,136 100,136" fill="url(#gBr)"/>',
          '<path d="M84 74 Q120 82 156 74 M88 54 Q120 62 152 54 M120 32 Q102 74 120 116 M120 32 Q138 74 120 116" fill="none"/>',
        ],
        z: [1, 5, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="120" cy="74" r="42" fill="url(#gBl)"/>',
          '<path d="M96 52 C108 46 120 58 114 70 C106 80 94 72 96 52 Z M126 64 C142 58 152 74 142 92 C132 100 124 84 126 64 Z" fill="url(#gGn)"/>',
        ],
        z: [2, 3],
      },
    ],
  },
];

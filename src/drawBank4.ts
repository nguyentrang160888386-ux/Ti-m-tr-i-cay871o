import type { DrawQuestionDef } from './drawQuestions';

export const DRAW_BANK_4: DrawQuestionDef[] = [
  {
    id: 'q81_soup_pool',
    opts: ['Tô canh rong biển', 'Hồ bơi mùa hè', 'Mặt bàn bi-a', 'Tấm thảm xanh'],
    ok: 1,
    lure: [0, 2],
    why: 'Khung chữ nhật xanh dương mát rượi có vài vệt sóng nhẹ tưởng bể cá hay bàn bi-a, nhưng gắn thêm cầu thang inox và phao tròn thì là Hồ bơi!',
    quip: 'Nhảy ùm xuống hồ bơi này giải nhiệt mùa hè Sài Gòn là hết ý!',
    stages: [
      {
        cam: [50, 38, 140, 92],
        art: [
          '<rect x="52" y="44" width="136" height="82" rx="10" fill="url(#gBl)"/>',
          '<path d="M72 68 Q92 60 112 68 M128 96 Q148 88 168 96" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [34, 24, 172, 114],
        art: [
          '<rect x="44" y="36" width="152" height="98" rx="14" fill="none"/>',
          '<circle cx="144" cy="76" r="14" fill="url(#gPk)"/>',
          '<circle cx="144" cy="76" r="6" fill="url(#gBl)"/>',
        ],
        z: [2, 3, 4],
      },
      {
        cam: [18, 12, 204, 136],
        art: [
          '<path d="M68 44 L68 24 C68 18 76 18 76 24 L76 44 M84 44 L84 24 C84 18 92 18 92 24 L92 44 M72 34 L88 34" fill="none"/>',
        ],
        z: [4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="196" cy="46" r="18" fill="url(#gYe)"/>',
          '<line x1="196" y1="46" x2="196" y2="112"/>',
          '<rect x="172" y="108" width="44" height="10" rx="3" fill="url(#gRd)"/>',
        ],
        z: [3, 2, 2],
      },
    ],
  },
  {
    id: 'q82_flan_bell',
    opts: ['Cái bánh Flan caramel', 'Cái chuông đồng', 'Cái nón bảo hộ', 'Ly trà sữa úp ngược'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối thang tròn màu vàng nâu óng ánh giống hệt chiếc bánh Flan đổ caramel, nhưng gắn quai treo trên đỉnh và quả lắc bên dưới thì là Cái chuông vàng!',
    quip: 'Rung chuông một cái là khách ùa vô sạp mua trái cây nườm nượp!',
    stages: [
      {
        cam: [62, 30, 116, 98],
        art: [
          '<path d="M84 114 C84 62 96 40 120 40 C144 40 156 62 156 114 Z" fill="url(#gYe)"/>',
          '<ellipse cx="120" cy="114" rx="44" ry="8" fill="url(#gOr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 18, 152, 120],
        art: [
          '<circle cx="120" cy="30" r="8" fill="url(#gOr)"/>',
          '<circle cx="120" cy="124" r="9" fill="url(#gBr)"/>',
        ],
        z: [0, 0],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<path d="M100 54 Q96 76 96 98" fill="none"/>',
        ],
        z: [3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M62 66 Q52 78 62 90 M52 60 Q38 78 52 96 M178 66 Q188 78 178 90 M188 60 Q202 78 188 96" fill="none"/>',
          '<line x1="76" y1="22" x2="164" y2="22"/>',
        ],
        z: [3, 0],
      },
    ],
  },
  {
    id: 'q83_longan_poodle',
    opts: ['Chùm nhãn lồng', 'Chú chó xù Poodle', 'Đám mây nâu', 'Củ gừng nhiều nhánh'],
    ok: 1,
    lure: [0, 3],
    why: 'Cụm hình tròn bông xù màu nâu vàng xếp cạnh nhau tưởng chùm nhãn lồng chín cây, nhưng lộ ra chiếc mũi đen, mắt tròn và vòng cổ chuông thì là Chú chó Poodle!',
    quip: 'Chùm nhãn này biết sủa gâu gâu vẫy đuôi mừng chủ tiệm!',
    stages: [
      {
        cam: [54, 24, 132, 92],
        art: [
          '<circle cx="120" cy="64" r="22" fill="url(#gSk)"/>',
          '<circle cx="94" cy="70" r="14" fill="url(#gBr)"/><circle cx="146" cy="70" r="14" fill="url(#gBr)"/>',
          '<circle cx="120" cy="40" r="16" fill="url(#gSk)"/>',
        ],
        z: [2, 1, 3],
      },
      {
        cam: [38, 16, 164, 118],
        art: [
          '<circle cx="112" cy="60" r="3.2" fill="url(#gDk)"/><circle cx="128" cy="60" r="3.2" fill="url(#gDk)"/>',
          '<ellipse cx="120" cy="70" rx="5" ry="3.5" fill="url(#gDk)"/>',
        ],
        z: [4, 4],
      },
      {
        cam: [20, 10, 200, 138],
        art: [
          '<ellipse cx="120" cy="110" rx="26" ry="22" fill="url(#gSk)"/>',
          '<rect x="104" y="84" width="32" height="7" rx="3" fill="url(#gRd)"/>',
          '<circle cx="120" cy="94" r="4" fill="url(#gYe)"/>',
        ],
        z: [1, 3, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="96" cy="134" r="9" fill="url(#gSk)"/><circle cx="144" cy="134" r="9" fill="url(#gSk)"/>',
          '<circle cx="154" cy="112" r="9" fill="url(#gSk)"/>',
          '<path d="M114 75 Q120 80 126 75" fill="none"/>',
        ],
        z: [2, 0, 4],
      },
    ],
  },
  {
    id: 'q84_bittermelon_crocodile',
    opts: ['Trái khổ qua (mướp đắng)', 'Con cá sấu xanh', 'Quả dưa leo gai', 'Rặng núi xanh'],
    ok: 1,
    lure: [0, 2],
    why: 'Dải dài màu xanh lục nổi gồ ghề gai sần sùi nhìn y hệt trái khổ qua xanh mướt, nhưng khi hé mắt vàng, hàm răng nhọn và vạch sóng nước thì là Con cá sấu!',
    quip: 'Khổ qua này không nhồi thịt được đâu, coi chừng nó táp luôn cái tay!',
    stages: [
      {
        cam: [46, 54, 148, 72],
        art: [
          '<path d="M44 96 C64 78 86 78 104 94 C122 82 146 82 168 96 L188 96 L188 110 L44 110 Z" fill="url(#gGn)"/>',
        ],
        z: [2],
      },
      {
        cam: [30, 40, 180, 96],
        art: [
          '<circle cx="88" cy="78" r="8" fill="url(#gGn)"/><circle cx="108" cy="78" r="8" fill="url(#gGn)"/>',
          '<circle cx="88" cy="78" r="3" fill="url(#gYe)"/><circle cx="108" cy="78" r="3" fill="url(#gYe)"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [16, 20, 208, 120],
        art: [
          '<path d="M44 102 L106 102" fill="none"/>',
          '<polygon points="52,102 56,108 60,102 64,108 68,102 72,108 76,102" fill="url(#gWh)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M22 108 Q54 100 86 108 T150 108 T218 108 L218 144 L22 144 Z" fill="url(#gBl)"/>',
          '<path d="M188 96 L216 86 L208 104" fill="url(#gGn)"/>',
        ],
        z: [4, 1],
      },
    ],
  },
  {
    id: 'q85_chopstick_fishingrod',
    opts: ['Chiếc đũa tre', 'Cần câu cá', 'Cây gậy phép thuật', 'Ăng-ten TV'],
    ok: 1,
    lure: [0, 2],
    why: 'Thanh dài thuôn nhọn màu nâu gỗ vắt chéo nhìn tưởng chiếc đũa ăn cơm hay đũa phép, nhưng gắn máy cuộn dây câu và con cá cắn câu dưới nước thì là Cần câu cá!',
    quip: 'Đôi đũa này gắp hẳn nguyên con cá tươi dưới sông luôn!',
    stages: [
      {
        cam: [44, 24, 136, 102],
        art: [
          '<line x1="48" y1="122" x2="176" y2="34"/>',
          '<rect x="44" y="114" width="22" height="10" transform="rotate(-34 55 119)" fill="url(#gBr)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [28, 16, 184, 124],
        art: [
          '<circle cx="76" cy="108" r="9" fill="url(#gSt)"/>',
        ],
        z: [3],
      },
      {
        cam: [14, 10, 212, 138],
        art: [
          '<path d="M176 34 L176 96" fill="none"/>',
          '<circle cx="176" cy="78" r="5" fill="url(#gRd)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M22 118 Q54 110 86 118 T150 118 T218 118 L218 148 L22 148 Z" fill="url(#gBl)"/>',
          '<ellipse cx="176" cy="108" rx="14" ry="8" fill="url(#gOr)"/>',
          '<polygon points="189,108 200,100 200,116" fill="url(#gOr)"/>',
        ],
        z: [3, 2, 2],
      },
    ],
  },
  {
    id: 'q86_jelly_diamond',
    opts: ['Miếng thạch rau câu xanh', 'Viên kim cương lấp lánh', 'Khối đá lạnh', 'Cái nón thủy tinh'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối đa giác trong veo xanh biếc tưởng miếng thạch rau câu hay viên nước đá mát lạnh, nhưng đặt vào hộp nhung đỏ tỏa tia sáng rực rỡ thì là Viên kim cương!',
    quip: 'Bán 10 tấn sầu riêng mới mua nổi viên thạch rau câu này đó!',
    stages: [
      {
        cam: [62, 32, 116, 92],
        art: [
          '<polygon points="88,48 152,48 172,72 120,122 68,72" fill="url(#gBl)"/>',
          '<line x1="68" y1="72" x2="172" y2="72"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 22, 152, 114],
        art: [
          '<path d="M88 48 L104 72 L120 48 L136 72 L152 48 M104 72 L120 122 L136 72" fill="none"/>',
        ],
        z: [2],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<path d="M62 114 L178 114 L170 140 L70 140 Z" fill="url(#gRd)"/>',
        ],
        z: [0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M120 20 L120 34 M76 34 L86 42 M164 34 L154 42 M52 72 L62 72 M188 72 L178 72" fill="none"/>',
          '<text x="48" y="42" font-size="16">✨</text><text x="176" y="42" font-size="16">💎</text>',
        ],
        z: [3, 4],
      },
    ],
  },
  {
    id: 'q87_spongegourd_flute',
    opts: ['Trái mướp hương', 'Cây sáo trúc', 'Củ cà rốt xanh', 'Cây gậy bóng chày'],
    ok: 1,
    lure: [0, 3],
    why: 'Ống tròn dài màu vàng tre có các đốt dọc thân nhìn thoáng qua tưởng quả mướp hương, nhưng đục hàng lỗ tròn đều tăm tắp kèm nốt nhạc bay lên thì là Cây sáo trúc!',
    quip: 'Trái mướp này không xào giá mà thổi ra khúc nhạc đồng quê!',
    stages: [
      {
        cam: [44, 48, 152, 68],
        art: [
          '<rect x="34" y="72" width="172" height="20" rx="8" fill="url(#gWf)"/>',
          '<line x1="82" y1="72" x2="82" y2="92"/><line x1="158" y1="72" x2="158" y2="92"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [28, 36, 184, 92],
        art: [
          '<circle cx="100" cy="82" r="3.5" fill="url(#gDk)"/><circle cx="114" cy="82" r="3.5" fill="url(#gDk)"/><circle cx="128" cy="82" r="3.5" fill="url(#gDk)"/><circle cx="142" cy="82" r="3.5" fill="url(#gDk)"/>',
        ],
        z: [3],
      },
      {
        cam: [16, 20, 208, 120],
        art: [
          '<circle cx="62" cy="82" r="4.5" fill="url(#gDk)"/>',
          '<path d="M188 92 C194 114 182 126 176 134 M192 92 C202 110 198 124 192 134" fill="none"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<text x="58" y="48" font-size="18">🎵</text><text x="116" y="40" font-size="20">🎶</text><text x="168" y="52" font-size="16">🎵</text>',
        ],
        z: [4],
      },
    ],
  },
  {
    id: 'q88_yogurt_sandbucket',
    opts: ['Hũ sữa chua', 'Xô đồ chơi đi biển', 'Ly trà sữa', 'Chậu trồng hoa'],
    ok: 1,
    lure: [0, 2],
    why: 'Hình thang tròn thuôn nhỏ dần xuống đáy màu vàng rực tưởng hũ sữa chua hay ly trà sữa, nhưng thêm quai xách cong và xẻng xúc cát trên bãi biển thì là Cái xô cát!',
    quip: 'Chở cả xe cát chứ không múc muỗng ăn được đâu nha!',
    stages: [
      {
        cam: [62, 42, 116, 92],
        art: [
          '<polygon points="78,56 162,56 148,128 92,128" fill="url(#gYe)"/>',
          '<rect x="74" y="48" width="92" height="12" rx="4" fill="url(#gRd)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 24, 152, 116],
        art: [
          '<path d="M78 52 C78 18 162 18 162 52" fill="none"/>',
        ],
        z: [0],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<polygon points="154,96 174,80 184,92 164,108" fill="url(#gBl)"/>',
          '<line x1="178" y1="86" x2="198" y2="62"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M24 128 Q120 116 216 128 L216 150 L24 150 Z" fill="url(#gWf)"/>',
          '<circle cx="198" cy="62" r="5" fill="url(#gBl)"/>',
          '<polygon points="120,76 123,84 132,84 125,89 128,98 120,93 112,98 115,89 108,84 117,84" fill="url(#gRd)"/>',
        ],
        z: [0, 3, 2],
      },
    ],
  },
  {
    id: 'q89_greenapple_helicopter',
    opts: ['Trái táo xanh', 'Máy bay trực thăng', 'Con chuồn chuồn', 'Quả lê xanh'],
    ok: 1,
    lure: [0, 3],
    why: 'Khoang bầu tròn màu xanh lá có cuống vươn lên đỉnh nhìn giống trái táo xanh bóng bẩy, nhưng xòe cánh quạt ngang, đuôi dài và càng đáp thì là Máy bay trực thăng!',
    quip: 'Quả táo xanh này bay vù vù đi giao hàng App LẹLẹ cấp tốc!',
    stages: [
      {
        cam: [60, 36, 120, 88],
        art: [
          '<ellipse cx="116" cy="84" rx="42" ry="30" fill="url(#gGn)"/>',
          '<line x1="116" y1="54" x2="116" y2="38"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [42, 24, 156, 114],
        art: [
          '<path d="M80 76 C84 60 108 58 114 78 L80 84 Z" fill="url(#gBl)"/>',
          '<line x1="60" y1="38" x2="172" y2="38"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<polygon points="154,78 202,68 202,80 154,90" fill="url(#gGn)"/>',
          '<circle cx="204" cy="72" r="10" fill="url(#gSt)"/>',
        ],
        z: [0, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M94 114 L88 128 M136 114 L142 128 M76 128 L156 128" fill="none"/>',
          '<circle cx="116" cy="38" r="4" fill="url(#gDk)"/>',
        ],
        z: [1, 4],
      },
    ],
  },
  {
    id: 'q90_banhtet_cd',
    opts: ['Khoanh bánh tét', 'Đĩa CD âm nhạc', 'Bánh Donut', 'Cái thớt tròn'],
    ok: 1,
    lure: [0, 2],
    why: 'Hình tròn nhiều vòng màu đồng tâm có lỗ nhỏ ở giữa nhìn giống khoanh bánh tét nhân đậu thịt, nhưng đặt trong hộp vuông lấp lánh cầu vồng thì là Đĩa CD nhạc!',
    quip: 'Đĩa CD nhạc Xuân chứ không phải bánh tét đâu nha bà con!',
    stages: [
      {
        cam: [62, 30, 116, 100],
        art: [
          '<circle cx="120" cy="80" r="44" fill="url(#gSt)"/>',
          '<circle cx="120" cy="80" r="14" fill="url(#gWh)"/>',
          '<circle cx="120" cy="80" r="7" fill="url(#gDk)"/>',
        ],
        z: [1, 2, 3],
      },
      {
        cam: [44, 18, 152, 120],
        art: [
          '<polygon points="120,80 94,44 112,38" fill="url(#gPk)"/>',
          '<polygon points="120,80 146,116 128,122" fill="url(#gBl)"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<rect x="64" y="26" width="112" height="108" rx="4" fill="none"/>',
          '<line x1="76" y1="26" x2="76" y2="134"/>',
        ],
        z: [0, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<text x="40" y="54" font-size="16">🎵</text><text x="184" y="48" font-size="16">💿</text>',
        ],
        z: [4],
      },
    ],
  },
  {
    id: 'q91_ginger_camel',
    opts: ['Củ gừng già', 'Con lạc đà sa mạc', 'Củ nghệ tươi', 'Hòn đá kỳ lạ'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối uốn lượn gồ ghề màu nâu vàng nhiều bướu nhìn y hệt củ gừng tươi ngoài chợ, nhưng mọc ra cái cổ dài, 4 chân cao và đụn cát sa mạc thì là Con lạc đà!',
    quip: 'Củ gừng này đi băng qua sa mạc luôn chứ không giã nước mắm!',
    stages: [
      {
        cam: [54, 42, 124, 80],
        art: [
          '<path d="M68 92 C68 62 94 56 106 72 C118 54 146 60 150 92 C140 104 80 104 68 92 Z" fill="url(#gWf)"/>',
        ],
        z: [1],
      },
      {
        cam: [38, 28, 164, 108],
        art: [
          '<path d="M148 86 C164 86 172 64 176 48 C180 42 192 44 192 52 C192 58 180 62 174 72 C170 86 160 100 146 98 Z" fill="url(#gWf)"/>',
        ],
        z: [2],
      },
      {
        cam: [18, 12, 204, 136],
        art: [
          '<rect x="78" y="96" width="8" height="36" rx="3" fill="url(#gWf)"/><rect x="94" y="98" width="8" height="34" rx="3" fill="url(#gWf)"/><rect x="128" y="98" width="8" height="34" rx="3" fill="url(#gWf)"/><rect x="142" y="96" width="8" height="36" rx="3" fill="url(#gWf)"/>',
        ],
        z: [0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="182" cy="48" r="2.5" fill="url(#gDk)"/>',
          '<path d="M22 132 Q120 120 218 132 L218 152 L22 152 Z" fill="url(#gOr)"/>',
          '<circle cx="48" cy="34" r="14" fill="url(#gYe)"/>',
        ],
        z: [3, 0, 0],
      },
    ],
  },
  {
    id: 'q92_egg_hotairballoon',
    opts: ['Quả trứng sọc màu', 'Khinh khí cầu', 'Đèn lồng giấy', 'Quả bóng bầu dục'],
    ok: 1,
    lure: [0, 2],
    why: 'Bầu tròn to kẻ sọc sặc sỡ ở phần trên nhìn tưởng quả trứng phục sinh hay đèn lồng, nhưng buộc dây treo giỏ mây lơ lửng giữa trời mây thì là Khinh khí cầu!',
    quip: 'Quả trứng này bay tít lên tầng mây luôn rồi!',
    stages: [
      {
        cam: [62, 18, 116, 94],
        art: [
          '<path d="M120 20 C84 20 72 52 86 82 L106 104 L134 104 L154 82 C168 52 156 20 120 20 Z" fill="url(#gRd)"/>',
          '<path d="M120 20 C102 20 96 52 108 104 L132 104 C144 52 138 20 120 20 Z" fill="url(#gYe)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 14, 152, 118],
        art: [
          '<path d="M120 20 L120 104 M80 56 L160 56" fill="none"/>',
        ],
        z: [3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<line x1="108" y1="104" x2="110" y2="124"/><line x1="132" y1="104" x2="130" y2="124"/>',
          '<rect x="106" y="124" width="28" height="20" rx="3" fill="url(#gBr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="44" cy="48" r="12" fill="url(#gWh)"/><circle cx="58" cy="46" r="14" fill="url(#gWh)"/><circle cx="72" cy="50" r="10" fill="url(#gWh)"/>',
          '<circle cx="176" cy="96" r="12" fill="url(#gWh)"/><circle cx="192" cy="94" r="14" fill="url(#gWh)"/>',
        ],
        z: [0, 0],
      },
    ],
  },
  {
    id: 'q93_bunbo_fryingpan',
    opts: ['Tô bún bò Huế', 'Chảo chống dính chiên trứng', 'Cái mũ cối', 'Cái đồng hồ quả lắc'],
    ok: 1,
    lure: [0],
    why: 'Vòng tròn nâu đen chứa miếng trắng vàng bên trong tưởng tô bún bò hay chén cháo trứng, nhưng mọc ra cán cầm dài đen thui trên bếp lửa thì là Cái chảo chiên!',
    quip: 'Đúng là trứng ốp la thật... nhưng nằm trong cái chảo đang bốc lửa!',
    stages: [
      {
        cam: [54, 34, 120, 96],
        art: [
          '<circle cx="104" cy="82" r="44" fill="url(#gDk)"/>',
          '<circle cx="104" cy="82" r="36" fill="url(#gSt)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [36, 24, 168, 114],
        art: [
          '<path d="M88 74 C82 60 104 54 114 66 C128 66 130 88 114 96 C100 106 80 96 88 74 Z" fill="url(#gWh)"/>',
          '<circle cx="104" cy="80" r="10" fill="url(#gYe)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [18, 12, 204, 136],
        art: [
          '<rect x="146" y="76" width="54" height="12" rx="5" fill="url(#gBr)"/>',
          '<circle cx="192" cy="82" r="2.5" fill="url(#gWh)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M86 126 Q92 114 100 126 Q106 112 114 126 Q120 116 126 126" fill="url(#gOr)"/>',
          '<text x="42" y="42" font-size="16">🍳</text>',
        ],
        z: [4, 4],
      },
    ],
  },
  {
    id: 'q94_pingpong_moon',
    opts: ['Quả bóng bàn', 'Mặt Trăng có phi hành gia', 'Miếng phô mai tròn', 'Bánh trung thu trắng'],
    ok: 1,
    lure: [0, 2],
    why: 'Hình cầu tròn màu trắng kem có vài hố tròn tưởng quả bóng bàn hay miếng phô mai tròn, nhưng cắm thêm lá cờ và nền vũ trụ đầy sao thì là Mặt Trăng!',
    quip: 'Quả bóng bàn này có cả phi hành gia đứng cắm cờ ở trên!',
    stages: [
      {
        cam: [62, 30, 116, 98],
        art: [
          '<circle cx="120" cy="82" r="44" fill="url(#gCr)"/>',
          '<circle cx="102" cy="68" r="8" fill="url(#gSt)"/><circle cx="136" cy="92" r="10" fill="url(#gSt)"/><circle cx="108" cy="100" r="5" fill="url(#gSt)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 18, 152, 120],
        art: [
          '<circle cx="138" cy="64" r="6" fill="url(#gSt)"/>',
        ],
        z: [2],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<line x1="120" y1="38" x2="120" y2="14"/>',
          '<polygon points="120,14 144,20 120,27" fill="url(#gRd)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="44" cy="36" r="2.5" fill="url(#gYe)"/><circle cx="188" cy="32" r="3" fill="url(#gYe)"/><circle cx="196" cy="112" r="2.5" fill="url(#gYe)"/><circle cx="48" cy="118" r="2" fill="url(#gWh)"/>',
          '<circle cx="182" cy="68" r="10" fill="url(#gBl)"/>',
        ],
        z: [0, 0],
      },
    ],
  },
  {
    id: 'q95_banhgio_tent',
    opts: ['Cái bánh giò gói lá', 'Lều cắm trại ngoài trời', 'Cái nón lá xanh', 'Ngọn núi xanh'],
    ok: 1,
    lure: [0, 3],
    why: 'Khối tam giác xanh lá có sống gân ở giữa nhìn y hệt chiếc bánh giò nóng mới bóc dây, nhưng hé cửa kéo khóa kèm đống lửa trại rực cháy thì là Cái lều cắm trại!',
    quip: 'Bánh giò này ngủ được 2 người bên trong luôn đó nha!',
    stages: [
      {
        cam: [54, 40, 132, 92],
        art: [
          '<polygon points="54,126 120,44 186,126" fill="url(#gGn)"/>',
          '<line x1="120" y1="44" x2="120" y2="126"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [36, 26, 168, 114],
        art: [
          '<polygon points="104,126 120,82 136,126" fill="url(#gDk)"/>',
        ],
        z: [2],
      },
      {
        cam: [18, 14, 204, 136],
        art: [
          '<path d="M54 126 L44 134 M186 126 L196 134" fill="none"/>',
          '<polygon points="104,126 120,82 100,116" fill="url(#gYe)"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M182 132 C178 114 190 104 196 116 C202 104 214 114 210 132 Z" fill="url(#gOr)"/>',
          '<circle cx="48" cy="36" r="10" fill="url(#gYe)"/>',
          '<circle cx="176" cy="32" r="2.5" fill="url(#gWh)"/><circle cx="198" cy="46" r="2" fill="url(#gWh)"/>',
        ],
        z: [3, 0, 0],
      },
    ],
  },
  {
    id: 'q96_redcabbage_octopus',
    opts: ['Bắp cải tím', 'Con bạch tuộc tím', 'Quả măng cụt', 'Cây nấm tím'],
    ok: 1,
    lure: [0, 2],
    why: 'Đầu tròn phồng tím biếc có vân cuộn nhẹ nhìn y như bắp cải tím Đà Lạt, nhưng thò ra 8 xúc tu uốn lượn và cặp mắt to tròn dưới đáy biển thì là Con bạch tuộc!',
    quip: 'Bắp cải tím này biết phun mực đen thui luôn đó nha!',
    stages: [
      {
        cam: [62, 26, 116, 86],
        art: [
          '<circle cx="120" cy="68" r="36" fill="url(#gPu)"/>',
          '<path d="M98 54 Q120 44 142 54" fill="none"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [44, 18, 152, 114],
        art: [
          '<circle cx="106" cy="72" r="7" fill="url(#gWh)"/><circle cx="134" cy="72" r="7" fill="url(#gWh)"/>',
          '<circle cx="106" cy="72" r="3" fill="url(#gDk)"/><circle cx="134" cy="72" r="3" fill="url(#gDk)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<path d="M96 96 C82 116 64 114 60 128 M110 100 C100 124 88 134 96 142 M130 100 C140 124 152 134 144 142 M144 96 C158 116 176 114 180 128" fill="none"/>',
        ],
        z: [1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="64" cy="126" r="2.5" fill="url(#gPk)"/><circle cx="96" cy="138" r="2.5" fill="url(#gPk)"/><circle cx="144" cy="138" r="2.5" fill="url(#gPk)"/><circle cx="176" cy="126" r="2.5" fill="url(#gPk)"/>',
          '<circle cx="52" cy="48" r="4" fill="url(#gBl)"/><circle cx="188" cy="42" r="5" fill="url(#gBl)"/>',
        ],
        z: [4, 0],
      },
    ],
  },
  {
    id: 'q97_icedcoffee_skyscraper',
    opts: ['Ly cà phê sữa đá', 'Tòa nhà cao tầng', 'Cục pin lớn', 'Thanh gỗ nâu'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối chữ nhật cao màu nâu sẫm lấp lánh các ô vuông sáng bên trong nhìn tưởng ly cà phê sữa đầy đá viên, nhưng gắn ăng-ten trên nóc và cửa xoay thì là Tòa nhà cao tầng!',
    quip: 'Tòa nhà Landmark này bán trái cây sạch tầng trệt luôn!',
    stages: [
      {
        cam: [66, 26, 108, 108],
        art: [
          '<rect x="86" y="34" width="68" height="106" fill="url(#gBr)"/>',
          '<rect x="96" y="46" width="14" height="14" fill="url(#gYe)"/><rect x="130" y="46" width="14" height="14" fill="url(#gYe)"/><rect x="96" y="70" width="14" height="14" fill="url(#gYe)"/><rect x="130" y="70" width="14" height="14" fill="url(#gYe)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [46, 18, 148, 122],
        art: [
          '<rect x="96" y="94" width="14" height="14" fill="url(#gYe)"/><rect x="130" y="94" width="14" height="14" fill="url(#gYe)"/>',
          '<rect x="110" y="120" width="20" height="20" fill="url(#gBl)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [24, 8, 192, 142],
        art: [
          '<rect x="102" y="24" width="36" height="10" fill="url(#gDk)"/>',
          '<line x1="120" y1="8" x2="120" y2="24"/>',
          '<circle cx="120" cy="8" r="3" fill="url(#gRd)"/>',
        ],
        z: [2, 1, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="44" y="78" width="42" height="62" fill="url(#gSt)"/><rect x="154" y="64" width="42" height="76" fill="url(#gSt)"/>',
          '<path d="M22 140 L218 140" fill="none"/>',
        ],
        z: [0, 1],
      },
    ],
  },
  {
    id: 'q98_bananaleaf_kayak',
    opts: ['Chiếc lá chuối xanh', 'Thuyền chèo Kayak', 'Trái đậu que', 'Cái võng xanh'],
    ok: 1,
    lure: [0, 3],
    why: 'Dải dài nhọn hai đầu màu xanh lá có khoang hở giữa nhìn như chiếc lá chuối rách, nhưng gắn người đội nón cầm mái dầm chèo trên sông thì là Thuyền Kayak!',
    quip: 'Chiếc lá chuối này chở người băng băng vượt thác luôn!',
    stages: [
      {
        cam: [44, 52, 152, 76],
        art: [
          '<path d="M38 98 Q120 74 202 98 Q120 120 38 98 Z" fill="url(#gGn)"/>',
          '<ellipse cx="120" cy="94" rx="26" ry="8" fill="url(#gDk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [28, 36, 184, 102],
        art: [
          '<circle cx="120" cy="70" r="10" fill="url(#gYe)"/>',
          '<rect x="112" y="80" width="16" height="14" rx="3" fill="url(#gRd)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [14, 16, 212, 128],
        art: [
          '<line x1="88" y1="62" x2="152" y2="112"/>',
          '<ellipse cx="86" cy="60" rx="10" ry="4" transform="rotate(-38 86 60)" fill="url(#gOr)"/><ellipse cx="154" cy="114" rx="10" ry="4" transform="rotate(-38 154 114)" fill="url(#gOr)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M22 108 Q54 100 86 108 T150 108 T218 108 L218 144 L22 144 Z" fill="url(#gBl)"/>',
        ],
        z: [3],
      },
    ],
  },
  {
    id: 'q99_gacfruit_pufferfish',
    opts: ['Trái gấc đỏ gai', 'Con cá nóc phồng mình', 'Trái sầu riêng đỏ', 'Quả cầu gai'],
    ok: 1,
    lure: [0, 2],
    why: 'Quả cầu tròn màu cam đỏ mọc đầy gai nhọn ngắn tưởng trái gấc nấu xôi ngày Tết, nhưng thò ra đôi mắt tròn xoe, cái mỏ chu và đuôi vây thì là Con cá nóc!',
    quip: 'Trái gấc này nấu xôi không nổi mà giận lên là phồng to như quả bóng!',
    stages: [
      {
        cam: [62, 30, 116, 98],
        art: [
          '<circle cx="120" cy="80" r="40" fill="url(#gOr)"/>',
          '<path d="M120 40 L120 28 M120 120 L120 132 M80 80 L68 80 M160 80 L172 80 M92 52 L84 44 M148 52 L156 44 M92 108 L84 116 M148 108 L156 116" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 20, 152, 118],
        art: [
          '<path d="M84 96 A40 40 0 0 0 156 96 Q120 88 84 96 Z" fill="url(#gCr)"/>',
        ],
        z: [2],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<circle cx="102" cy="70" r="7" fill="url(#gWh)"/><circle cx="100" cy="70" r="3" fill="url(#gDk)"/>',
          '<ellipse cx="80" cy="84" rx="5" ry="4" fill="url(#gPk)"/>',
          '<polygon points="160,76 178,66 178,94 160,84" fill="url(#gYe)"/>',
        ],
        z: [3, 3, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="56" cy="64" r="4" fill="url(#gBl)"/><circle cx="46" cy="48" r="6" fill="url(#gBl)"/><circle cx="58" cy="34" r="7" fill="url(#gBl)"/>',
          '<polygon points="122,78 134,72 134,88" fill="url(#gYe)"/>',
        ],
        z: [0, 3],
      },
    ],
  },
  {
    id: 'q100_cookiebox_robot',
    opts: ['Hộp bánh quy thiếc', 'Chú Robot cổ điển', 'Cái lò vi sóng', 'Tủ lạnh mini'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối hộp vuông màu bạc có khung chữ nhật giữa bụng nhìn tưởng hộp bánh quy bơ hay lò vi sóng, nhưng gắn đầu vuông, mắt đèn và ăng-ten thì là Chú Robot!',
    quip: 'Mở bụng Robot này ra biết đâu có kim chỉ may đồ như hộp bánh quy!',
    stages: [
      {
        cam: [62, 46, 116, 86],
        art: [
          '<rect x="82" y="64" width="76" height="62" rx="6" fill="url(#gSt)"/>',
          '<rect x="96" y="76" width="48" height="34" rx="4" fill="url(#gBl)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 18, 152, 122],
        art: [
          '<rect x="92" y="24" width="56" height="36" rx="6" fill="url(#gSt)"/>',
          '<circle cx="108" cy="40" r="5" fill="url(#gYe)"/><circle cx="132" cy="40" r="5" fill="url(#gYe)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<line x1="120" y1="24" x2="120" y2="10"/><circle cx="120" cy="10" r="4" fill="url(#gRd)"/>',
          '<path d="M82 78 L60 78 L60 100 M158 78 L180 78 L180 100" fill="none"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="96" y="126" width="14" height="18" rx="3" fill="url(#gDk)"/><rect x="130" y="126" width="14" height="18" rx="3" fill="url(#gDk)"/>',
          '<path d="M108 50 L132 50" fill="none"/>',
          '<path d="M102 92 L114 86 L124 98 L138 88" fill="none"/>',
        ],
        z: [0, 3, 3],
      },
    ],
  },
];

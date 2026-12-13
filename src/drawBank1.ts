import type { DrawQuestionDef } from './drawQuestions';

export const DRAW_BANK_1: DrawQuestionDef[] = [
  {
    id: 'q21_carrot_rocket',
    opts: ['Củ cà rốt', 'Tên lửa vũ trụ', 'Cây kem cam', 'Ngọn đuốc'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân thuôn dài màu cam rực với chóp nhọn phía trên giống hệt củ cà rốt, nhưng nét cuối mọc ra cửa sổ tròn, vây đuôi và ngọn lửa phóng lên trời!',
    quip: 'Củ cà rốt này không đem hầm xương mà bay thẳng lên sao Hỏa!',
    stages: [
      {
        cam: [72, 24, 96, 102],
        art: [
          '<path d="M120 22 C100 48 94 86 98 118 L142 118 C146 86 140 48 120 22 Z" fill="url(#gOr)"/>',
          '<path d="M104 62 L116 62 M124 82 L138 82 M102 98 L114 98" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [48, 16, 144, 124],
        art: [
          '<path d="M105 46 Q120 52 135 46" fill="none"/>',
          '<circle cx="120" cy="72" r="12" fill="url(#gBl)"/>',
          '<circle cx="120" cy="72" r="15" fill="none"/>',
        ],
        z: [2, 3, 3],
      },
      {
        cam: [24, 10, 192, 140],
        art: [
          '<polygon points="97,94 74,126 98,118" fill="url(#gRd)"/>',
          '<polygon points="143,94 166,126 142,118" fill="url(#gRd)"/>',
          '<rect x="108" y="118" width="24" height="8" rx="2" fill="url(#gDk)"/>',
        ],
        z: [1, 1, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M110 126 L104 148 L120 138 L136 148 L130 126 Z" fill="url(#gYe)"/>',
          '<circle cx="56" cy="36" r="2.5" fill="url(#gWh)"/><circle cx="184" cy="44" r="2.5" fill="url(#gWh)"/><circle cx="196" cy="96" r="2" fill="url(#gYe)"/>',
        ],
        z: [2, 1],
      },
    ],
  },
  {
    id: 'q22_tomato_ladybug',
    opts: ['Quả cà chua bi', 'Con bọ rùa đỏ', 'Quả dâu tây', 'Chiếc cúc áo'],
    ok: 1,
    lure: [0, 2],
    why: 'Hình tròn đỏ mọng có vài chấm sẫm ở giữa nhìn y như quả cà chua chín, nhưng khi thò đầu đen, đôi râu cong và 6 cái chân thì hóa ra chú bọ rùa!',
    quip: 'Suýt nữa đem chú bọ rùa này đi xào trứng rồi!',
    stages: [
      {
        cam: [64, 34, 112, 92],
        art: [
          '<circle cx="120" cy="84" r="40" fill="url(#gRd)"/>',
          '<circle cx="104" cy="74" r="5" fill="url(#gDk)"/><circle cx="136" cy="76" r="5" fill="url(#gDk)"/><circle cx="110" cy="98" r="4" fill="url(#gDk)"/><circle cx="132" cy="96" r="4" fill="url(#gDk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 24, 152, 112],
        art: [
          '<line x1="120" y1="54" x2="120" y2="124"/>',
          '<path d="M98 52 C108 42 132 42 142 52 Z" fill="url(#gDk)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<path d="M84 68 L66 58 M80 86 L62 88 M86 104 L70 118 M156 68 L174 58 M160 86 L178 88 M154 104 L170 118" fill="none"/>',
        ],
        z: [1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M112 44 C106 32 96 28 92 32 M128 44 C134 32 144 28 148 32" fill="none"/>',
          '<circle cx="113" cy="46" r="2.2" fill="url(#gWh)"/><circle cx="127" cy="46" r="2.2" fill="url(#gWh)"/>',
          '<ellipse cx="120" cy="134" rx="72" ry="12" fill="url(#gGn)"/>',
        ],
        z: [3, 4, 0],
      },
    ],
  },
  {
    id: 'q23_broccoli_tree',
    opts: ['Bông cải xanh', 'Cây cổ thụ trên đồi', 'Đám mây xanh', 'Bụi rậm'],
    ok: 1,
    lure: [0, 3],
    why: 'Cụm tán xanh xù tròn xếp chồng trên thân màu nhạt cực giống cây súp lơ xanh, nhưng thân gỗ to đùng kèm tổ chim và thảm cỏ thì đích thị là cây cổ thụ!',
    quip: 'Ai đang ăn kiêng nhìn cái gì cũng ra bông cải luộc!',
    stages: [
      {
        cam: [54, 18, 132, 92],
        art: [
          '<circle cx="94" cy="64" r="24" fill="url(#gGn)"/><circle cx="146" cy="64" r="24" fill="url(#gGn)"/><circle cx="120" cy="48" r="28" fill="url(#gGn)"/><circle cx="120" cy="72" r="26" fill="url(#gGn)"/>',
        ],
        z: [2],
      },
      {
        cam: [38, 14, 164, 118],
        art: [
          '<path d="M108 82 L104 134 L136 134 L132 82 Z" fill="url(#gBr)"/>',
        ],
        z: [1],
      },
      {
        cam: [20, 10, 200, 140],
        art: [
          '<path d="M104 134 C94 142 84 144 76 144 M136 134 C146 142 156 144 164 144" fill="none"/>',
          '<ellipse cx="120" cy="112" rx="6" ry="8" fill="url(#gDk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M24 144 Q120 124 216 144 L216 156 L24 156 Z" fill="url(#gGn)"/>',
          '<circle cx="148" cy="30" r="8" fill="url(#gRd)"/>',
          '<path d="M168 38 Q174 32 180 38 Q186 32 192 38" fill="none"/>',
        ],
        z: [0, 3, 3],
      },
    ],
  },
  {
    id: 'q24_cherry_headphones',
    opts: ['Cặp trái cherry', 'Tai nghe chụp đầu', 'Quả tạ đôi', 'Cặp kính râm'],
    ok: 1,
    lure: [0, 2],
    why: 'Hai quả tròn đỏ mọng treo dưới vòm cong ở giữa tưởng chừng cặp trái cherry đỏ au, nhưng phần đệm da êm và dây cắm audio lộ rõ chiếc tai nghe!',
    quip: 'Cặp cherry này đeo lên tai nghe nhạc remix cực bốc!',
    stages: [
      {
        cam: [54, 48, 132, 92],
        art: [
          '<circle cx="84" cy="102" r="24" fill="url(#gRd)"/><circle cx="156" cy="102" r="24" fill="url(#gRd)"/>',
          '<path d="M84 78 Q120 34 156 78" fill="none"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [36, 24, 168, 120],
        art: [
          '<path d="M74 84 C74 32 166 32 166 84" fill="none"/>',
          '<rect x="92" y="90" width="12" height="24" rx="5" fill="url(#gDk)"/><rect x="136" y="90" width="12" height="24" rx="5" fill="url(#gDk)"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [18, 12, 204, 136],
        art: [
          '<path d="M92 38 C110 28 130 28 148 38" fill="none"/>',
          '<circle cx="78" cy="102" r="8" fill="url(#gSt)"/><circle cx="162" cy="102" r="8" fill="url(#gSt)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M84 126 C84 148 112 150 132 138 L152 138" fill="none"/>',
          '<rect x="152" y="135" width="12" height="6" rx="1" fill="url(#gYe)"/>',
          '<text x="40" y="54" font-size="16">🎵</text><text x="184" y="52" font-size="16">🎶</text>',
        ],
        z: [4, 4, 4],
      },
    ],
  },
  {
    id: 'q25_milktea_fishbowl',
    opts: ['Ly trà sữa trân châu', 'Bình cá cảnh tròn', 'Chậu cây thủy sinh', 'Cái bình thủy'],
    ok: 1,
    lure: [0],
    why: 'Bình tròn màu trà sữa có nhiều viên tròn đen dưới đáy nhìn y hệt ly trà sữa trân châu đường đen, nhưng hóa ra là bể cá tròn có sỏi đen và chú cá cam tung tăng!',
    quip: 'Hút nhầm viên sỏi trong bể cá là đi nguyên hàm răng nha!',
    stages: [
      {
        cam: [58, 36, 124, 98],
        art: [
          '<circle cx="120" cy="88" r="44" fill="url(#gBl)"/>',
          '<circle cx="96" cy="116" r="5" fill="url(#gDk)"/><circle cx="108" cy="120" r="6" fill="url(#gDk)"/><circle cx="122" cy="118" r="5" fill="url(#gDk)"/><circle cx="134" cy="120" r="6" fill="url(#gDk)"/><circle cx="144" cy="115" r="5" fill="url(#gDk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [40, 20, 160, 122],
        art: [
          '<ellipse cx="120" cy="48" rx="30" ry="7" fill="url(#gWh)"/>',
          '<path d="M84 72 Q120 64 156 72" fill="none"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [20, 10, 200, 140],
        art: [
          '<path d="M94 114 C88 98 98 86 92 74 M144 114 C150 96 142 84 148 74" fill="none"/>',
          '<rect x="92" y="132" width="56" height="8" rx="4" fill="url(#gWd)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<ellipse cx="118" cy="86" rx="14" ry="9" fill="url(#gOr)"/>',
          '<polygon points="131,86 144,76 144,96" fill="url(#gOr)"/>',
          '<circle cx="110" cy="84" r="2.2" fill="url(#gDk)"/>',
          '<circle cx="100" cy="70" r="2.5" fill="url(#gWh)"/><circle cx="104" cy="60" r="3.5" fill="url(#gWh)"/>',
        ],
        z: [4, 4, 5, 4],
      },
    ],
  },
  {
    id: 'q26_donut_lifebuoy',
    opts: ['Bánh Donut phủ kem', 'Phao cứu sinh biển', 'Bánh xe ô tô', 'Cái vòng đeo tay'],
    ok: 1,
    lure: [0],
    why: 'Vòng tròn phủ đường màu cam trắng có lỗ ở giữa nhìn thèm rỏ dãi tưởng bánh Donut, nhưng khi đặt trên sóng biển kèm dây thừng buộc quanh thì là phao cứu sinh!',
    quip: 'Đang bơi mà cắn nhầm chiếc phao này là chìm luôn á!',
    stages: [
      {
        cam: [56, 30, 128, 100],
        art: [
          '<circle cx="120" cy="80" r="44" fill="url(#gWh)"/>',
          '<circle cx="120" cy="80" r="18" fill="url(#gCr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [40, 20, 160, 118],
        art: [
          '<path d="M108 38 L112 62 L128 62 L132 38 Z" fill="url(#gRd)"/>',
          '<path d="M108 122 L112 98 L128 98 L132 122 Z" fill="url(#gRd)"/>',
          '<path d="M78 68 L102 72 L102 88 L78 92 Z" fill="url(#gRd)"/>',
          '<path d="M162 68 L138 72 L138 88 L162 92 Z" fill="url(#gRd)"/>',
        ],
        z: [2, 2, 2, 2],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<path d="M72 80 C72 48 92 32 120 32 C148 32 168 48 168 80 C168 112 148 128 120 128 C92 128 72 112 72 80" fill="none"/>',
        ],
        z: [3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="120" cy="80" r="18" fill="url(#gBl)"/>',
          '<path d="M22 126 Q54 112 86 126 T150 126 T218 126 L218 150 L22 150 Z" fill="url(#gBl)"/>',
        ],
        z: [2, 4],
      },
    ],
  },
  {
    id: 'q27_cheese_sailboat',
    opts: ['Miếng phô mai lỗ', 'Thuyền buồm trên biển', 'Miếng bánh Pizza', 'Biển báo giao thông'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối tam giác màu vàng có vài lỗ tròn bên trong giống hệt miếng phô mai Thụy Sĩ, nhưng dựng thêm cột gỗ và thân tàu lướt sóng thì thành cánh buồm!',
    quip: 'Phô mai này biết dong buồm ra khơi luôn!',
    stages: [
      {
        cam: [62, 24, 116, 92],
        art: [
          '<polygon points="82,102 158,102 114,28" fill="url(#gYe)"/>',
          '<circle cx="114" cy="78" r="6" fill="url(#gOr)"/><circle cx="130" cy="90" r="4" fill="url(#gOr)"/><circle cx="104" cy="92" r="3.5" fill="url(#gOr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 16, 152, 118],
        art: [
          '<line x1="114" y1="22" x2="114" y2="114"/>',
          '<polygon points="114,34 80,100 110,100" fill="url(#gWh)"/>',
        ],
        z: [3, 1],
      },
      {
        cam: [22, 10, 196, 138],
        art: [
          '<polygon points="62,114 178,114 162,134 78,134" fill="url(#gBr)"/>',
        ],
        z: [2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M22 134 Q54 122 86 134 T150 134 T218 134 L218 152 L22 152 Z" fill="url(#gBl)"/>',
          '<polygon points="114,22 134,27 114,32" fill="url(#gRd)"/>',
        ],
        z: [3, 3],
      },
    ],
  },
  {
    id: 'q28_chili_shrimp',
    opts: ['Trái ớt đỏ cay', 'Con tôm luộc chín', 'Trái chuối đỏ', 'Cái sừng bò'],
    ok: 1,
    lure: [0],
    why: 'Thân cong thon nhọn màu đỏ au có cuống xanh lục đầu trên giống hệt trái ớt hiểm, nhưng hiện ra các đốt vỏ, đôi râu dài và cái đuôi xòe thì là con tôm luộc!',
    quip: 'Cắn nhầm con tôm này không cay mà lại ngọt thịt chấm muối tiêu chanh!',
    stages: [
      {
        cam: [54, 34, 132, 92],
        art: [
          '<path d="M74 58 C108 38 154 54 164 96 C168 112 154 122 142 114 C136 86 108 72 78 78 Z" fill="url(#gRd)"/>',
        ],
        z: [1],
      },
      {
        cam: [36, 22, 168, 114],
        art: [
          '<path d="M104 52 L100 74 M124 58 L114 78 M142 70 L128 88 M154 88 L138 100" fill="none"/>',
        ],
        z: [2],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<polygon points="142,114 128,132 146,128 154,136 154,116" fill="url(#gOr)"/>',
          '<path d="M112 80 L106 96 M124 88 L118 104 M134 98 L126 112" fill="none"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="84" cy="64" r="3.5" fill="url(#gDk)"/>',
          '<path d="M74 62 C52 54 38 72 34 96 M74 68 C56 70 46 86 46 106" fill="none"/>',
          '<ellipse cx="120" cy="142" rx="76" ry="10" fill="url(#gWh)"/>',
        ],
        z: [3, 3, 0],
      },
    ],
  },
  {
    id: 'q29_cloud_sheep',
    opts: ['Đám mây trắng', 'Con cừu bông', 'Cây kẹo bông gòn', 'Đống bọt xà phòng'],
    ok: 1,
    lure: [0, 2],
    why: 'Cụm viền cong bồng bềnh trắng muốt y như đám mây trôi giữa trời, nhưng khi thò cái đầu đen, hai tai rủ và 4 chân lon ton thì là chú cừu trắng!',
    quip: 'Đám mây này biết kêu be be ăn cỏ trên đồng!',
    stages: [
      {
        cam: [54, 34, 132, 86],
        art: [
          '<circle cx="88" cy="80" r="24" fill="url(#gWh)"/><circle cx="114" cy="64" r="26" fill="url(#gWh)"/><circle cx="144" cy="70" r="24" fill="url(#gWh)"/><circle cx="152" cy="92" r="22" fill="url(#gWh)"/><circle cx="120" cy="94" r="24" fill="url(#gWh)"/><circle cx="94" cy="94" r="20" fill="url(#gWh)"/>',
        ],
        z: [1],
      },
      {
        cam: [36, 22, 168, 114],
        art: [
          '<ellipse cx="78" cy="84" rx="18" ry="14" fill="url(#gDk)"/>',
          '<ellipse cx="64" cy="88" rx="6" ry="10" fill="url(#gDk)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<rect x="92" y="108" width="8" height="24" rx="3" fill="url(#gDk)"/><rect x="112" y="110" width="8" height="22" rx="3" fill="url(#gDk)"/><rect x="136" y="110" width="8" height="22" rx="3" fill="url(#gDk)"/><rect x="152" y="108" width="8" height="24" rx="3" fill="url(#gDk)"/>',
        ],
        z: [0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="72" cy="80" r="3" fill="url(#gWh)"/>',
          '<path d="M24 134 Q120 122 216 134 L216 154 L24 154 Z" fill="url(#gGn)"/>',
          '<circle cx="182" cy="138" r="4" fill="url(#gYe)"/>',
        ],
        z: [3, 0, 2],
      },
    ],
  },
  {
    id: 'q30_soccer_panda',
    opts: ['Quả bóng đá', 'Con gấu trúc', 'Cái đồng hồ tròn', 'Bánh Oreo'],
    ok: 1,
    lure: [0],
    why: 'Khối tròn trắng điểm các mảng đen đối xứng nhìn thoáng qua tưởng quả bóng đá, nhưng thêm hai tai tròn đen và thân cầm cành trúc thì đích thị gấu trúc Panda!',
    quip: 'Quả bóng đá này chỉ thích ngồi gặm tre chứ không chịu cho ai sút đâu!',
    stages: [
      {
        cam: [64, 24, 112, 92],
        art: [
          '<circle cx="120" cy="68" r="36" fill="url(#gWh)"/>',
          '<ellipse cx="104" cy="64" rx="9" ry="11" fill="url(#gDk)"/><ellipse cx="136" cy="64" rx="9" ry="11" fill="url(#gDk)"/>',
          '<ellipse cx="120" cy="78" rx="6" ry="4" fill="url(#gDk)"/>',
        ],
        z: [1, 2, 2],
      },
      {
        cam: [44, 14, 152, 114],
        art: [
          '<circle cx="88" cy="38" r="13" fill="url(#gDk)"/><circle cx="152" cy="38" r="13" fill="url(#gDk)"/>',
          '<circle cx="104" cy="64" r="3" fill="url(#gWh)"/><circle cx="136" cy="64" r="3" fill="url(#gWh)"/>',
        ],
        z: [0, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<ellipse cx="120" cy="118" rx="36" ry="26" fill="url(#gWh)"/>',
          '<ellipse cx="86" cy="112" rx="12" ry="16" fill="url(#gDk)"/><ellipse cx="154" cy="112" rx="12" ry="16" fill="url(#gDk)"/>',
        ],
        z: [0, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="158" y="42" width="7" height="96" rx="2" fill="url(#gGn)"/>',
          '<path d="M165 64 L182 54 L172 70 Z M158 84 L142 74 L152 90 Z" fill="url(#gGn)"/>',
        ],
        z: [3, 3],
      },
    ],
  },
  {
    id: 'q31_lollipop_snail',
    opts: ['Cây kẹo mút xoắn', 'Con ốc sên', 'Bánh quế cuộn', 'Cái vỏ sò'],
    ok: 1,
    lure: [0],
    why: 'Vòng xoắn ốc màu cam nâu rực rỡ ở giai đoạn đầu nhìn không khác gì cây kẹo mút, nhưng thò phần thân mềm cùng đôi râu mắt bò trên lá thì là chú ốc sên!',
    quip: 'Ai chốt kẹo mút coi chừng liếm nhầm vỏ ốc sên ngoài vườn!',
    stages: [
      {
        cam: [62, 28, 116, 94],
        art: [
          '<circle cx="114" cy="76" r="36" fill="url(#gOr)"/>',
          '<path d="M114 76 C122 76 122 66 112 66 C100 66 100 86 116 86 C134 86 136 56 110 54 C88 54 84 92 108 98" fill="none"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [40, 22, 160, 116],
        art: [
          '<path d="M68 118 C82 100 132 98 164 102 C178 104 184 114 176 122 C156 128 90 128 68 118 Z" fill="url(#gSk)"/>',
        ],
        z: [1],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<line x1="166" y1="102" x2="174" y2="78"/><line x1="174" y1="104" x2="188" y2="82"/>',
          '<circle cx="174" cy="76" r="4" fill="url(#gWh)"/><circle cx="188" cy="80" r="4" fill="url(#gWh)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="174" cy="76" r="1.8" fill="url(#gDk)"/><circle cx="188" cy="80" r="1.8" fill="url(#gDk)"/>',
          '<path d="M24 126 Q120 116 216 126 L204 142 Q120 134 36 142 Z" fill="url(#gGn)"/>',
        ],
        z: [4, 0],
      },
    ],
  },
  {
    id: 'q32_onion_spinningtop',
    opts: ['Củ hành tây tím', 'Con quay đồ chơi', 'Củ tỏi tím', 'Chùm bong bóng'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân tròn phình sọc tím có chóp nhọn phía trên nhìn y hệt củ hành tím, nhưng khi mọc thêm tay cầm xoay và mũi sắt nhọn quay tít thì là con quay (con cù)!',
    quip: 'Củ hành này không làm cay mắt mà xoay chóng mặt luôn!',
    stages: [
      {
        cam: [62, 34, 116, 92],
        art: [
          '<path d="M120 34 C94 52 80 74 84 96 C88 112 104 118 120 118 C136 118 152 112 156 96 C160 74 146 52 120 34 Z" fill="url(#gPu)"/>',
          '<path d="M104 48 C96 72 96 96 106 116 M136 48 C144 72 144 96 134 116 M120 36 L120 118" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 22, 152, 116],
        art: [
          '<rect x="114" y="18" width="12" height="18" rx="4" fill="url(#gYe)"/>',
          '<ellipse cx="120" cy="86" rx="40" ry="9" fill="url(#gYe)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<polygon points="114,118 126,118 120,138" fill="url(#gSt)"/>',
        ],
        z: [1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M80 134 Q120 144 160 134 M90 142 Q120 150 150 142" fill="none"/>',
          '<path d="M62 72 Q54 84 62 96 M178 72 Q186 84 178 96" fill="none"/>',
        ],
        z: [4, 4],
      },
    ],
  },
  {
    id: 'q33_kiwi_bicyclewheel',
    opts: ['Trái kiwi cắt đôi', 'Chiếc xe đạp', 'Đồng hồ treo tường', 'Cái quạt nan'],
    ok: 1,
    lure: [0],
    why: 'Vòng tròn viền nâu lõi xanh có các tia tỏa đều từ tâm trắng nhìn tưởng lát kiwi cắt đôi, nhưng gắn thêm khung sườn, yên xe và bánh trước thì thành chiếc xe đạp!',
    quip: 'Chiếc xe đạp màu kiwi này chạy ngoài đường nhìn ngon mắt ghê!',
    stages: [
      {
        cam: [32, 56, 94, 88],
        art: [
          '<circle cx="78" cy="100" r="32" fill="url(#gBr)"/>',
          '<circle cx="78" cy="100" r="24" fill="url(#gGn)"/>',
          '<circle cx="78" cy="100" r="7" fill="url(#gCr)"/>',
        ],
        z: [1, 2, 3],
      },
      {
        cam: [20, 44, 120, 108],
        art: [
          '<path d="M78 76 L78 124 M54 100 L102 100 M61 83 L95 117 M95 83 L61 117" fill="none"/>',
        ],
        z: [3],
      },
      {
        cam: [14, 24, 186, 128],
        art: [
          '<circle cx="164" cy="100" r="30" fill="none"/>',
          '<path d="M78 100 L114 100 L144 62 L98 62 Z M144 62 L164 100 M114 100 L96 52" fill="none"/>',
        ],
        z: [4, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="86" y="48" width="20" height="6" rx="3" fill="url(#gDk)"/>',
          '<path d="M140 52 L152 52 L156 58" fill="none"/>',
          '<path d="M24 134 L216 134" fill="none"/>',
        ],
        z: [5, 5, 1],
      },
    ],
  },
  {
    id: 'q34_worm_noodles',
    opts: ['Con giun đất', 'Tô mì nóng hổi', 'Sợi dây thừng', 'Con rắn vàng'],
    ok: 1,
    lure: [0, 2],
    why: 'Những đường ống tròn màu vàng nâu uốn lượn xoắn xuýt nhìn y như mấy chú giun đất, nhưng đặt đôi đũa gắp lên từ chiếc tô sứ thì là tô mì thơm lừng!',
    quip: 'Nhìn thành giun đất là hết dám húp nước lèo luôn!',
    stages: [
      {
        cam: [62, 24, 116, 92],
        art: [
          '<path d="M92 40 C84 58 102 68 94 88 C88 102 104 114 96 124" fill="none"/>',
          '<path d="M114 36 C124 54 106 72 118 90 C128 106 112 118 122 126" fill="none"/>',
          '<path d="M136 42 C128 60 146 74 138 94 C132 108 144 116 136 124" fill="none"/>',
        ],
        z: [2, 2, 2],
      },
      {
        cam: [44, 16, 152, 116],
        art: [
          '<path d="M90 42 C96 34 140 34 142 44" fill="none"/>',
          '<path d="M84 96 L156 96 L146 126 L94 126 Z" fill="url(#gRd)"/>',
        ],
        z: [3, 1],
      },
      {
        cam: [22, 10, 196, 138],
        art: [
          '<line x1="88" y1="36" x2="188" y2="18"/><line x1="88" y1="44" x2="188" y2="30"/>',
        ],
        z: [4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M74 96 A46 34 0 0 0 166 96 Z" fill="url(#gRd)"/>',
          '<ellipse cx="120" cy="96" rx="46" ry="8" fill="url(#gYe)"/>',
          '<circle cx="104" cy="94" r="5" fill="url(#gGn)"/><circle cx="136" cy="95" r="6" fill="url(#gPk)"/>',
        ],
        z: [3, 1, 2],
      },
    ],
  },
  {
    id: 'q35_starfruit_starfish',
    opts: ['Lát khế chua', 'Con sao biển', 'Ngôi sao giấy', 'Bông hoa mai'],
    ok: 1,
    lure: [0, 3],
    why: 'Hình 5 cánh vàng cam viền dày ở giữa nhìn y hệt lát trái khế cắt ngang, nhưng đặt trên bãi cát biển kèm vỏ sò và mắt tròn thì là chú sao biển!',
    quip: 'Lát khế này không nấu canh chua được mà biết bò dưới biển!',
    stages: [
      {
        cam: [60, 28, 120, 96],
        art: [
          '<polygon points="120,28 134,62 170,66 142,90 150,126 120,106 90,126 98,90 70,66 106,62" fill="url(#gOr)"/>',
        ],
        z: [2],
      },
      {
        cam: [42, 18, 156, 120],
        art: [
          '<circle cx="120" cy="64" r="2.5" fill="url(#gYe)"/><circle cx="120" cy="78" r="2.5" fill="url(#gYe)"/><circle cx="104" cy="74" r="2.5" fill="url(#gYe)"/><circle cx="136" cy="74" r="2.5" fill="url(#gYe)"/><circle cx="104" cy="102" r="2.5" fill="url(#gYe)"/><circle cx="136" cy="102" r="2.5" fill="url(#gYe)"/>',
        ],
        z: [3],
      },
      {
        cam: [22, 10, 196, 138],
        art: [
          '<circle cx="112" cy="76" r="4" fill="url(#gWh)"/><circle cx="128" cy="76" r="4" fill="url(#gWh)"/>',
          '<circle cx="112" cy="76" r="1.8" fill="url(#gDk)"/><circle cx="128" cy="76" r="1.8" fill="url(#gDk)"/>',
          '<path d="M114 86 Q120 92 126 86" fill="none"/>',
        ],
        z: [4, 5, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M18 122 Q120 108 222 122 L222 152 L18 152 Z" fill="url(#gWf)"/>',
          '<path d="M178 130 C178 118 196 118 196 130 Z" fill="url(#gPk)"/>',
          '<path d="M36 42 Q54 32 72 42 T108 42" fill="none"/>',
        ],
        z: [0, 2, 1],
      },
    ],
  },
  {
    id: 'q36_conicalhat_volcano',
    opts: ['Cái nón lá Việt Nam', 'Ngọn núi lửa phun trào', 'Mái nhà tranh', 'Cây thông khô'],
    ok: 1,
    lure: [0, 2],
    why: 'Chóp tam giác nâu vàng sọc chéo nhìn không khác gì chiếc nón lá đội đầu, nhưng đỉnh núi toác miệng phun nham thạch đỏ rực và cột khói xám!',
    quip: 'Đội cái nón lá này lên đầu là cháy tóc luôn đó!',
    stages: [
      {
        cam: [54, 46, 132, 90],
        art: [
          '<polygon points="48,130 102,54 138,54 192,130" fill="url(#gBr)"/>',
          '<path d="M84 82 L156 82 M68 106 L172 106" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [36, 30, 168, 114],
        art: [
          '<path d="M102 54 Q112 64 120 56 Q128 64 138 54" fill="url(#gOr)"/>',
        ],
        z: [3],
      },
      {
        cam: [18, 14, 204, 136],
        art: [
          '<path d="M106 54 C100 34 114 22 120 38 C126 22 140 34 134 54 Z" fill="url(#gRd)"/>',
          '<path d="M114 56 L104 92 L116 98 L124 64 Z" fill="url(#gOr)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="106" cy="24" r="10" fill="url(#gSt)"/><circle cx="122" cy="18" r="12" fill="url(#gSt)"/><circle cx="138" cy="24" r="9" fill="url(#gSt)"/>',
          '<circle cx="88" cy="36" r="4" fill="url(#gRd)"/><circle cx="154" cy="38" r="4" fill="url(#gOr)"/>',
        ],
        z: [1, 4],
      },
    ],
  },
  {
    id: 'q37_milkbox_house',
    opts: ['Hộp sữa tươi tiệt trùng', 'Ngôi nhà có ống khói', 'Cục tẩy gôm', 'Thùng thư'],
    ok: 1,
    lure: [0, 3],
    why: 'Khối đứng màu trắng xanh có chóp tam giác đỏ ở trên nhìn y hệt hộp sữa tươi quen thuộc, nhưng khi trổ cửa gỗ, cửa sổ và ống khói bốc khói thì là ngôi nhà!',
    quip: 'Hộp sữa 180ml này đủ cho cả gia đình dọn vô ở luôn!',
    stages: [
      {
        cam: [62, 28, 116, 102],
        art: [
          '<rect x="76" y="68" width="88" height="64" fill="url(#gWh)"/>',
          '<polygon points="70,68 120,30 170,68" fill="url(#gRd)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 18, 152, 122],
        art: [
          '<rect x="88" y="84" width="22" height="22" rx="2" fill="url(#gBl)"/>',
          '<line x1="99" y1="84" x2="99" y2="106"/><line x1="88" y1="95" x2="110" y2="95"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<rect x="124" y="92" width="24" height="40" rx="2" fill="url(#gBr)"/>',
          '<circle cx="143" cy="112" r="2.2" fill="url(#gYe)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="142" y="32" width="14" height="22" fill="url(#gDk)"/>',
          '<circle cx="149" cy="22" r="6" fill="url(#gSt)"/><circle cx="158" cy="14" r="8" fill="url(#gSt)"/>',
          '<path d="M22 132 L218 132" fill="none"/>',
          '<circle cx="48" cy="122" r="12" fill="url(#gGn)"/><circle cx="192" cy="122" r="12" fill="url(#gGn)"/>',
        ],
        z: [1, 1, 2, 2],
      },
    ],
  },
  {
    id: 'q38_popsicle_pingpong',
    opts: ['Cây kem que vị dâu', 'Vợt bóng bàn', 'Cây đàn tỳ bà', 'Cái gương cầm tay'],
    ok: 1,
    lure: [0, 3],
    why: 'Mặt bầu dục đỏ gắn liền với cán gỗ nhỏ phía dưới cực kỳ giống cây kem que dâu, nhưng thêm viền cao su và quả bóng bàn trắng bay qua lưới thì là cây vợt!',
    quip: 'Cây kem dâu này không mát lạnh mà đánh bóng bay cái vèo!',
    stages: [
      {
        cam: [66, 22, 108, 108],
        art: [
          '<ellipse cx="120" cy="68" rx="34" ry="38" fill="url(#gRd)"/>',
          '<rect x="112" y="102" width="16" height="34" rx="5" fill="url(#gWd)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [46, 16, 148, 124],
        art: [
          '<path d="M92 86 L148 86" fill="none"/>',
          '<path d="M94 86 A34 38 0 0 0 146 86 L146 96 Q120 108 94 96 Z" fill="url(#gWd)"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<line x1="112" y1="114" x2="128" y2="114"/>',
          '<circle cx="176" cy="54" r="11" fill="url(#gWh)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M162 60 Q144 68 134 66" fill="none"/>',
          '<path d="M36 138 L204 138 M120 124 L120 138" fill="none"/>',
        ],
        z: [4, 0],
      },
    ],
  },
  {
    id: 'q39_pumpkin_crab',
    opts: ['Quả bí ngô cam', 'Con cua biển càng to', 'Trái cam chín', 'Cái bánh bao chiên'],
    ok: 1,
    lure: [0, 2],
    why: 'Mai bầu tròn màu cam rực chia múi dọc nhìn y hệt quả bí ngô Halloween, nhưng mọc ra 2 càng kẹp to đùng, mắt đứng và 6 chân bò ngang thì là chú cua biển!',
    quip: 'Quả bí ngô này biết kẹp tay chứ không nấu canh bí đỏ được nha!',
    stages: [
      {
        cam: [58, 42, 124, 86],
        art: [
          '<ellipse cx="120" cy="92" rx="46" ry="30" fill="url(#gOr)"/>',
          '<path d="M104 64 C96 82 96 102 104 120 M136 64 C144 82 144 102 136 120" fill="none"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [40, 26, 160, 114],
        art: [
          '<line x1="104" y1="64" x2="100" y2="48"/><line x1="136" y1="64" x2="140" y2="48"/>',
          '<circle cx="100" cy="46" r="5" fill="url(#gWh)"/><circle cx="140" cy="46" r="5" fill="url(#gWh)"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [20, 14, 200, 134],
        art: [
          '<path d="M76 82 L58 62 C52 46 70 40 76 52 L68 58 L78 58 C84 68 82 78 76 82 Z" fill="url(#gRd)"/>',
          '<path d="M164 82 L182 62 C188 46 170 40 164 52 L172 58 L162 58 C156 68 158 78 164 82 Z" fill="url(#gRd)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M80 100 L56 112 L48 126 M86 110 L66 126 L62 138 M160 100 L184 112 L192 126 M154 110 L174 126 L178 138" fill="none"/>',
          '<circle cx="100" cy="46" r="2" fill="url(#gDk)"/><circle cx="140" cy="46" r="2" fill="url(#gDk)"/>',
          '<path d="M108 98 Q120 106 132 98" fill="none"/>',
        ],
        z: [1, 4, 3],
      },
    ],
  },
  {
    id: 'q40_icecream_snowman',
    opts: ['Ly kem 2 viên', 'Người tuyết mùa đông', 'Cây nấm tuyết', 'Con lật đật trắng'],
    ok: 1,
    lure: [0, 3],
    why: 'Hai khối cầu trắng xếp chồng lên nhau nhìn mát lạnh như hai viên kem vani, nhưng khi thêm mũi cà rốt, khăn quàng đỏ và mũ đen thì là chú Người Tuyết!',
    quip: 'Sài Gòn nóng 36 độ nên thấy gì trắng tròn cũng tưởng kem vani!',
    stages: [
      {
        cam: [66, 30, 108, 102],
        art: [
          '<circle cx="120" cy="102" r="34" fill="url(#gWh)"/>',
          '<circle cx="120" cy="56" r="24" fill="url(#gWh)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [46, 16, 148, 124],
        art: [
          '<rect x="98" y="74" width="44" height="10" rx="4" fill="url(#gRd)"/>',
          '<polygon points="124,80 138,80 144,104 128,106" fill="url(#gRd)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [24, 8, 192, 142],
        art: [
          '<rect x="96" y="30" width="48" height="6" rx="2" fill="url(#gDk)"/>',
          '<rect x="104" y="12" width="32" height="20" rx="2" fill="url(#gDk)"/>',
          '<circle cx="120" cy="96" r="3" fill="url(#gDk)"/><circle cx="120" cy="110" r="3" fill="url(#gDk)"/>',
        ],
        z: [3, 3, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="111" cy="52" r="2.8" fill="url(#gDk)"/><circle cx="129" cy="52" r="2.8" fill="url(#gDk)"/>',
          '<polygon points="120,56 120,63 142,60" fill="url(#gOr)"/>',
          '<path d="M88 94 L60 78 M68 82 L64 72 M152 94 L180 78 M172 82 L176 72" fill="none"/>',
        ],
        z: [4, 4, 1],
      },
    ],
  },
];

import type { DrawQuestionDef } from './drawQuestions';

export const DRAW_BANK_3: DrawQuestionDef[] = [
  {
    id: 'q61_coconut_extinguisher',
    opts: ['Trái dừa có ống hút', 'Bình chữa cháy mini', 'Bình nước giữ nhiệt', 'Chai tương ớt'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân trụ đỏ có vòi cong vắt ngang miệng giống hệt bình nước hay trái dừa có ống hút cong, nhưng thêm cần bóp, đồng hồ áp suất và tia bọt tuyết thì là Bình chữa cháy!',
    quip: 'Hút nhầm bọt bình chữa cháy là hết bán hàng luôn nha!',
    stages: [
      {
        cam: [64, 30, 112, 102],
        art: [
          '<rect x="92" y="48" width="52" height="84" rx="18" fill="url(#gRd)"/>',
          '<path d="M126 36 C152 36 158 58 156 96" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 18, 152, 120],
        art: [
          '<rect x="110" y="34" width="16" height="16" rx="2" fill="url(#gDk)"/>',
          '<path d="M104 34 L128 24 M104 38 L128 38" fill="none"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<polygon points="150,94 166,94 172,112 146,112" fill="url(#gDk)"/>',
          '<circle cx="118" cy="42" r="5" fill="url(#gWh)"/>',
          '<rect x="102" y="74" width="32" height="30" rx="3" fill="url(#gYe)"/>',
        ],
        z: [3, 4, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="178" cy="118" r="6" fill="url(#gWh)"/><circle cx="192" cy="124" r="9" fill="url(#gWh)"/><circle cx="206" cy="118" r="7" fill="url(#gWh)"/>',
          '<polygon points="118,80 112,92 120,92 116,100 126,88 118,88" fill="url(#gRd)"/>',
        ],
        z: [4, 3],
      },
    ],
  },
  {
    id: 'q62_peas_caterpillar',
    opts: ['Đậu Hà Lan trong vỏ', 'Con sâu róm xanh', 'Chùm nho xanh', 'Chuỗi hạt ngọc'],
    ok: 1,
    lure: [0, 2],
    why: 'Những viên tròn xanh lục xếp thành hàng nối đuôi nhau nhìn y như quả đậu Hà Lan hay chùm nho xanh, nhưng thò 2 râu, mắt tròn và đôi chân bò trên cành thì là con sâu!',
    quip: 'Đậu Hà Lan này biết trườn lên cành cây ăn lá luôn!',
    stages: [
      {
        cam: [52, 46, 136, 84],
        art: [
          '<circle cx="78" cy="92" r="16" fill="url(#gGn)"/><circle cx="102" cy="86" r="17" fill="url(#gGn)"/><circle cx="128" cy="88" r="17" fill="url(#gGn)"/><circle cx="152" cy="94" r="16" fill="url(#gGn)"/>',
        ],
        z: [1],
      },
      {
        cam: [36, 30, 168, 108],
        art: [
          '<circle cx="172" cy="78" r="18" fill="url(#gGn)"/>',
          '<circle cx="102" cy="86" r="5" fill="url(#gYe)"/><circle cx="128" cy="88" r="5" fill="url(#gYe)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [20, 16, 200, 128],
        art: [
          '<circle cx="178" cy="74" r="4" fill="url(#gWh)"/><circle cx="179" cy="74" r="2" fill="url(#gDk)"/>',
          '<path d="M168 60 L162 46 M178 60 L186 46" fill="none"/>',
          '<circle cx="162" cy="45" r="3" fill="url(#gYe)"/><circle cx="186" cy="45" r="3" fill="url(#gYe)"/>',
        ],
        z: [3, 3, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M74 108 L70 116 M98 104 L94 114 M124 106 L120 116 M148 110 L144 118" fill="none"/>',
          '<path d="M24 118 Q120 112 216 122" fill="none"/>',
          '<ellipse cx="52" cy="112" rx="18" ry="8" fill="url(#gGn)"/>',
        ],
        z: [0, 0, 0],
      },
    ],
  },
  {
    id: 'q63_steambun_ghost',
    opts: ['Chiếc bánh bao trắng', 'Con ma dễ thương', 'Củ tỏi trắng', 'Quả trứng gà'],
    ok: 1,
    lure: [0, 3],
    why: 'Vòm tròn trắng muốt mũm mĩm ở đỉnh nhìn thèm như cái bánh bao nóng hổi, nhưng kéo vạt bay lượn sóng và đôi mắt tròn xoe thì thành chú ma trêu người!',
    quip: 'Bánh bao này biết hù "Ú òa" lúc nửa đêm luôn!',
    stages: [
      {
        cam: [62, 28, 116, 88],
        art: [
          '<path d="M78 100 C78 48 100 34 120 34 C140 34 162 48 162 100" fill="url(#gWh)"/>',
          '<path d="M108 38 L120 44 L132 38" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 20, 152, 116],
        art: [
          '<path d="M78 100 L78 128 L92 118 L106 130 L120 118 L134 130 L148 118 L162 128 L162 100" fill="url(#gWh)"/>',
        ],
        z: [1],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<circle cx="106" cy="74" r="6" fill="url(#gDk)"/><circle cx="134" cy="74" r="6" fill="url(#gDk)"/>',
          '<ellipse cx="120" cy="92" rx="7" ry="9" fill="url(#gDk)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M78 86 C60 76 56 90 76 96 M162 86 C180 76 184 90 164 96" fill="url(#gWh)"/>',
          '<circle cx="52" cy="44" r="3" fill="url(#gYe)"/><circle cx="188" cy="48" r="3" fill="url(#gYe)"/>',
        ],
        z: [2, 1],
      },
    ],
  },
  {
    id: 'q64_orange_vinyl',
    opts: ['Lát cam cắt khoanh', 'Máy đĩa than cổ điển', 'Cái bánh xe gỗ', 'Quạt giấy tròn'],
    ok: 1,
    lure: [0, 2],
    why: 'Đĩa tròn chia múi màu cam đen đồng tâm tưởng lát cam tươi đặt lên dĩa, nhưng đặt vào hộp vuông gắn cần kim đọc đĩa và loa phát nhạc thì là Máy đĩa than!',
    quip: 'Lát cam này quay 33 vòng/phút phát nhạc bolero cực êm!',
    stages: [
      {
        cam: [54, 30, 120, 100],
        art: [
          '<circle cx="110" cy="80" r="44" fill="url(#gDk)"/>',
          '<circle cx="110" cy="80" r="16" fill="url(#gOr)"/>',
          '<circle cx="110" cy="80" r="4" fill="url(#gWh)"/>',
        ],
        z: [1, 2, 3],
      },
      {
        cam: [38, 18, 164, 122],
        art: [
          '<circle cx="110" cy="80" r="34" fill="none"/><circle cx="110" cy="80" r="26" fill="none"/>',
        ],
        z: [2],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<rect x="50" y="26" width="140" height="108" rx="8" fill="url(#gBr)"/>',
          '<circle cx="170" cy="44" r="7" fill="url(#gSt)"/>',
        ],
        z: [0, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M170 44 L164 92 L144 104" fill="none"/>',
          '<rect x="138" y="100" width="12" height="7" rx="2" fill="url(#gRd)"/>',
          '<text x="196" y="48" font-size="16">🎵</text><text x="24" y="48" font-size="16">🎶</text>',
        ],
        z: [4, 5, 5],
      },
    ],
  },
  {
    id: 'q65_rambutan_sun',
    opts: ['Trái chôm chôm', 'Ông Mặt Trời đeo kính', 'Quả cầu gai', 'Bông hoa đồng tiền'],
    ok: 1,
    lure: [0, 3],
    why: 'Khối tròn đỏ cam tua tủa râu nhọn xung quanh nhìn y hệt trái chôm chôm Thái, nhưng đeo thêm cặp kính râm đen ngầu cùng đám mây xanh thì là Ông Mặt Trời!',
    quip: 'Chôm chôm này tỏa nắng 40 độ C giữa trưa Sài Gòn!',
    stages: [
      {
        cam: [62, 28, 116, 100],
        art: [
          '<circle cx="120" cy="78" r="34" fill="url(#gOr)"/>',
          '<path d="M120 34 L120 20 M120 122 L120 136 M76 78 L62 78 M164 78 L178 78 M88 46 L78 36 M152 46 L162 36 M88 110 L78 120 M152 110 L162 120" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 18, 152, 120],
        art: [
          '<circle cx="120" cy="78" r="28" fill="url(#gYe)"/>',
        ],
        z: [2],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<rect x="96" y="66" width="20" height="14" rx="4" fill="url(#gDk)"/>',
          '<rect x="124" y="66" width="20" height="14" rx="4" fill="url(#gDk)"/>',
          '<line x1="116" y1="72" x2="124" y2="72"/>',
        ],
        z: [3, 3, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M108 90 Q120 98 132 90" fill="none"/>',
          '<circle cx="48" cy="122" r="14" fill="url(#gWh)"/><circle cx="66" cy="118" r="16" fill="url(#gWh)"/><circle cx="84" cy="124" r="12" fill="url(#gWh)"/>',
          '<circle cx="176" cy="124" r="12" fill="url(#gWh)"/><circle cx="192" cy="118" r="15" fill="url(#gWh)"/>',
        ],
        z: [4, 4, 4],
      },
    ],
  },
  {
    id: 'q66_melon_sleepingcat',
    opts: ['Trái dưa gang sọc', 'Con mèo mướp cuộn tròn', 'Con sâu đo', 'Chiếc gối ôm'],
    ok: 1,
    lure: [0, 3],
    why: 'Khối bầu tròn màu cam vàng kẻ sọc vằn nâu nhìn tưởng trái dưa gang chín nứt, nhưng thò hai tai tam giác, ria mép và đuôi cong thì là chú mèo mướp ngủ say!',
    quip: 'Dưa gang này đang nằm khò khò bên quầy thu ngân tiệm trái cây!',
    stages: [
      {
        cam: [54, 42, 132, 86],
        art: [
          '<ellipse cx="120" cy="92" rx="48" ry="32" fill="url(#gOr)"/>',
          '<path d="M98 62 L104 76 M118 60 L120 76 M138 62 L134 76" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [38, 28, 164, 108],
        art: [
          '<circle cx="90" cy="86" r="22" fill="url(#gOr)"/>',
          '<polygon points="74,70 76,50 92,64" fill="url(#gOr)"/><polygon points="94,64 106,50 108,70" fill="url(#gOr)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [20, 14, 200, 134],
        art: [
          '<path d="M154 114 C182 114 188 86 168 82" fill="none"/>',
          '<path d="M80 84 Q84 88 88 84 M96 84 Q100 88 104 84" fill="none"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="88,90 94,90 91,94" fill="url(#gPk)"/>',
          '<path d="M74 90 L62 88 M74 94 L62 96 M106 90 L118 88 M106 94 L118 96" fill="none"/>',
          '<text x="150" y="54" font-size="14">💤</text>',
        ],
        z: [4, 4, 4],
      },
    ],
  },
  {
    id: 'q67_cantaloupe_handbag',
    opts: ['Miếng dưa lưới vuông', 'Túi xách thời trang', 'Cái giỏ đi chợ', 'Hộp cơm trưa'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối chữ nhật vàng cam đan lưới chéo đều tăm tắp cực giống vỏ trái dưa lưới, nhưng gắn thêm quai xách cong và khóa kim loại vàng thì thành chiếc túi xách!',
    quip: 'Túi xách họa tiết dưa lưới này đi chợ đầu mối nhập hàng là hết sẩy!',
    stages: [
      {
        cam: [58, 42, 124, 88],
        art: [
          '<rect x="72" y="58" width="96" height="72" rx="10" fill="url(#gOr)"/>',
          '<path d="M84 58 L156 130 M114 58 L168 112 M72 86 L116 130 M156 58 L84 130 M126 58 L72 112 M168 86 L124 130" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [40, 22, 160, 118],
        art: [
          '<path d="M92 58 C92 26 148 26 148 58" fill="none"/>',
        ],
        z: [1],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<path d="M72 58 L168 58 L162 84 Q120 96 78 84 Z" fill="url(#gBr)"/>',
        ],
        z: [3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="112" y="80" width="16" height="14" rx="3" fill="url(#gYe)"/>',
          '<circle cx="120" cy="87" r="2.5" fill="url(#gDk)"/>',
        ],
        z: [4, 5],
      },
    ],
  },
  {
    id: 'q68_kohlrabi_wateringcan',
    opts: ['Củ su hào xanh', 'Bình tưới cây', 'Cái ấm siêu tốc', 'Quả bầu xanh'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân tròn bầu màu xanh ngọc hơi dẹt ở trên nhìn y như củ su hào, nhưng gắn vòi xịt lỗ hoa sen dài ngoằng và tay cầm lớn thì là Bình tưới cây!',
    quip: 'Su hào này dùng để tưới vườn xoài vườn ổi mới đúng bài!',
    stages: [
      {
        cam: [60, 44, 120, 88],
        art: [
          '<ellipse cx="116" cy="96" rx="40" ry="34" fill="url(#gGn)"/>',
          '<ellipse cx="116" cy="64" rx="22" ry="6" fill="url(#gDk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [42, 28, 156, 110],
        art: [
          '<path d="M78 84 C54 84 54 114 80 112" fill="none"/>',
        ],
        z: [1],
      },
      {
        cam: [20, 16, 200, 130],
        art: [
          '<path d="M150 96 L186 58 L194 66 L156 108 Z" fill="url(#gGn)"/>',
          '<ellipse cx="192" cy="60" rx="6" ry="12" transform="rotate(-40 192 60)" fill="url(#gYe)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M200 68 L210 78 M204 60 L218 68 M194 74 L202 86" fill="none"/>',
          '<circle cx="212" cy="84" r="2.5" fill="url(#gBl)"/><circle cx="220" cy="76" r="2.5" fill="url(#gBl)"/><circle cx="204" cy="94" r="2.5" fill="url(#gBl)"/>',
        ],
        z: [4, 4],
      },
    ],
  },
  {
    id: 'q69_smoothie_cactus',
    opts: ['Ly sinh tố bơ', 'Cây xương rồng trong chậu', 'Cây kem trà xanh', 'Quả dưa chuột'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối trụ xanh mướt cắm trong chiếc cốc/chậu nâu phía dưới nhìn mát mắt tưởng ly sinh tố bơ, nhưng mọc thêm hai nhánh tay, gai nhọn và hoa vàng thì là Cây xương rồng!',
    quip: 'Hút nhầm cây xương rồng này là rách miệng luôn đó nha!',
    stages: [
      {
        cam: [62, 34, 116, 98],
        art: [
          '<rect x="102" y="40" width="36" height="68" rx="18" fill="url(#gGn)"/>',
          '<polygon points="88,96 152,96 142,134 98,134" fill="url(#gBr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 22, 152, 118],
        art: [
          '<rect x="84" y="90" width="72" height="10" rx="3" fill="url(#gOr)"/>',
          '<line x1="112" y1="44" x2="112" y2="90"/><line x1="128" y1="44" x2="128" y2="90"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [24, 14, 192, 134],
        art: [
          '<path d="M102 72 L84 72 C76 72 76 52 86 52 C92 52 92 64 102 64" fill="url(#gGn)"/>',
          '<path d="M138 66 L156 66 C164 66 164 46 154 46 C148 46 148 58 138 58" fill="url(#gGn)"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="120" cy="34" r="8" fill="url(#gPk)"/>',
          '<circle cx="120" cy="34" r="3" fill="url(#gYe)"/>',
          '<path d="M100 54 L94 50 M100 66 L94 66 M140 54 L146 50 M140 80 L146 80" fill="none"/>',
        ],
        z: [3, 4, 3],
      },
    ],
  },
  {
    id: 'q70_cottoncandy_lamp',
    opts: ['Que kẹo bông gòn', 'Đèn ngủ để bàn', 'Cây nấm phát sáng', 'Cây dù nhỏ'],
    ok: 1,
    lure: [0, 2],
    why: 'Chụp tròn màu hồng pastel nằm trên thanh trụ thẳng nhìn y như cây kẹo bông gòn ngọt ngào, nhưng lộ chân đế, dây công tắc và ánh sáng tỏa thì là Chiếc đèn ngủ!',
    quip: 'Kẹo bông này bật công tắc lên sáng rực cả phòng luôn!',
    stages: [
      {
        cam: [58, 22, 124, 96],
        art: [
          '<polygon points="90,42 150,42 168,84 72,84" fill="url(#gPk)"/>',
          '<line x1="120" y1="84" x2="120" y2="122"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [42, 16, 156, 118],
        art: [
          '<ellipse cx="120" cy="126" rx="28" ry="8" fill="url(#gYe)"/>',
        ],
        z: [1],
      },
      {
        cam: [22, 10, 196, 138],
        art: [
          '<line x1="106" y1="84" x2="106" y2="98"/><circle cx="106" cy="100" r="3" fill="url(#gYe)"/>',
          '<path d="M148 126 C168 126 174 140 192 138" fill="none"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M72 84 L58 118 L182 118 L168 84" fill="url(#gYe)" opacity="0.35"/>',
          '<path d="M68 58 L52 54 M172 58 L188 54 M120 32 L120 18" fill="none"/>',
        ],
        z: [0, 3],
      },
    ],
  },
  {
    id: 'q71_banhpia_watch',
    opts: ['Chiếc bánh pía nhân sầu riêng', 'Đồng hồ đeo tay', 'Bánh trung thu', 'Đồng xu cổ'],
    ok: 1,
    lure: [0, 2],
    why: 'Mặt tròn vàng kem có viền tròn sáng bóng tưởng chiếc bánh pía hay bánh trung thu, nhưng gắn thêm hai dây đeo có lỗ gài và kim giờ phút thì là Đồng hồ đeo tay!',
    quip: 'Xem giờ đi chợ đầu mối chứ đừng bỏ vô miệng cắn nha!',
    stages: [
      {
        cam: [66, 34, 108, 92],
        art: [
          '<circle cx="120" cy="80" r="32" fill="url(#gCr)"/>',
          '<circle cx="120" cy="80" r="26" fill="url(#gWh)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [44, 18, 152, 124],
        art: [
          '<rect x="104" y="16" width="32" height="34" rx="4" fill="url(#gBr)"/>',
          '<rect x="104" y="110" width="32" height="34" rx="4" fill="url(#gBr)"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [24, 10, 192, 140],
        art: [
          '<rect x="152" y="75" width="7" height="10" rx="2" fill="url(#gSt)"/>',
          '<circle cx="120" cy="120" r="2" fill="url(#gDk)"/><circle cx="120" cy="129" r="2" fill="url(#gDk)"/><circle cx="120" cy="138" r="2" fill="url(#gDk)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<line x1="120" y1="80" x2="120" y2="62"/><line x1="120" y1="80" x2="134" y2="80"/>',
          '<circle cx="120" cy="80" r="3" fill="url(#gRd)"/>',
        ],
        z: [4, 5],
      },
    ],
  },
  {
    id: 'q72_riceplate_island',
    opts: ['Đĩa cơm chiên dương châu', 'Hòn đảo hoang giữa biển', 'Chiếc bánh bao chiên', 'Quả trứng luộc cắt đôi'],
    ok: 1,
    lure: [0, 2],
    why: 'Đụn cát vàng tròn nổi bật trên nền xanh biếc nhìn cực giống đĩa cơm chiên dưa leo, nhưng mọc lên cây dừa nghiêng và chiếc rương kho báu thì là Hòn đảo hoang!',
    quip: 'Hòn đảo này thiếu mỗi sạp trái cây di động nữa thôi!',
    stages: [
      {
        cam: [52, 54, 136, 78],
        art: [
          '<path d="M58 112 C74 78 166 78 182 112 Z" fill="url(#gWf)"/>',
          '<path d="M22 112 Q120 104 218 112 L218 144 L22 144 Z" fill="url(#gBl)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [36, 36, 168, 108],
        art: [
          '<path d="M120 88 C114 68 124 48 134 36" fill="none"/>',
          '<path d="M126 88 C122 68 130 50 140 38" fill="none"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [18, 14, 204, 134],
        art: [
          '<path d="M136 36 Q110 20 96 38 M136 36 Q124 14 146 14 M136 36 Q164 20 174 40 M136 36 Q158 42 162 56" fill="none"/>',
          '<circle cx="132" cy="40" r="4" fill="url(#gBr)"/><circle cx="140" cy="42" r="4" fill="url(#gBr)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="74" y="96" width="22" height="14" rx="2" fill="url(#gBr)"/>',
          '<line x1="74" y1="102" x2="96" y2="102"/>',
          '<circle cx="52" cy="36" r="14" fill="url(#gYe)"/>',
        ],
        z: [3, 4, 0],
      },
    ],
  },
  {
    id: 'q73_persimmon_trafficlight',
    opts: ['Ba trái hồng giòn', 'Đèn tín hiệu giao thông', 'Đèn lồng xếp dọc', 'Que kẹo hồ lô'],
    ok: 1,
    lure: [2, 3],
    why: 'Ba hình tròn đỏ vàng xanh xếp thẳng hàng dọc nhìn giống xiên kẹo hồ lô hay chùm đèn lồng, nhưng đặt vào hộp cột đen đứng bên đường thì là Đèn giao thông!',
    quip: 'Đèn đỏ dừng lại mua trái cây đi bà con ơi!',
    stages: [
      {
        cam: [68, 18, 104, 108],
        art: [
          '<circle cx="120" cy="38" r="13" fill="url(#gRd)"/>',
          '<circle cx="120" cy="68" r="13" fill="url(#gYe)"/>',
          '<circle cx="120" cy="98" r="13" fill="url(#gGn)"/>',
        ],
        z: [2, 2, 2],
      },
      {
        cam: [48, 12, 144, 124],
        art: [
          '<rect x="98" y="18" width="44" height="98" rx="8" fill="url(#gDk)"/>',
        ],
        z: [1],
      },
      {
        cam: [26, 8, 188, 142],
        art: [
          '<rect x="114" y="116" width="12" height="32" fill="url(#gSt)"/>',
          '<path d="M98 30 L88 30 L98 38 M98 60 L88 60 L98 68 M98 90 L88 90 L98 98" fill="none"/>',
        ],
        z: [0, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M142 30 L152 30 L142 38 M142 60 L152 60 L142 68 M142 90 L152 90 L142 98" fill="none"/>',
          '<path d="M40 148 L200 148" fill="none"/>',
        ],
        z: [3, 1],
      },
    ],
  },
  {
    id: 'q74_pistachio_pearl',
    opts: ['Hạt dẻ cười tách vỏ', 'Con sò ngọc trai', 'Bánh Macaron', 'Trái óc chó'],
    ok: 1,
    lure: [0, 2],
    why: 'Hai mảnh vỏ màu kem nâu hé mở ở giữa ôm viên tròn trắng sáng nhìn y hệt hạt dẻ cười hay bánh Macaron, nhưng đặt dưới đáy biển đầy bong bóng thì là Con sò ngọc trai!',
    quip: 'Hạt dẻ này cắn một phát là rụng răng với viên ngọc trai luôn!',
    stages: [
      {
        cam: [62, 34, 116, 92],
        art: [
          '<path d="M74 86 C74 52 166 52 166 86 Z" fill="url(#gPk)"/>',
          '<path d="M74 96 C74 126 166 126 166 96 Z" fill="url(#gPk)"/>',
          '<circle cx="120" cy="91" r="12" fill="url(#gWh)"/>',
        ],
        z: [1, 1, 2],
      },
      {
        cam: [44, 24, 152, 114],
        art: [
          '<path d="M96 58 L108 86 M120 54 L120 86 M144 58 L132 86" fill="none"/>',
        ],
        z: [2],
      },
      {
        cam: [24, 14, 192, 134],
        art: [
          '<circle cx="115" cy="87" r="3" fill="url(#gWh)"/>',
          '<path d="M84 112 L156 112" fill="none"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M24 134 Q120 124 216 134 L216 152 L24 152 Z" fill="url(#gWf)"/>',
          '<circle cx="62" cy="54" r="4" fill="url(#gBl)"/><circle cx="52" cy="36" r="6" fill="url(#gBl)"/><circle cx="184" cy="48" r="5" fill="url(#gBl)"/>',
          '<path d="M40 134 C34 114 44 102 38 86 M198 134 C204 114 194 102 200 86" fill="none"/>',
        ],
        z: [0, 3, 2],
      },
    ],
  },
  {
    id: 'q75_yarn_spaghetti',
    opts: ['Cuộn len đan áo', 'Đĩa mì Ý thịt bằm', 'Bộ não người', 'Ổ rơm khô'],
    ok: 1,
    lure: [0, 2],
    why: 'Đống sợi tròn cuộn chồng màu vàng kem nhìn không khác gì cuộn len bà ngoại đan khăn, nhưng thêm mấy viên thịt tròn nâu, tương cà đỏ và cái nĩa thì là Mì Ý!',
    quip: 'Lấy que đan len ra ăn mì Ý coi bộ hơi khó gắp à nha!',
    stages: [
      {
        cam: [58, 38, 124, 86],
        art: [
          '<ellipse cx="120" cy="88" rx="46" ry="26" fill="url(#gYe)"/>',
          '<path d="M84 86 Q120 72 156 86 M90 96 Q120 82 150 96 M96 76 Q120 66 144 76" fill="none"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [40, 26, 160, 110],
        art: [
          '<ellipse cx="120" cy="82" rx="34" ry="16" fill="url(#gRd)"/>',
          '<circle cx="104" cy="76" r="8" fill="url(#gBr)"/><circle cx="132" cy="78" r="8" fill="url(#gBr)"/><circle cx="118" cy="68" r="8" fill="url(#gBr)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [20, 14, 200, 134],
        art: [
          '<ellipse cx="120" cy="106" rx="68" ry="22" fill="url(#gWh)"/>',
        ],
        z: [1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M164 30 L132 70 M158 26 L168 34 M126 64 L138 74 M122 68 L130 58 M134 78 L142 68" fill="none"/>',
          '<circle cx="112" cy="62" r="4" fill="url(#gGn)"/>',
        ],
        z: [5, 5],
      },
    ],
  },
  {
    id: 'q76_bambooshoot_xmastree',
    opts: ['Búp măng tre tươi', 'Cây thông Giáng Sinh', 'Cây kem trà xanh', 'Ngọn tháp cổ'],
    ok: 1,
    lure: [0, 2],
    why: 'Các lớp tam giác xanh lá xếp chồng thuôn nhọn lên đỉnh nhìn y như búp măng tre mới bóc vỏ, nhưng gắn ngôi sao vàng và hộp quà bên dưới thì là Cây thông Noel!',
    quip: 'Búp măng này không đem xào thịt bò mà treo chuông lấp lánh!',
    stages: [
      {
        cam: [62, 26, 116, 98],
        art: [
          '<polygon points="120,28 84,72 156,72" fill="url(#gGn)"/>',
          '<polygon points="120,54 74,102 166,102" fill="url(#gGn)"/>',
          '<polygon points="120,82 64,128 176,128" fill="url(#gGn)"/>',
        ],
        z: [3, 2, 1],
      },
      {
        cam: [44, 18, 152, 120],
        art: [
          '<rect x="108" y="128" width="24" height="18" fill="url(#gBr)"/>',
        ],
        z: [0],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<circle cx="112" cy="60" r="4" fill="url(#gRd)"/><circle cx="136" cy="88" r="4" fill="url(#gRd)"/><circle cx="96" cy="112" r="4" fill="url(#gYe)"/><circle cx="144" cy="116" r="4" fill="url(#gBl)"/>',
        ],
        z: [4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="120,12 124,22 134,22 126,28 129,38 120,32 111,38 114,28 106,22 116,22" fill="url(#gYe)"/>',
          '<rect x="64" y="130" width="24" height="18" rx="2" fill="url(#gRd)"/>',
          '<rect x="152" y="132" width="22" height="16" rx="2" fill="url(#gYe)"/>',
        ],
        z: [5, 2, 2],
      },
    ],
  },
  {
    id: 'q77_ricepaper_shield',
    opts: ['Cái bánh tráng nướng', 'Cái khiên hiệp sĩ', 'Chiếc đĩa bay', 'Mặt trống đồng'],
    ok: 1,
    lure: [0, 3],
    why: 'Đĩa tròn viền vàng cam có ngôi sao nổi bật chính giữa tưởng cái bánh tráng nướng Đà Lạt hay mặt trống, nhưng thêm thanh kiếm thép bắt chéo sau lưng thì là Khiên hiệp sĩ!',
    quip: 'Đừng cầm cái khiên này chấm tương ớt nha, gãy răng đấy!',
    stages: [
      {
        cam: [62, 32, 116, 96],
        art: [
          '<circle cx="120" cy="80" r="44" fill="url(#gRd)"/>',
          '<circle cx="120" cy="80" r="32" fill="url(#gWh)"/>',
          '<circle cx="120" cy="80" r="20" fill="url(#gBl)"/>',
        ],
        z: [1, 2, 3],
      },
      {
        cam: [44, 20, 152, 120],
        art: [
          '<polygon points="120,62 125,75 138,75 128,83 132,96 120,88 108,96 112,83 102,75 115,75" fill="url(#gWh)"/>',
        ],
        z: [4],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<circle cx="120" cy="80" r="48" fill="none"/>',
        ],
        z: [4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="58,18 68,28 182,142 172,132" fill="url(#gSt)"/>',
          '<line x1="60" y1="30" x2="180" y2="140"/>',
          '<polygon points="182,18 172,28 58,142 68,132" fill="url(#gSt)"/>',
        ],
        z: [0, 0, 0],
      },
    ],
  },
  {
    id: 'q78_sausage_binoculars',
    opts: ['Cặp xúc xích nướng', 'Ống nhòm thám hiểm', 'Cặp cục pin', 'Đôi giày trượt'],
    ok: 1,
    lure: [0, 2],
    why: 'Hai khối trụ tròn màu đen xám đặt song song nhau nhìn y như cặp xúc xích hay pin tiểu, nhưng gắn thêm cầu nối ở giữa và thấu kính xanh thì là Ống nhòm!',
    quip: 'Ống nhòm này dùng để soi coi bên kia đường có sạp nào bán rẻ hơn không!',
    stages: [
      {
        cam: [54, 34, 132, 92],
        art: [
          '<rect x="74" y="42" width="32" height="78" rx="10" fill="url(#gDk)"/>',
          '<rect x="134" y="42" width="32" height="78" rx="10" fill="url(#gDk)"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [38, 24, 164, 114],
        art: [
          '<rect x="106" y="64" width="28" height="18" rx="3" fill="url(#gSt)"/>',
          '<circle cx="120" cy="73" r="5" fill="url(#gDk)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<ellipse cx="90" cy="120" rx="18" ry="8" fill="url(#gBl)"/>',
          '<ellipse cx="150" cy="120" rx="18" ry="8" fill="url(#gBl)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="78" y="34" width="24" height="10" rx="3" fill="url(#gSt)"/>',
          '<rect x="138" y="34" width="24" height="10" rx="3" fill="url(#gSt)"/>',
          '<path d="M74 78 C54 90 54 136 88 144 M166 78 C186 90 186 136 152 144" fill="none"/>',
        ],
        z: [2, 2, 0],
      },
    ],
  },
  {
    id: 'q79_eggplant_flashlight',
    opts: ['Quả cà tím dài', 'Đèn pin cầm tay', 'Bình xịt nước', 'Cái chày giã cua'],
    ok: 1,
    lure: [0, 3],
    why: 'Thân thon tròn màu tím sẫm phình to ở đầu giống hệt quả cà tím nướng mỡ hành, nhưng thêm nút công tắc trượt và luồng sáng vàng chói lòa thì là Đèn pin!',
    quip: 'Quả cà tím này bật lên soi sáng cả chợ đêm luôn!',
    stages: [
      {
        cam: [48, 42, 134, 80],
        art: [
          '<rect x="54" y="68" width="76" height="28" rx="8" fill="url(#gPu)"/>',
          '<polygon points="130,68 158,56 158,108 130,96" fill="url(#gPu)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [34, 28, 164, 108],
        art: [
          '<rect x="86" y="62" width="16" height="7" rx="2" fill="url(#gRd)"/>',
          '<ellipse cx="158" cy="82" rx="5" ry="26" fill="url(#gYe)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [18, 16, 204, 128],
        art: [
          '<line x1="68" y1="68" x2="68" y2="96"/><line x1="76" y1="68" x2="76" y2="96"/>',
        ],
        z: [2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="163,62 222,36 222,128 163,102" fill="url(#gYe)" opacity="0.45"/>',
          '<path d="M54 82 C40 82 38 96 48 102" fill="none"/>',
        ],
        z: [0, 1],
      },
    ],
  },
  {
    id: 'q80_pizza_paperplane',
    opts: ['Miếng bánh Pizza', 'Máy bay giấy', 'Mũi tên chỉ đường', 'Miếng dưa hấu tam giác'],
    ok: 1,
    lure: [0, 3],
    why: 'Hình tam giác nhọn góc với đường gấp chéo ở giữa tưởng miếng bánh Pizza nóng hổi, nhưng thêm nếp thân máy bay và đường bay đứt nét trên mây thì là Máy bay giấy!',
    quip: 'Miếng pizza này gấp khéo quá bay vù qua đường luôn!',
    stages: [
      {
        cam: [58, 36, 124, 88],
        art: [
          '<polygon points="56,96 184,48 136,118" fill="url(#gWh)"/>',
          '<polygon points="104,104 184,48 118,112" fill="url(#gSt)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [40, 24, 160, 114],
        art: [
          '<polygon points="104,104 118,112 114,128" fill="url(#gGr)"/>',
        ],
        z: [1],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<path d="M24 128 Q58 132 82 112" stroke-dasharray="6 5" fill="none"/>',
        ],
        z: [0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="48" cy="42" r="10" fill="url(#gBl)"/><circle cx="62" cy="40" r="12" fill="url(#gBl)"/><circle cx="76" cy="44" r="9" fill="url(#gBl)"/>',
          '<circle cx="176" cy="116" r="10" fill="url(#gBl)"/><circle cx="190" cy="114" r="12" fill="url(#gBl)"/>',
        ],
        z: [0, 0],
      },
    ],
  },
];

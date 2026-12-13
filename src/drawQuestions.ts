// Bộ ngân hàng câu hỏi Đuổi Hình Bắt Chữ – Đấu Trường Cú Lừa (120 câu tổng cộng, lấy 20 câu/trận xoay vòng không lặp theo ngày + xáo trộn thứ tự A/B/C/D đồng bộ theo seed trận)
// Mỗi câu gồm 4 giai đoạn vẽ (Stage 1: Zoom sát dễ hiểu lầm -> Stage 2: Hình dần rõ -> Stage 3: Chi tiết lạ -> Stage 4: Nét chốt lật kèo)
// Dùng đúng hệ màu gradient SVG trong live.html: #gGr, #gSt, #gBl, #gYe, #gOr, #gPk, #gGn, #gBr, #gCr, #gWh, #gRd, #gWf, #gSk, #gDk, #gPu, #gWd

import { DRAW_BANK_1 } from './drawBank1';
import { DRAW_BANK_2 } from './drawBank2';
import { DRAW_BANK_3 } from './drawBank3';
import { DRAW_BANK_4 } from './drawBank4';
import { DRAW_BANK_5 } from './drawBank5';

export interface DrawStageDef {
  cam: [number, number, number, number];
  art: string[];
  z?: number[];
}

export interface DrawQuestionDef {
  id: string;
  opts: [string, string, string, string];
  ok: number; // 0..3
  lure: number[]; // đáp án bẫy
  why: string;
  quip: string;
  stages: [DrawStageDef, DrawStageDef, DrawStageDef, DrawStageDef];
}

const DRAW_BASE_BANK: DrawQuestionDef[] = [
  {
    id: 'q01_pinapple_owl',
    opts: ['Trái thơm (dứa)', 'Con cú mèo', 'Trái sầu riêng', 'Cây xương rồng'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân tròn màu vàng có vân mắt lưới y hệt trái thơm, nhưng tới nét cuối mọc ra đôi mắt tròn xoe và đôi cánh cú mèo!',
    quip: 'Ai chốt Trái thơm ở giây thứ 2 chắc đang thèm chấm muối ớt lắm đây!',
    stages: [
      {
        cam: [65, 42, 110, 76],
        art: [
          '<ellipse cx="120" cy="92" rx="44" ry="50" fill="url(#gYe)"/>',
          '<path d="M92 65 L148 118 M92 90 L145 135 M98 50 L152 98 M148 65 L92 118 M148 90 L95 135 M142 50 L88 98" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [45, 18, 150, 115],
        art: [
          '<path d="M98 44 L108 20 L118 42 L126 18 L134 42 L144 24 L138 46 Z" fill="url(#gGn)"/>',
        ],
        z: [0],
      },
      {
        cam: [25, 12, 190, 136],
        art: [
          '<path d="M76 82 C54 88 54 126 78 128 Z" fill="url(#gBr)"/>',
          '<path d="M164 82 C186 88 186 126 162 128 Z" fill="url(#gBr)"/>',
          '<path d="M102 140 L94 152 M102 140 L102 153 M102 140 L110 152 M138 140 L130 152 M138 140 L138 153 M138 140 L146 152" fill="none"/>',
        ],
        z: [3, 3, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="103" cy="72" r="14" fill="url(#gWh)"/><circle cx="137" cy="72" r="14" fill="url(#gWh)"/>',
          '<circle cx="103" cy="72" r="6" fill="url(#gDk)"/><circle cx="137" cy="72" r="6" fill="url(#gDk)"/>',
          '<polygon points="114,82 126,82 120,94" fill="url(#gOr)"/>',
          '<path d="M40 144 L200 144" fill="none"/>',
        ],
        z: [4, 5, 5, 1],
      },
    ],
  },
  {
    id: 'q02_watermelon_umbrella',
    opts: ['Miếng dưa hấu', 'Cây dù che mưa', 'Chiếc thuyền buồm', 'Cánh quạt giấy'],
    ok: 1,
    lure: [0],
    why: 'Vòm cong màu đỏ viền xanh điểm hạt đen giống hệt lát dưa hấu, nhưng thực ra là tán cây dù họa tiết dưa hấu!',
    quip: 'Trời Sài Gòn nắng nóng quá nên nhìn cây dù cũng ra miếng dưa hấu ướp lạnh!',
    stages: [
      {
        cam: [45, 25, 150, 90],
        art: [
          '<path d="M45 96 A75 68 0 0 1 195 96 Z" fill="url(#gRd)"/>',
          '<path d="M45 96 A75 68 0 0 1 195 96" fill="none"/>',
          '<circle cx="95" cy="64" r="2.2" fill="url(#gDk)"/><circle cx="120" cy="54" r="2.2" fill="url(#gDk)"/><circle cx="145" cy="66" r="2.2" fill="url(#gDk)"/><circle cx="108" cy="78" r="2.2" fill="url(#gDk)"/><circle cx="134" cy="80" r="2.2" fill="url(#gDk)"/>',
        ],
        z: [2, 3, 4],
      },
      {
        cam: [30, 18, 180, 110],
        art: [
          '<path d="M40 96 A80 73 0 0 1 200 96 L195 96 A75 68 0 0 0 45 96 Z" fill="url(#gGn)"/>',
          '<line x1="120" y1="23" x2="120" y2="14" />',
        ],
        z: [3, 1],
      },
      {
        cam: [20, 10, 200, 140],
        art: [
          '<path d="M82 36 Q100 65 95 96 M158 36 Q140 65 145 96 M120 28 L120 96" fill="none"/>',
          '<line x1="120" y1="96" x2="120" y2="136"/>',
        ],
        z: [4, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M120 132 L120 140 A10 10 0 0 1 100 140" fill="none"/>',
          '<path d="M55 118 L50 128 M85 122 L80 132 M160 120 L155 130 M182 115 L177 125" fill="none"/>',
        ],
        z: [5, 1],
      },
    ],
  },
  {
    id: 'q03_fried_egg_hat',
    opts: ['Trứng ốp la', 'Cái nón rơm', 'Hoa cúc vàng', 'Đĩa bay UFO'],
    ok: 1,
    lure: [0, 2],
    why: 'Nhìn từ trên xuống có chóp tròn vàng giữa vành trắng kem y hệt trứng ốp la trên chảo, nhưng xoay ra là chiếc nón có dây quai!',
    quip: 'Ai chưa ăn sáng là dính bẫy Trứng ốp la 100%!',
    stages: [
      {
        cam: [55, 32, 130, 92],
        art: [
          '<ellipse cx="120" cy="78" rx="58" ry="28" fill="url(#gCr)"/>',
          '<ellipse cx="120" cy="72" rx="26" ry="18" fill="url(#gYe)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [40, 24, 160, 108],
        art: [
          '<path d="M94 75 C106 82 134 82 146 75" fill="none"/>',
          '<ellipse cx="120" cy="78" rx="46" ry="20" fill="none"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [20, 14, 200, 135],
        art: [
          '<path d="M94 72 C106 80 134 80 146 72 L148 77 C134 85 106 85 92 77 Z" fill="url(#gRd)"/>',
          '<path d="M142 78 L156 92 L148 95 L137 81 Z" fill="url(#gRd)"/>',
        ],
        z: [4, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M84 86 C88 138 152 138 156 86" fill="none"/>',
          '<circle cx="120" cy="126" r="5" fill="url(#gBr)"/>',
          '<path d="M110 56 L130 68 M130 56 L110 68 M75 78 L90 84 M165 78 L150 84" fill="none"/>',
        ],
        z: [5, 6, 3],
      },
    ],
  },
  {
    id: 'q04_icecream_microphone',
    opts: ['Kem ốc quế', 'Micro hát karaoke', 'Cây đuốc', 'Cây kẹo mút'],
    ok: 1,
    lure: [0, 3],
    why: 'Đầu tròn đặt trên thân thon dài cực giống cây kem ốc quế, nhưng phần lưới kim loại và dây cắm tố cáo chiếc Micro karaoke!',
    quip: 'Tối 22h hàng xóm cầm cây này lên là cả xóm khỏi ngủ!',
    stages: [
      {
        cam: [68, 16, 104, 118],
        art: [
          '<polygon points="102,68 138,68 128,132 112,132" fill="url(#gWf)"/>',
          '<circle cx="120" cy="48" r="24" fill="url(#gPk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [50, 12, 140, 130],
        art: [
          '<rect x="96" y="45" width="48" height="7" rx="3" fill="url(#gSt)"/>',
          '<rect x="115" y="84" width="10" height="18" rx="3" fill="url(#gDk)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [30, 8, 180, 144],
        art: [
          '<path d="M102 34 L138 34 M98 42 L142 42 M102 58 L138 58 M108 26 L108 68 M120 24 L120 68 M132 26 L132 68" fill="none"/>',
          '<circle cx="120" cy="90" r="2.5" fill="url(#gRd)"/>',
        ],
        z: [4, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M120 132 C120 150 155 152 175 138 C195 124 205 142 215 148" fill="none"/>',
          '<text x="56" y="42" font-size="18">🎵</text><text x="166" y="36" font-size="18">🎶</text>',
        ],
        z: [5, 5],
      },
    ],
  },
  {
    id: 'q05_banana_dolphin',
    opts: ['Trái chuối già', 'Cá heo nhảy sóng', 'Vầng trăng khuyết', 'Chiếc xuồng ba lá'],
    ok: 1,
    lure: [0, 2],
    why: 'Dáng cong cong màu vàng óng ở giai đoạn đầu nhìn không khác gì trái chuối hay trăng khuyết, nhưng hóa ra là chú cá heo vàng đang phóng qua sóng biển!',
    quip: 'Chủ sạp trái cây nhìn đâu cũng thấy chuối với xoài!',
    stages: [
      {
        cam: [52, 34, 136, 86],
        art: [
          '<path d="M62 96 C78 42 146 38 176 82 C148 70 96 74 62 96 Z" fill="url(#gYe)"/>',
        ],
        z: [2],
      },
      {
        cam: [38, 22, 164, 110],
        art: [
          '<path d="M116 54 L128 32 L134 56 Z" fill="url(#gOr)"/>',
          '<path d="M112 74 L102 94 L124 78 Z" fill="url(#gOr)"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [20, 12, 200, 136],
        art: [
          '<path d="M62 96 L44 88 L52 102 L42 112 L64 102 Z" fill="url(#gOr)"/>',
          '<path d="M174 80 L190 85 L172 88 Z" fill="url(#gYe)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="164" cy="74" r="3" fill="url(#gDk)"/>',
          '<path d="M24 126 Q48 112 72 126 T120 126 T168 126 T216 126 L216 148 L24 148 Z" fill="url(#gBl)"/>',
        ],
        z: [4, 3],
      },
    ],
  },
  {
    id: 'q06_durian_hedgehog',
    opts: ['Trái sầu riêng', 'Con nhím gai', 'Trái mít tố nữ', 'Cầu gai biển'],
    ok: 1,
    lure: [0, 2],
    why: 'Lưng đầy gai nhọn màu nâu vàng giống hệt trái sầu riêng rụng cuống, nhưng nét cuối lộ ra cái mõm hồng và 4 chân lon ton của chú nhím!',
    quip: 'May mà chưa ai cầm dao khui múi chú nhím này!',
    stages: [
      {
        cam: [55, 38, 130, 88],
        art: [
          '<path d="M62 112 L70 78 L82 90 L94 64 L108 82 L122 58 L134 82 L148 66 L158 88 L170 78 L174 112 Z" fill="url(#gBr)"/>',
          '<ellipse cx="118" cy="106" rx="54" ry="26" fill="url(#gBr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [40, 28, 160, 108],
        art: [
          '<path d="M82 94 L88 82 L94 94 M106 88 L112 74 L118 88 M132 92 L138 78 L144 92 M96 106 L102 94 L108 106 M120 106 L126 94 L132 106" fill="none"/>',
        ],
        z: [3],
      },
      {
        cam: [25, 18, 190, 128],
        art: [
          '<path d="M160 92 C182 92 196 104 198 114 C184 124 166 124 156 118 Z" fill="url(#gSk)"/>',
          '<ellipse cx="86" cy="130" rx="8" ry="6" fill="url(#gSk)"/><ellipse cx="146" cy="130" rx="8" ry="6" fill="url(#gSk)"/>',
        ],
        z: [3, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="198" cy="112" r="4.5" fill="url(#gPk)"/>',
          '<circle cx="176" cy="104" r="3.2" fill="url(#gDk)"/>',
          '<ellipse cx="158" cy="94" rx="6" ry="7" fill="url(#gSk)"/>',
          '<circle cx="116" cy="52" r="10" fill="url(#gRd)"/><path d="M116 42 L120 36" fill="none"/>',
        ],
        z: [4, 4, 4, 5],
      },
    ],
  },
  {
    id: 'q07_apple_alarmclock',
    opts: ['Trái táo đỏ', 'Đồng hồ báo thức', 'Quả cà chua', 'Trái bom'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân tròn đỏ chót có cuống ở đỉnh nhìn y như trái táo đỏ Mỹ, nhưng hai bên mọc ra hai tai chuông và mặt kim đồng hồ báo thức!',
    quip: 'Kẻ thù số 1 mỗi sáng đi chợ đầu mối lúc 5 giờ!',
    stages: [
      {
        cam: [62, 34, 116, 94],
        art: [
          '<circle cx="120" cy="86" r="44" fill="url(#gRd)"/>',
          '<path d="M120 42 L120 28" fill="none"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [45, 20, 150, 116],
        art: [
          '<path d="M72 48 A16 16 0 0 1 98 34 Z" fill="url(#gYe)"/>',
          '<path d="M168 48 A16 16 0 0 0 142 34 Z" fill="url(#gYe)"/>',
          '<line x1="88" y1="44" x2="96" y2="54"/><line x1="152" y1="44" x2="144" y2="54"/>',
        ],
        z: [2, 2, 1],
      },
      {
        cam: [25, 12, 190, 136],
        art: [
          '<line x1="92" y1="124" x2="80" y2="142"/><line x1="148" y1="124" x2="160" y2="142"/>',
          '<circle cx="120" cy="86" r="33" fill="url(#gWh)"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<line x1="120" y1="86" x2="120" y2="63"/><line x1="120" y1="86" x2="138" y2="86"/>',
          '<circle cx="120" cy="86" r="3" fill="url(#gDk)"/>',
          '<path d="M60 32 Q52 24 62 18 M180 32 Q188 24 178 18" fill="none"/>',
        ],
        z: [4, 5, 5],
      },
    ],
  },
  {
    id: 'q08_avocado_penguin',
    opts: ['Trái bơ sáp cắt đôi', 'Chim cánh cụt', 'Trái lê xanh', 'Con lật đật'],
    ok: 1,
    lure: [0, 3],
    why: 'Dáng bầu dục trên nhỏ dưới phình với phần bụng trắng kem cực giống nửa trái bơ sáp, nhưng khi thêm mỏ vàng và cánh vẫy thì là chú chim cánh cụt!',
    quip: 'Suýt nữa là đem bỏ vô máy xay sinh tố với sữa đặc rồi!',
    stages: [
      {
        cam: [64, 26, 112, 108],
        art: [
          '<path d="M120 28 C94 28 80 62 78 98 C76 126 96 140 120 140 C144 140 164 126 162 98 C160 62 146 28 120 28 Z" fill="url(#gDk)"/>',
          '<ellipse cx="120" cy="98" rx="28" ry="34" fill="url(#gCr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [46, 20, 148, 122],
        art: [
          '<ellipse cx="102" cy="140" rx="12" ry="6" fill="url(#gOr)"/><ellipse cx="138" cy="140" rx="12" ry="6" fill="url(#gOr)"/>',
        ],
        z: [3],
      },
      {
        cam: [24, 12, 192, 138],
        art: [
          '<path d="M80 70 C60 84 58 112 76 116 Z" fill="url(#gDk)"/>',
          '<path d="M160 70 C180 84 182 112 164 116 Z" fill="url(#gDk)"/>',
          '<path d="M92 64 C106 72 134 72 148 64 L146 72 C132 78 108 78 94 72 Z" fill="url(#gRd)"/>',
        ],
        z: [2, 2, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="108" cy="48" r="5" fill="url(#gWh)"/><circle cx="132" cy="48" r="5" fill="url(#gWh)"/>',
          '<circle cx="108" cy="48" r="2.2" fill="url(#gDk)"/><circle cx="132" cy="48" r="2.2" fill="url(#gDk)"/>',
          '<polygon points="113,55 127,55 120,64" fill="url(#gOr)"/>',
        ],
        z: [4, 5, 5],
      },
    ],
  },
  {
    id: 'q09_coconut_helmet',
    opts: ['Trái dừa tươi', 'Mũ bảo hiểm', 'Con rùa xanh', 'Cái nồi cơm điện'],
    ok: 1,
    lure: [0, 2],
    why: 'Vòm tròn xanh lá có vát ngang bên dưới giống trái dừa tươi gọt vỏ, nhưng thêm kính chắn gió và dây cài cằm thì đích thị là chiếc mũ bảo hiểm!',
    quip: 'Ra đường đi giao đơn App LẹLẹ nhớ đội cái này nha!',
    stages: [
      {
        cam: [54, 30, 132, 92],
        art: [
          '<path d="M58 96 C58 46 182 46 182 96 L58 96 Z" fill="url(#gGn)"/>',
          '<rect x="54" y="92" width="132" height="8" rx="4" fill="url(#gWh)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [38, 22, 164, 112],
        art: [
          '<path d="M156 72 L192 84 L182 94 L152 88 Z" fill="url(#gDk)"/>',
          '<circle cx="144" cy="84" r="5" fill="url(#gSt)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [20, 14, 200, 134],
        art: [
          '<path d="M150 86 L186 92 L176 116 L144 106 Z" fill="url(#gBl)"/>',
        ],
        z: [3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M88 100 L106 136 L124 136 L136 100" fill="none"/>',
          '<rect x="108" y="132" width="14" height="8" rx="2" fill="url(#gRd)"/>',
          '<polygon points="108,64 114,76 127,76 117,84 121,96 108,88 95,96 99,84 89,76 102,76" fill="url(#gYe)"/>',
        ],
        z: [4, 5, 4],
      },
    ],
  },
  {
    id: 'q10_strawberry_lantern',
    opts: ['Trái dâu tây', 'Đèn lồng đỏ', 'Trái ớt chuông', 'Khinh khí cầu'],
    ok: 1,
    lure: [0, 3],
    why: 'Bầu đỏ phồng tròn có nắp xanh phía trên nhìn tưởng trái dâu tây hay khinh khí cầu, nhưng tua rua vàng rủ xuống dưới chính là chiếc đèn lồng lễ hội!',
    quip: 'Treo đèn lồng trước sạp trái cây là khách ghé nườm nượp!',
    stages: [
      {
        cam: [58, 30, 124, 96],
        art: [
          '<ellipse cx="120" cy="80" rx="48" ry="40" fill="url(#gRd)"/>',
          '<rect x="98" y="34" width="44" height="10" rx="3" fill="url(#gYe)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [42, 20, 156, 118],
        art: [
          '<path d="M96 42 C82 66 82 94 96 118 M144 42 C158 66 158 94 144 118 M120 40 L120 120" fill="none"/>',
          '<rect x="98" y="116" width="44" height="10" rx="3" fill="url(#gYe)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<line x1="120" y1="12" x2="120" y2="34"/>',
          '<circle cx="120" cy="132" r="5" fill="url(#gYe)"/>',
        ],
        z: [1, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M112 136 L106 154 M117 137 L115 155 M123 137 L125 155 M128 136 L134 154" fill="none"/>',
          '<circle cx="120" cy="80" r="12" fill="url(#gYe)"/>',
        ],
        z: [4, 4],
      },
    ],
  },
  {
    id: 'q11_orange_basketball',
    opts: ['Trái cam sành', 'Quả bóng rổ', 'Quả bí ngô', 'Ông mặt trời'],
    ok: 1,
    lure: [0, 2],
    why: 'Quả cầu màu cam có đường múi cong y hệt trái cam vàng hay bí ngô, nhưng đường gân chữ thập đen kèm chiếc rổ lưới bên dưới chính là Quả bóng rổ!',
    quip: 'Cẩn thận kẻo đem quả bóng này bỏ vô máy vắt cam!',
    stages: [
      {
        cam: [62, 26, 116, 96],
        art: [
          '<circle cx="120" cy="72" r="38" fill="url(#gOr)"/>',
          '<path d="M92 46 C108 62 108 82 92 98 M148 46 C132 62 132 82 148 98" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 18, 152, 116],
        art: [
          '<line x1="82" y1="72" x2="158" y2="72"/><line x1="120" y1="34" x2="120" y2="110"/>',
        ],
        z: [3],
      },
      {
        cam: [24, 12, 192, 138],
        art: [
          '<ellipse cx="120" cy="118" rx="46" ry="8" fill="none"/>',
        ],
        z: [4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M76 118 L88 150 L152 150 L164 118 M92 118 L104 150 M120 118 L120 150 M148 118 L136 150 M82 134 L158 134" fill="none"/>',
        ],
        z: [4],
      },
    ],
  },
  {
    id: 'q12_mango_Duck',
    opts: ['Trái xoài cát chín', 'Vịt vàng cao su', 'Trái đu đủ', 'Bánh bao kim sa'],
    ok: 1,
    lure: [0],
    why: 'Thân bầu vàng ươm cong nhẹ ở đuôi giống hệt trái xoài cát Hòa Lộc, nhưng khi mọc thêm cái đầu tròn và chiếc mỏ cam thì thành chú vịt vàng!',
    quip: 'Xoài này chỉ biết kêu cạp cạp chứ không lắc muối ớt được đâu!',
    stages: [
      {
        cam: [56, 48, 128, 86],
        art: [
          '<path d="M68 102 C68 76 106 72 142 78 C164 82 176 70 180 62 C184 96 164 128 122 128 C84 128 68 118 68 102 Z" fill="url(#gYe)"/>',
        ],
        z: [1],
      },
      {
        cam: [40, 24, 160, 114],
        art: [
          '<path d="M98 96 C114 88 138 92 146 106 C132 114 108 112 98 96 Z" fill="url(#gYe)"/>',
          '<circle cx="90" cy="56" r="24" fill="url(#gYe)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [22, 14, 196, 134],
        art: [
          '<path d="M68 54 C50 52 46 62 68 64 Z" fill="url(#gOr)"/>',
        ],
        z: [3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="82" cy="50" r="3.5" fill="url(#gDk)"/>',
          '<path d="M36 130 Q62 122 88 130 T140 130 T192 130" fill="none"/>',
        ],
        z: [4, 4],
      },
    ],
  },
  {
    id: 'q13_grapes_balloon',
    opts: ['Chùm nho tím', 'Chùm bóng bay', 'Hoa cẩm tú cầu', 'Đám mây mưa'],
    ok: 1,
    lure: [0],
    why: 'Những quả tròn màu tím xếp sát nhau y hệt chùm nho Mỹ không hạt, nhưng khi kéo dây buộc tụ lại ở hộp quà bên dưới thì là chùm bóng bay!',
    quip: 'Ai chốt Chùm nho tím ở nét đầu đã góp phần tạo nên cú lừa lịch sử!',
    stages: [
      {
        cam: [58, 18, 124, 92],
        art: [
          '<circle cx="102" cy="46" r="18" fill="url(#gPu)"/><circle cx="138" cy="46" r="18" fill="url(#gPu)"/>',
          '<circle cx="88" cy="68" r="18" fill="url(#gPu)"/><circle cx="120" cy="64" r="19" fill="url(#gPu)"/><circle cx="152" cy="68" r="18" fill="url(#gPu)"/>',
          '<circle cx="106" cy="84" r="17" fill="url(#gPu)"/><circle cx="134" cy="84" r="17" fill="url(#gPu)"/>',
        ],
        z: [1, 2, 3],
      },
      {
        cam: [44, 14, 152, 114],
        art: [
          '<polygon points="103,101 109,101 106,97" fill="url(#gPu)"/><polygon points="131,101 137,101 134,97" fill="url(#gPu)"/>',
        ],
        z: [3],
      },
      {
        cam: [24, 10, 192, 136],
        art: [
          '<path d="M88 86 L120 124 M106 100 L120 124 M120 83 L120 124 M134 100 L120 124 M152 86 L120 124" fill="none"/>',
        ],
        z: [1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="104" y="124" width="32" height="24" rx="3" fill="url(#gRd)"/>',
          '<line x1="120" y1="124" x2="120" y2="148"/><line x1="104" y1="136" x2="136" y2="136"/>',
        ],
        z: [4, 5],
      },
    ],
  },
  {
    id: 'q14_pear_lightbulb',
    opts: ['Trái lê vàng', 'Bóng đèn sợi đốt', 'Hồ lô tiên', 'Chuông gió'],
    ok: 1,
    lure: [0, 2],
    why: 'Bầu tròn màu vàng thắt cổ phía dưới giống trái lê vàng xoay ngược, nhưng phần đui xoắn kim loại và dây tóc phát sáng chính là Bóng đèn!',
    quip: 'Một pha nảy số sáng như bóng đèn 100W!',
    stages: [
      {
        cam: [64, 22, 112, 98],
        art: [
          '<path d="M120 26 C92 26 78 48 84 72 C88 86 98 94 102 108 L138 108 C142 94 152 86 156 72 C162 48 148 26 120 26 Z" fill="url(#gYe)"/>',
        ],
        z: [1],
      },
      {
        cam: [48, 16, 144, 120],
        art: [
          '<path d="M108 108 L108 74 L115 66 L120 74 L125 66 L132 74 L132 108" fill="none"/>',
        ],
        z: [2],
      },
      {
        cam: [28, 10, 184, 138],
        art: [
          '<rect x="102" y="108" width="36" height="22" rx="4" fill="url(#gSt)"/>',
          '<line x1="102" y1="115" x2="138" y2="115"/><line x1="102" y1="122" x2="138" y2="122"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M110 130 C112 138 128 138 130 130 Z" fill="url(#gDk)"/>',
          '<path d="M62 56 L46 52 M66 32 L52 22 M178 56 L194 52 M174 32 L188 22 M120 16 L120 6" fill="none"/>',
        ],
        z: [4, 4],
      },
    ],
  },
  {
    id: 'q15_mushroom_cupcake',
    opts: ['Cây nấm rừng', 'Bánh kem Cupcake', 'Cái ô dù', 'Trái măng cụt'],
    ok: 1,
    lure: [0],
    why: 'Chóp hồng tròn trĩnh phủ chấm màu phía trên thân trụ kem nhìn y như cây nấm cổ tích, nhưng thực ra là chiếc bánh Cupcake phủ kem dâu và trái cherry!',
    quip: 'Nhìn ngon thế này mà bảo nấm độc thì tội thợ làm bánh quá!',
    stages: [
      {
        cam: [58, 36, 124, 96],
        art: [
          '<polygon points="84,92 156,92 144,138 96,138" fill="url(#gWf)"/>',
          '<path d="M74 92 C68 58 100 44 120 44 C140 44 172 58 166 92 Z" fill="url(#gPk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 24, 152, 116],
        art: [
          '<path d="M74 92 Q86 102 98 92 Q110 102 120 92 Q130 102 142 92 Q154 102 166 92" fill="none"/>',
          '<line x1="98" y1="96" x2="104" y2="138"/><line x1="120" y1="96" x2="120" y2="138"/><line x1="142" y1="96" x2="136" y2="138"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<circle cx="96" cy="72" r="2.5" fill="url(#gYe)"/><circle cx="118" cy="64" r="2.5" fill="url(#gBl)"/><circle cx="142" cy="74" r="2.5" fill="url(#gGn)"/><circle cx="108" cy="82" r="2.5" fill="url(#gWh)"/><circle cx="132" cy="80" r="2.5" fill="url(#gYe)"/>',
        ],
        z: [4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="120" cy="36" r="10" fill="url(#gRd)"/>',
          '<path d="M120 26 C124 14 136 12 142 16" fill="none"/>',
        ],
        z: [4, 5],
      },
    ],
  },
  {
    id: 'q16_dragonfruit_goldfish',
    opts: ['Trái thanh long', 'Cá vàng đuôi voan', 'Hoa sen hồng', 'Trái chôm chôm'],
    ok: 1,
    lure: [0, 3],
    why: 'Mình tròn hồng đỏ có tai vảy uốn lượn cực giống trái thanh long ruột đỏ, nhưng tới nét cuối xòe đuôi lụa và bong bóng nước thì là chú cá vàng!',
    quip: 'Thanh long này biết bơi trong hồ thủy sinh!',
    stages: [
      {
        cam: [54, 40, 132, 86],
        art: [
          '<ellipse cx="112" cy="86" rx="42" ry="28" fill="url(#gPk)"/>',
          '<path d="M92 60 C104 42 126 42 134 62 Z" fill="url(#gRd)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [38, 26, 164, 112],
        art: [
          '<path d="M98 112 C108 130 124 128 130 110 Z" fill="url(#gRd)"/>',
          '<path d="M96 74 A10 10 0 0 1 96 96 M112 72 A10 10 0 0 1 112 98 M128 74 A10 10 0 0 1 128 96" fill="none"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [20, 14, 200, 134],
        art: [
          '<path d="M152 84 C178 52 204 54 198 82 C192 92 180 88 198 102 C202 124 176 122 152 90 Z" fill="url(#gOr)"/>',
        ],
        z: [1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="82" cy="80" r="6" fill="url(#gWh)"/><circle cx="80" cy="80" r="3" fill="url(#gDk)"/>',
          '<circle cx="56" cy="68" r="4" fill="url(#gBl)"/><circle cx="48" cy="52" r="6" fill="url(#gBl)"/><circle cx="58" cy="36" r="8" fill="url(#gBl)"/>',
        ],
        z: [4, 4],
      },
    ],
  },
  {
    id: 'q17_lemon_submarine',
    opts: ['Trái chanh vàng', 'Tàu ngầm thám hiểm', 'Quả khế chua', 'Cá nóc vàng'],
    ok: 1,
    lure: [0, 3],
    why: 'Thân bầu dục màu vàng tươi nhọn hai đầu y như trái chanh vàng Mỹ, nhưng khi nhô kính tiềm vọng và chân vịt phía sau thì là chiếc tàu ngầm!',
    quip: 'Quả chanh vàng này lặn sâu dưới đáy đại dương luôn!',
    stages: [
      {
        cam: [48, 42, 144, 84],
        art: [
          '<ellipse cx="120" cy="90" rx="58" ry="28" fill="url(#gYe)"/>',
        ],
        z: [2],
      },
      {
        cam: [34, 24, 172, 114],
        art: [
          '<rect x="104" y="46" width="28" height="20" rx="4" fill="url(#gYe)"/>',
          '<path d="M118 46 L118 28 L104 28" fill="none"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [18, 12, 204, 136],
        art: [
          '<circle cx="92" cy="90" r="9" fill="url(#gBl)"/><circle cx="120" cy="90" r="9" fill="url(#gBl)"/><circle cx="148" cy="90" r="9" fill="url(#gBl)"/>',
        ],
        z: [3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="178,86 194,74 194,106 178,94" fill="url(#gOr)"/>',
          '<ellipse cx="196" cy="90" rx="4" ry="16" fill="url(#gSt)"/>',
          '<circle cx="210" cy="84" r="3" fill="url(#gWh)"/><circle cx="218" cy="94" r="4" fill="url(#gWh)"/>',
        ],
        z: [3, 4, 4],
      },
    ],
  },
  {
    id: 'q18_mangosteen_teapot',
    opts: ['Trái măng cụt', 'Ấm pha trà', 'Quả cà tím', 'Bình hồ lô'],
    ok: 1,
    lure: [0, 2],
    why: 'Bầu tròn tím sẫm có nắp đài xanh phía trên giống hệt trái măng cụt chín, nhưng mọc thêm vòi rót và quai cầm hai bên thì là chiếc ấm pha trà!',
    quip: 'Măng cụt này rót ra trà nóng thơm phức chứ không gọt làm gỏi gà được!',
    stages: [
      {
        cam: [60, 34, 120, 96],
        art: [
          '<ellipse cx="120" cy="90" rx="46" ry="38" fill="url(#gPu)"/>',
          '<ellipse cx="120" cy="52" rx="22" ry="7" fill="url(#gGn)"/>',
          '<circle cx="120" cy="44" r="6" fill="url(#gGn)"/>',
        ],
        z: [2, 3, 4],
      },
      {
        cam: [42, 24, 156, 114],
        art: [
          '<rect x="96" y="124" width="48" height="7" rx="3" fill="url(#gYe)"/>',
          '<path d="M76 86 Q120 98 164 86" fill="none"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [22, 14, 196, 134],
        art: [
          '<path d="M76 72 C52 72 52 108 78 108" fill="none"/>',
        ],
        z: [1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M162 84 C180 84 186 64 196 62 L196 72 C188 76 182 98 160 100 Z" fill="url(#gPu)"/>',
          '<path d="M198 52 C194 42 204 36 200 26 M206 54 C202 44 212 38 208 28" fill="none"/>',
        ],
        z: [3, 4],
      },
    ],
  },
  {
    id: 'q19_papaya_guitar',
    opts: ['Trái đu đủ', 'Đàn Guitar gỗ', 'Trái bầu hồ lô', 'Chiếc dép tông'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân gỗ cam nâu thắt eo tròn trịa kèm lỗ tròn ở giữa nhìn thoáng qua giống trái đu đủ bổ đôi hay hồ lô, nhưng cần đàn và 6 dây đàn hiện ra chốt hạ cây đàn Guitar!',
    quip: 'Bán hết sạp trái cây tối nay mang đàn ra gảy nghêu ngao là chuẩn bài!',
    stages: [
      {
        cam: [54, 40, 132, 92],
        art: [
          '<path d="M72 94 C54 94 48 126 74 128 C94 128 102 116 116 116 C130 116 138 124 154 122 C174 120 174 96 154 94 C138 92 130 100 116 100 C102 100 92 94 72 94 Z" fill="url(#gOr)"/>',
          '<circle cx="122" cy="108" r="11" fill="url(#gDk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [38, 28, 164, 114],
        art: [
          '<rect x="86" y="96" width="8" height="24" rx="2" fill="url(#gBr)"/>',
        ],
        z: [3],
      },
      {
        cam: [20, 16, 200, 132],
        art: [
          '<rect x="158" y="103" width="46" height="10" fill="url(#gBr)"/>',
          '<rect x="202" y="100" width="18" height="16" rx="3" fill="url(#gWd)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<line x1="90" y1="104" x2="206" y2="104"/><line x1="90" y1="108" x2="206" y2="108"/><line x1="90" y1="112" x2="206" y2="112"/>',
          '<circle cx="206" cy="97" r="2.5" fill="url(#gYe)"/><circle cx="214" cy="97" r="2.5" fill="url(#gYe)"/><circle cx="206" cy="119" r="2.5" fill="url(#gYe)"/><circle cx="214" cy="119" r="2.5" fill="url(#gYe)"/>',
        ],
        z: [4, 4],
      },
    ],
  },
  {
    id: 'q20_jackfruit_turtle',
    opts: ['Trái mít nghệ', 'Con rùa biển', 'Trái dưa lưới', 'Cái ba lô'],
    ok: 1,
    lure: [0, 2],
    why: 'Mai vòm xanh lục chia ô lục giác đều tăm tắp giống hệt vỏ trái mít hay dưa lưới, nhưng khi thò đầu và 4 chân bơi ra thì là chú rùa biển!',
    quip: 'Câu cuối vẫn còn lừa được khối chủ tiệm tưởng trái mít!',
    stages: [
      {
        cam: [56, 38, 128, 86],
        art: [
          '<ellipse cx="120" cy="88" rx="48" ry="34" fill="url(#gGn)"/>',
          '<polygon points="106,74 134,74 142,88 134,102 106,102 98,88" fill="none"/>',
          '<path d="M106 74 L94 60 M134 74 L146 60 M142 88 L166 88 M98 88 L74 88 M106 102 L94 116 M134 102 L146 116" fill="none"/>',
        ],
        z: [2, 3, 3],
      },
      {
        cam: [40, 24, 160, 114],
        art: [
          '<ellipse cx="120" cy="88" rx="52" ry="38" fill="none"/>',
        ],
        z: [2],
      },
      {
        cam: [22, 14, 196, 134],
        art: [
          '<path d="M84 64 C64 46 54 54 68 74 Z" fill="url(#gGn)"/>',
          '<path d="M156 64 C176 46 186 54 172 74 Z" fill="url(#gGn)"/>',
          '<path d="M84 112 C66 126 58 118 72 102 Z" fill="url(#gGn)"/>',
          '<path d="M156 112 C174 126 182 118 168 102 Z" fill="url(#gGn)"/>',
        ],
        z: [1, 1, 1, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<ellipse cx="184" cy="88" rx="16" ry="12" fill="url(#gGn)"/>',
          '<circle cx="190" cy="84" r="3" fill="url(#gDk)"/>',
          '<polygon points="72,85 58,88 72,91" fill="url(#gGn)"/>',
        ],
        z: [3, 4, 1],
      },
    ],
  },
];

export const DRAW_QUESTION_BANK: DrawQuestionDef[] = [
  ...DRAW_BASE_BANK,
  ...DRAW_BANK_1,
  ...DRAW_BANK_2,
  ...DRAW_BANK_3,
  ...DRAW_BANK_4,
  ...DRAW_BANK_5,
];

function seededShuffle<T>(arr: readonly T[], seedStr: string): T[] {
  const out = arr.slice();
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  for (let i = out.length - 1; i > 0; i--) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = (h >>> 0) % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function shuffleQuestionOptions(q: DrawQuestionDef, dayStr: string): DrawQuestionDef {
  const perm = seededShuffle([0, 1, 2, 3], `ttc_draw_opt_${dayStr}_${q.id}`);
  const opts: [string, string, string, string] = [
    q.opts[perm[0]],
    q.opts[perm[1]],
    q.opts[perm[2]],
    q.opts[perm[3]],
  ];
  const ok = perm.indexOf(q.ok);
  const lure = q.lure.map((idx) => perm.indexOf(idx)).filter((idx) => idx >= 0 && idx !== ok);
  return {
    ...q,
    opts,
    ok: ok >= 0 ? ok : 0,
    lure,
  };
}

export function getQuestionsForDay(dayStr: string, count = 20): DrawQuestionDef[] {
  const cleanDay = String(dayStr || '2026-11-18');
  const perMatch = Math.max(1, Math.min(DRAW_QUESTION_BANK.length, count));
  let picked: DrawQuestionDef[];

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanDay);
  const admSeqMatch = /^\d{4}-\d{2}-\d{2}_adm_.+_s(\d+)$/.exec(cleanDay);
  const numBlocks = Math.floor(DRAW_QUESTION_BANK.length / perMatch);

  if (dateMatch && numBlocks >= 2) {
    // Xoay vòng không trùng lặp qua từng ngày cho tới khi hết toàn bộ ngân hàng câu hỏi (120 câu = 6 ngày liên tiếp không trùng)
    const y = parseInt(dateMatch[1], 10);
    const m = parseInt(dateMatch[2], 10) - 1;
    const d = parseInt(dateMatch[3], 10);
    const dayIndex = Math.floor(Date.UTC(y, m, d) / 86400000);
    const epoch = Math.floor(dayIndex / numBlocks);
    const slot = ((dayIndex % numBlocks) + numBlocks) % numBlocks;
    const epochOrder = seededShuffle(DRAW_QUESTION_BANK, `ttc_draw_epoch_${epoch}`);
    const block = epochOrder.slice(slot * perMatch, slot * perMatch + perMatch);
    picked = seededShuffle(block, `ttc_draw_q_${cleanDay}`);
  } else if (admSeqMatch && numBlocks >= 2) {
    // Trận Admin mở: xoay vòng tuần tự theo thứ tự lượt mở (_s1, _s2, ...) qua 6 khối x 20 câu = hết 120 câu mới sang vòng mới
    const seq = Math.max(1, parseInt(admSeqMatch[1], 10) || 1);
    const zeroIdx = seq - 1;
    const admRound = Math.floor(zeroIdx / numBlocks);
    const admSlot = zeroIdx % numBlocks;
    const roundOrder = seededShuffle(DRAW_QUESTION_BANK, `ttc_draw_adm_epoch_${admRound}`);
    const block = roundOrder.slice(admSlot * perMatch, admSlot * perMatch + perMatch);
    picked = seededShuffle(block, `ttc_draw_q_${cleanDay}`);
  } else {
    // Dự phòng nếu mã trận không có _s<lượt>: xáo trộn toàn bộ ngân hàng 120 câu theo seed trận
    picked = seededShuffle(DRAW_QUESTION_BANK, `ttc_draw_q_${cleanDay}`).slice(0, perMatch);
  }

  return picked.map((q) => shuffleQuestionOptions(q, cleanDay));
}


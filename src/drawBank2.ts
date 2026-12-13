import type { DrawQuestionDef } from './drawQuestions';

export const DRAW_BANK_2: DrawQuestionDef[] = [
  {
    id: 'q41_pomegranate_perfume',
    opts: ['Trái lựu đỏ', 'Chai nước hoa', 'Bình hồ lô', 'Quả cầu pha lê'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân bầu tròn màu hồng đỏ có đài vương miện phía trên giống hệt trái lựu chín, nhưng khi hiện vòi xịt kim loại và làn sương thơm thì là chai nước hoa!',
    quip: 'Xịt vô người thơm nức mũi chứ không tách hạt ăn được đâu!',
    stages: [
      {
        cam: [64, 34, 112, 98],
        art: [
          '<circle cx="120" cy="92" r="38" fill="url(#gPk)"/>',
          '<polygon points="104,56 108,42 120,50 132,42 136,56" fill="url(#gRd)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 20, 152, 120],
        art: [
          '<rect x="108" y="42" width="24" height="14" rx="2" fill="url(#gYe)"/>',
          '<rect x="112" y="28" width="16" height="14" rx="2" fill="url(#gSt)"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<rect x="96" y="78" width="48" height="28" rx="4" fill="url(#gWh)"/>',
          '<circle cx="144" cy="34" r="3" fill="url(#gDk)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="158" cy="30" r="2" fill="url(#gBl)"/><circle cx="170" cy="24" r="2.5" fill="url(#gBl)"/><circle cx="168" cy="38" r="2" fill="url(#gBl)"/><circle cx="182" cy="30" r="3" fill="url(#gBl)"/>',
          '<path d="M98 130 L142 130" fill="none"/>',
        ],
        z: [4, 1],
      },
    ],
  },
  {
    id: 'q42_bread_tv',
    opts: ['Ổ bánh mì gối', 'Chiếc Tivi cổ điển', 'Cái thớt gỗ', 'Túi xách nâu'],
    ok: 1,
    lure: [0, 3],
    why: 'Khối chữ nhật bo góc màu nâu kem phồng ở giữa y hệt lát bánh mì sandwich, nhưng thêm màn hình xanh, nút vặn và ăng-ten chữ V thì là cái Tivi đời cũ!',
    quip: 'Bánh mì này bật lên coi thời sự luôn chứ không phết bơ!',
    stages: [
      {
        cam: [54, 38, 132, 92],
        art: [
          '<rect x="64" y="48" width="112" height="78" rx="12" fill="url(#gBr)"/>',
          '<rect x="74" y="58" width="70" height="58" rx="8" fill="url(#gCr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [38, 24, 164, 114],
        art: [
          '<circle cx="160" cy="70" r="7" fill="url(#gSt)"/><circle cx="160" cy="92" r="7" fill="url(#gSt)"/>',
          '<path d="M154 108 L166 108 M154 114 L166 114" fill="none"/>',
        ],
        z: [3, 3],
      },
      {
        cam: [20, 10, 200, 138],
        art: [
          '<rect x="74" y="58" width="70" height="58" rx="8" fill="url(#gBl)"/>',
          '<line x1="94" y1="126" x2="84" y2="142"/><line x1="146" y1="126" x2="156" y2="142"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<line x1="120" y1="48" x2="94" y2="16"/><line x1="120" y1="48" x2="148" y2="16"/>',
          '<circle cx="94" cy="16" r="3" fill="url(#gRd)"/><circle cx="148" cy="16" r="3" fill="url(#gRd)"/>',
          '<path d="M88 74 L104 66" fill="none"/>',
        ],
        z: [3, 4, 3],
      },
    ],
  },
  {
    id: 'q43_egg_dino',
    opts: ['Trứng cút đốm', 'Khủng long con nở trứng', 'Quả dưa hấu tròn', 'Cục đá cuội'],
    ok: 1,
    lure: [0, 3],
    why: 'Quả trứng trắng điểm lốm đốm tròn tưởng chỉ là quả trứng cút luộc, nhưng vỏ nứt răng cưa thò ra chú khủng long xanh bé xíu!',
    quip: 'Quả trứng này mà ấp nở ra thì chật hết cả sạp trái cây!',
    stages: [
      {
        cam: [66, 30, 108, 102],
        art: [
          '<ellipse cx="120" cy="84" rx="34" ry="44" fill="url(#gCr)"/>',
          '<circle cx="104" cy="70" r="5" fill="url(#gBr)"/><circle cx="134" cy="78" r="6" fill="url(#gBr)"/><circle cx="114" cy="102" r="5" fill="url(#gBr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [46, 20, 148, 118],
        art: [
          '<path d="M86 78 L100 68 L112 80 L124 68 L138 80 L154 74" fill="none"/>',
        ],
        z: [3],
      },
      {
        cam: [24, 12, 192, 136],
        art: [
          '<path d="M86 78 L100 68 L112 80 L124 68 L138 80 L154 74 C154 114 138 128 120 128 C102 128 86 114 86 78 Z" fill="url(#gCr)"/>',
          '<circle cx="120" cy="54" r="20" fill="url(#gGn)"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="112" cy="50" r="3" fill="url(#gDk)"/><circle cx="128" cy="50" r="3" fill="url(#gDk)"/>',
          '<path d="M114 60 Q120 65 126 60" fill="none"/>',
          '<polygon points="114,34 120,24 126,34" fill="url(#gOr)"/>',
        ],
        z: [4, 4, 1],
      },
    ],
  },
  {
    id: 'q44_corn_pencil',
    opts: ['Trái bắp ngô vàng', 'Cây bút chì màu', 'Quả chuối tiêu', 'Ngọn nến vàng'],
    ok: 1,
    lure: [0, 3],
    why: 'Thân dài vàng ươm thuôn nhọn dần lên chóp giống hệt trái bắp Mỹ ngọt, nhưng hiện thân lục giác, đầu tẩy hồng và nét chì nguệch ngoạc thì là cây bút chì!',
    quip: 'Đừng đem cây bút chì này bỏ vô nồi luộc với lá dứa nha!',
    stages: [
      {
        cam: [66, 26, 108, 104],
        art: [
          '<rect x="102" y="54" width="36" height="72" fill="url(#gYe)"/>',
          '<polygon points="102,54 138,54 120,22" fill="url(#gSk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 16, 152, 124],
        art: [
          '<line x1="114" y1="54" x2="114" y2="126"/><line x1="126" y1="54" x2="126" y2="126"/>',
          '<polygon points="113,34 127,34 120,22" fill="url(#gDk)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<rect x="102" y="126" width="36" height="10" fill="url(#gSt)"/>',
          '<rect x="102" y="136" width="36" height="12" rx="4" fill="url(#gPk)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M56 32 Q74 18 92 32 T120 22" fill="none"/>',
          '<path d="M138 148 L190 148" fill="none"/>',
        ],
        z: [3, 1],
      },
    ],
  },
  {
    id: 'q45_radish_rabbit',
    opts: ['Củ cải trắng', 'Con thỏ trắng tinh', 'Trái su su', 'Cái bình sứ'],
    ok: 1,
    lure: [0],
    why: 'Thân tròn trắng muốt có hai lá dài vươn thẳng lên trên nhìn tưởng củ cải trắng mới nhổ, nhưng thực ra là chú thỏ trắng tai dài đang ngồi gặm cỏ!',
    quip: 'Hai cọng lá cải hóa ra là đôi tai thỏ vểnh ngược!',
    stages: [
      {
        cam: [62, 22, 116, 106],
        art: [
          '<ellipse cx="120" cy="92" rx="34" ry="30" fill="url(#gWh)"/>',
          '<ellipse cx="106" cy="46" rx="8" ry="24" fill="url(#gWh)"/><ellipse cx="134" cy="46" rx="8" ry="24" fill="url(#gWh)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [44, 16, 152, 122],
        art: [
          '<ellipse cx="106" cy="48" rx="4" ry="16" fill="url(#gPk)"/><ellipse cx="134" cy="48" rx="4" ry="16" fill="url(#gPk)"/>',
        ],
        z: [2],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<circle cx="108" cy="86" r="4" fill="url(#gRd)"/><circle cx="132" cy="86" r="4" fill="url(#gRd)"/>',
          '<polygon points="116,94 124,94 120,99" fill="url(#gPk)"/>',
          '<ellipse cx="96" cy="126" rx="14" ry="7" fill="url(#gWh)"/><ellipse cx="144" cy="126" rx="14" ry="7" fill="url(#gWh)"/>',
        ],
        z: [3, 3, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M98 96 L80 92 M98 100 L80 102 M142 96 L160 92 M142 100 L160 102" fill="none"/>',
          '<path d="M174 114 L194 96 L202 104 L182 122 Z" fill="url(#gOr)"/>',
          '<path d="M196 98 L206 90 M198 102 L210 98" fill="none"/>',
        ],
        z: [4, 2, 2],
      },
    ],
  },
  {
    id: 'q46_balloon_magnifyingglass',
    opts: ['Quả bóng bay xanh', 'Cái kính lúp', 'Cái vợt bắt bướm', 'Cái chảo rán'],
    ok: 1,
    lure: [0, 2],
    why: 'Mặt tròn xanh lơ gắn cán đen thẳng tắp bên dưới nhìn y hệt bóng bay cột dây, nhưng viền khung kim loại và con kiến phóng to bên trong chính là Kính lúp!',
    quip: 'Dùng cái này soi trái cây dập ở chợ đầu mối là chuẩn bài!',
    stages: [
      {
        cam: [58, 22, 124, 104],
        art: [
          '<circle cx="114" cy="70" r="38" fill="url(#gBl)"/>',
          '<path d="M92 54 Q102 44 116 44" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [40, 14, 160, 124],
        art: [
          '<circle cx="114" cy="70" r="44" fill="none"/>',
          '<rect x="134" y="102" width="12" height="44" rx="5" transform="rotate(-38 140 124)" fill="url(#gDk)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [20, 10, 200, 138],
        art: [
          '<circle cx="114" cy="70" r="38" fill="url(#gWh)"/>',
          '<ellipse cx="114" cy="70" rx="18" ry="12" fill="url(#gBr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="96" cy="68" r="8" fill="url(#gBr)"/><circle cx="132" cy="72" r="10" fill="url(#gBr)"/>',
          '<path d="M108 80 L102 92 M118 80 L122 92 M108 60 L104 48 M120 60 L124 48 M88 64 L78 56 M88 72 L78 78" fill="none"/>',
        ],
        z: [3, 2],
      },
    ],
  },
  {
    id: 'q47_moon_hammock',
    opts: ['Vầng trăng lưỡi liềm', 'Chiếc võng giữa 2 cây dừa', 'Trái chuối chín', 'Cái bánh sừng trâu'],
    ok: 1,
    lure: [0, 2],
    why: 'Dải cong màu vàng cam vắt ngang trên nền trời nhìn như trăng khuyết hoặc trái chuối lớn, nhưng kéo dây buộc vào hai thân dừa thì là chiếc võng nghỉ trưa!',
    quip: 'Bán hàng mệt quá trèo lên vầng trăng này đánh một giấc luôn!',
    stages: [
      {
        cam: [52, 46, 136, 86],
        art: [
          '<path d="M68 82 Q120 128 172 82 Q120 104 68 82 Z" fill="url(#gYe)"/>',
        ],
        z: [2],
      },
      {
        cam: [34, 34, 172, 106],
        art: [
          '<path d="M68 82 L44 74 M172 82 L196 74" fill="none"/>',
          '<path d="M84 94 L156 94 M94 100 L146 100" fill="none"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [16, 14, 208, 134],
        art: [
          '<rect x="34" y="44" width="12" height="96" fill="url(#gBr)"/>',
          '<rect x="194" y="44" width="12" height="96" fill="url(#gBr)"/>',
        ],
        z: [1, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M40 46 Q20 26 12 44 M40 46 Q26 18 48 16 M40 46 Q62 24 66 44 M200 46 Q178 24 174 44 M200 46 Q214 18 192 16 M200 46 Q220 26 228 44" fill="none"/>',
          '<circle cx="120" cy="86" r="8" fill="url(#gSk)"/>',
          '<path d="M18 140 L222 140" fill="none"/>',
        ],
        z: [3, 3, 1],
      },
    ],
  },
  {
    id: 'q48_coffee_bathtub',
    opts: ['Tách cà phê nóng', 'Bồn tắm bọt xà phòng', 'Cái nồi lẩu', 'Chậu rửa mặt'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối trắng hình thang có hơi nước bốc lên nghi ngút ở miệng trên tưởng tách cà phê sữa nóng, nhưng thêm vòi sen inox và chân bồn thì là chiếc bồn tắm!',
    quip: 'Ngâm mình trong tách cà phê này là tỉnh táo cả tuần luôn!',
    stages: [
      {
        cam: [54, 44, 132, 86],
        art: [
          '<path d="M64 82 L176 82 C172 116 156 124 120 124 C84 124 68 116 64 82 Z" fill="url(#gWh)"/>',
          '<path d="M96 68 Q90 56 98 46 M120 66 Q114 54 122 44 M144 68 Q138 56 146 46" fill="none"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [36, 32, 168, 108],
        art: [
          '<circle cx="84" cy="78" r="10" fill="url(#gWh)"/><circle cx="102" cy="76" r="12" fill="url(#gWh)"/><circle cx="122" cy="78" r="11" fill="url(#gWh)"/><circle cx="142" cy="76" r="12" fill="url(#gWh)"/><circle cx="158" cy="79" r="9" fill="url(#gWh)"/>',
        ],
        z: [1],
      },
      {
        cam: [18, 14, 204, 136],
        art: [
          '<path d="M168 82 L168 38 C168 26 152 26 148 36" fill="none"/>',
          '<polygon points="140,36 156,36 152,44 144,44" fill="url(#gSt)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M84 124 L78 138 M156 124 L162 138" fill="none"/>',
          '<circle cx="114" cy="72" r="8" fill="url(#gYe)"/>',
          '<polygon points="106,72 98,74 106,76" fill="url(#gOr)"/>',
        ],
        z: [1, 3, 4],
      },
    ],
  },
  {
    id: 'q49_cookie_compass',
    opts: ['Cái bánh quy bơ', 'La bàn đi biển', 'Đồng xu vàng', 'Cái huy chương'],
    ok: 1,
    lure: [0, 2],
    why: 'Đĩa tròn vàng óng viền khía răng cưa giống hệt chiếc bánh quy bơ thơm giòn, nhưng khi hiện kim chỉ hai đầu đỏ trắng và chữ N-S-E-W thì là chiếc la bàn!',
    quip: 'Ăn nhầm cái la bàn là lạc đường ra biển luôn đó!',
    stages: [
      {
        cam: [62, 28, 116, 98],
        art: [
          '<circle cx="120" cy="82" r="42" fill="url(#gYe)"/>',
          '<circle cx="120" cy="82" r="34" fill="url(#gCr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 18, 152, 120],
        art: [
          '<path d="M120 50 L120 58 M120 106 L120 114 M88 82 L96 82 M144 82 L152 82" fill="none"/>',
          '<circle cx="120" cy="34" r="7" fill="none"/>',
        ],
        z: [3, 1],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<polygon points="120,56 127,82 113,82" fill="url(#gRd)"/>',
          '<polygon points="120,108 127,82 113,82" fill="url(#gBl)"/>',
        ],
        z: [4, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="120" cy="82" r="4" fill="url(#gDk)"/>',
          '<text x="115" y="44" font-size="10" font-weight="bold">N</text><text x="116" y="134" font-size="10" font-weight="bold">S</text>',
        ],
        z: [5, 5],
      },
    ],
  },
  {
    id: 'q50_peach_piggybank',
    opts: ['Trái đào tiên', 'Heo đất tiết kiệm', 'Trái táo hồng', 'Bánh bao đào'],
    ok: 1,
    lure: [0, 3],
    why: 'Thân tròn bầu màu hồng phớt cực giống trái đào tiên chín mọng, nhưng mọc thêm đôi tai tam giác, mũi dẹt hai lỗ và khe nhét tiền xu thì thành heo đất!',
    quip: 'Đừng bổ đôi con heo đất này kẻo rơi hết tiền lời bán trái cây!',
    stages: [
      {
        cam: [62, 34, 116, 92],
        art: [
          '<ellipse cx="120" cy="84" rx="44" ry="34" fill="url(#gPk)"/>',
        ],
        z: [1],
      },
      {
        cam: [44, 22, 152, 116],
        art: [
          '<rect x="106" y="54" width="28" height="5" rx="2" fill="url(#gDk)"/>',
          '<polygon points="88,60 76,40 100,52" fill="url(#gPk)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [22, 12, 196, 136],
        art: [
          '<ellipse cx="74" cy="84" rx="10" ry="13" fill="url(#gRd)"/>',
          '<circle cx="71" cy="81" r="2" fill="url(#gDk)"/><circle cx="77" cy="81" r="2" fill="url(#gDk)"/>',
          '<rect x="92" y="112" width="12" height="18" rx="3" fill="url(#gPk)"/><rect x="136" y="112" width="12" height="18" rx="3" fill="url(#gPk)"/>',
        ],
        z: [3, 4, 0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="88" cy="74" r="3" fill="url(#gDk)"/>',
          '<path d="M164 80 C176 74 180 86 170 90 C164 92 178 98 184 88" fill="none"/>',
          '<circle cx="120" cy="36" r="10" fill="url(#gYe)"/>',
        ],
        z: [4, 2, 1],
      },
    ],
  },
  {
    id: 'q51_guava_frog',
    opts: ['Trái ổi xanh', 'Con ếch ngồi lá sen', 'Trái cóc non', 'Quả lê xanh'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân tròn phình màu xanh lá cây có cái cuống nhỏ nhìn tưởng trái ổi xá lị, nhưng nhô lên hai mắt to tròn và 4 chân gập trên lá sen thì là chú ếch xanh!',
    quip: 'Ếch này biết kêu ộp ộp chứ không chấm muối ớt được đâu!',
    stages: [
      {
        cam: [64, 40, 112, 88],
        art: [
          '<ellipse cx="120" cy="88" rx="40" ry="30" fill="url(#gGn)"/>',
          '<ellipse cx="120" cy="98" rx="26" ry="18" fill="url(#gCr)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 24, 152, 112],
        art: [
          '<circle cx="102" cy="58" r="12" fill="url(#gGn)"/><circle cx="138" cy="58" r="12" fill="url(#gGn)"/>',
          '<path d="M98 78 Q120 90 142 78" fill="none"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [24, 14, 192, 134],
        art: [
          '<circle cx="102" cy="58" r="7" fill="url(#gWh)"/><circle cx="138" cy="58" r="7" fill="url(#gWh)"/>',
          '<circle cx="102" cy="58" r="3" fill="url(#gDk)"/><circle cx="138" cy="58" r="3" fill="url(#gDk)"/>',
          '<path d="M84 96 C66 96 66 122 88 122 M156 96 C174 96 174 122 152 122" fill="none"/>',
        ],
        z: [3, 4, 1],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<ellipse cx="120" cy="128" rx="76" ry="18" fill="url(#gGn)"/>',
          '<path d="M22 142 Q120 132 218 142" fill="none"/>',
        ],
        z: [0, 0],
      },
    ],
  },
  {
    id: 'q52_cabbage_peacock',
    opts: ['Bó rau cải xanh', 'Con công xòe đuôi', 'Cái quạt giấy', 'Bụi cây cảnh'],
    ok: 1,
    lure: [0, 2],
    why: 'Các lớp lá tròn xếp quạt xanh mướt điểm mắt tròn giống hệt bắp cải hay quạt lá cọ, nhưng khi dựng cổ xanh dương mảnh mai và mào vàng thì là con công xòe đuôi!',
    quip: 'Rau cải gì mà lộng lẫy quý tộc quá vậy trời!',
    stages: [
      {
        cam: [44, 24, 152, 102],
        art: [
          '<path d="M48 112 A72 68 0 0 1 192 112 Z" fill="url(#gGn)"/>',
          '<circle cx="80" cy="86" r="7" fill="url(#gBl)"/><circle cx="100" cy="64" r="7" fill="url(#gBl)"/><circle cx="120" cy="56" r="7" fill="url(#gBl)"/><circle cx="140" cy="64" r="7" fill="url(#gBl)"/><circle cx="160" cy="86" r="7" fill="url(#gBl)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [32, 16, 176, 118],
        art: [
          '<circle cx="80" cy="86" r="3" fill="url(#gYe)"/><circle cx="100" cy="64" r="3" fill="url(#gYe)"/><circle cx="120" cy="56" r="3" fill="url(#gYe)"/><circle cx="140" cy="64" r="3" fill="url(#gYe)"/><circle cx="160" cy="86" r="3" fill="url(#gYe)"/>',
        ],
        z: [3],
      },
      {
        cam: [18, 10, 204, 138],
        art: [
          '<ellipse cx="120" cy="112" rx="16" ry="22" fill="url(#gBl)"/>',
          '<path d="M120 92 C118 76 122 68 120 60" fill="none"/>',
          '<circle cx="120" cy="58" r="9" fill="url(#gBl)"/>',
        ],
        z: [3, 4, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="126,56 138,59 126,62" fill="url(#gOr)"/>',
          '<circle cx="122" cy="56" r="2" fill="url(#gDk)"/>',
          '<path d="M116 48 L112 38 M120 48 L120 36 M124 48 L128 38 M112 134 L106 146 M128 134 L134 146" fill="none"/>',
        ],
        z: [5, 5, 2],
      },
    ],
  },
  {
    id: 'q53_drum_battery',
    opts: ['Cái trống cơm', 'Cục pin tiểu', 'Lon nước ngọt', 'Ống heo nhựa'],
    ok: 1,
    lure: [0, 2],
    why: 'Hình trụ đỏ vàng có hai viền bạc ở hai đầu nhìn y như cái trống lắc hay lon nước ngọt, nhưng nhô cực đồng và hiện ký hiệu + cùng tia sét thì là cục pin!',
    quip: 'Đánh trống này cẩn thận coi chừng giật điện té xỉu!',
    stages: [
      {
        cam: [62, 26, 116, 104],
        art: [
          '<rect x="90" y="38" width="60" height="90" rx="6" fill="url(#gRd)"/>',
          '<rect x="90" y="38" width="60" height="20" rx="4" fill="url(#gDk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 18, 152, 120],
        art: [
          '<rect x="90" y="114" width="60" height="14" rx="4" fill="url(#gSt)"/>',
          '<rect x="108" y="28" width="24" height="10" rx="2" fill="url(#gYe)"/>',
        ],
        z: [2, 1],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<polygon points="124,66 112,86 122,86 116,104 132,82 122,82" fill="url(#gYe)"/>',
        ],
        z: [3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M114 48 L126 48 M120 42 L120 54" fill="none"/>',
          '<path d="M68 62 L54 56 M68 82 L50 82 M172 62 L186 56 M172 82 L190 82" fill="none"/>',
        ],
        z: [4, 1],
      },
    ],
  },
  {
    id: 'q54_sweetpotato_whale',
    opts: ['Củ khoai lang tím', 'Con cá voi xanh', 'Trái cà tím', 'Đôi hài nhung'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối bầu tròn thuôn dài màu xanh tím đậm nhìn y hệt củ khoai lang nướng, nhưng mọc đuôi vẫy ngang và phun cột nước trắng từ lưng thì là chú cá voi!',
    quip: 'Khoai lang này bơi ngoài đại dương chứ không nằm trên bếp than!',
    stages: [
      {
        cam: [54, 42, 132, 86],
        art: [
          '<path d="M64 96 C64 60 112 54 150 70 C172 80 184 94 186 104 C160 118 96 118 64 96 Z" fill="url(#gBl)"/>',
        ],
        z: [1],
      },
      {
        cam: [38, 28, 164, 108],
        art: [
          '<path d="M66 96 C84 114 126 116 154 106 L146 94 C118 102 88 100 66 96 Z" fill="url(#gWh)"/>',
        ],
        z: [2],
      },
      {
        cam: [20, 14, 200, 134],
        art: [
          '<path d="M182 100 L204 82 L198 100 L212 114 L184 106 Z" fill="url(#gBl)"/>',
          '<circle cx="82" cy="84" r="3.5" fill="url(#gDk)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M104 58 C100 36 86 28 76 34 M108 58 C112 36 126 28 136 34" fill="none"/>',
          '<path d="M24 120 Q56 108 88 120 T152 120 T216 120 L216 146 L24 146 Z" fill="url(#gBl)"/>',
        ],
        z: [3, 4],
      },
    ],
  },
  {
    id: 'q55_okra_fountainpen',
    opts: ['Trái đậu bắp xanh', 'Cây bút máy', 'Trái ớt xanh', 'Cái phi tiêu'],
    ok: 1,
    lure: [0, 2],
    why: 'Thân dài thuôn nhọn có cạnh màu xanh lục nhìn tưởng trái đậu bắp tươi, nhưng phần đầu hiện ra ngòi kim loại vàng tách đôi và giọt mực xanh thì là cây bút máy!',
    quip: 'Đem cây bút máy này chấm chao ăn với lẩu dê là gãy răng liền!',
    stages: [
      {
        cam: [62, 22, 116, 104],
        art: [
          '<polygon points="104,64 136,64 130,130 110,130" fill="url(#gGn)"/>',
          '<polygon points="104,64 136,64 120,22" fill="url(#gYe)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [44, 14, 152, 120],
        art: [
          '<line x1="120" y1="22" x2="120" y2="46"/>',
          '<circle cx="120" cy="47" r="3" fill="url(#gDk)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<rect x="102" y="62" width="36" height="8" rx="2" fill="url(#gSt)"/>',
          '<path d="M138 66 L146 66 L146 104" fill="none"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<path d="M62 142 Q90 132 118 142 T174 142" fill="none"/>',
          '<circle cx="120" cy="14" r="3" fill="url(#gBl)"/>',
        ],
        z: [1, 4],
      },
    ],
  },
  {
    id: 'q56_banhchung_giftbox',
    opts: ['Chiếc bánh chưng xanh', 'Hộp quà buộc nơ', 'Cái gối vuông', 'Cuốn sách bìa xanh'],
    ok: 1,
    lure: [0, 3],
    why: 'Khối vuông màu xanh lá buộc hai dây chéo chữ thập chính giữa giống hệt chiếc bánh chưng ngày Tết, nhưng bật ra chiếc nơ đỏ to đùng trên nắp thì là hộp quà!',
    quip: 'Tưởng có bánh chưng ăn Tết ai dè mở ra hộp quà sinh nhật!',
    stages: [
      {
        cam: [60, 36, 120, 96],
        art: [
          '<rect x="74" y="54" width="92" height="76" rx="4" fill="url(#gGn)"/>',
          '<rect x="114" y="54" width="12" height="76" fill="url(#gRd)"/>',
          '<rect x="74" y="86" width="92" height="12" fill="url(#gRd)"/>',
        ],
        z: [1, 2, 2],
      },
      {
        cam: [42, 24, 156, 118],
        art: [
          '<rect x="68" y="48" width="104" height="16" rx="3" fill="url(#gGn)"/>',
          '<rect x="114" y="48" width="12" height="16" fill="url(#gRd)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [22, 12, 196, 136],
        art: [
          '<path d="M120 48 C102 24 82 34 94 48 Z" fill="url(#gRd)"/>',
          '<path d="M120 48 C138 24 158 34 146 48 Z" fill="url(#gRd)"/>',
        ],
        z: [4, 4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<circle cx="120" cy="46" r="6" fill="url(#gYe)"/>',
          '<text x="48" y="44" font-size="16">✨</text><text x="176" y="44" font-size="16">🎉</text>',
        ],
        z: [5, 5],
      },
    ],
  },
  {
    id: 'q57_lychee_snowglobe',
    opts: ['Trái vải thiều', 'Quả cầu tuyết', 'Quả cầu pha lê', 'Cái đèn ngủ tròn'],
    ok: 1,
    lure: [0, 2],
    why: 'Khối tròn hồng đỏ lấm tấm trắng bên trong tưởng trái vải thiều chín, nhưng đặt lên đế gỗ nâu kèm cây thông và người tuyết bên trong thì là Quả cầu tuyết!',
    quip: 'Lắc lên tuyết rơi rào rào chứ không lột vỏ ăn cùi được đâu!',
    stages: [
      {
        cam: [62, 24, 116, 98],
        art: [
          '<circle cx="120" cy="74" r="42" fill="url(#gBl)"/>',
          '<circle cx="96" cy="56" r="2.5" fill="url(#gWh)"/><circle cx="138" cy="52" r="2.5" fill="url(#gWh)"/><circle cx="108" cy="84" r="2.5" fill="url(#gWh)"/><circle cx="144" cy="78" r="2.5" fill="url(#gWh)"/><circle cx="124" cy="48" r="2" fill="url(#gWh)"/>',
        ],
        z: [1, 3],
      },
      {
        cam: [44, 18, 152, 118],
        art: [
          '<polygon points="104,96 136,96 120,56" fill="url(#gGn)"/>',
          '<path d="M84 96 Q120 104 156 96 A42 42 0 0 1 84 96 Z" fill="url(#gWh)"/>',
        ],
        z: [2, 2],
      },
      {
        cam: [24, 10, 192, 138],
        art: [
          '<polygon points="84,114 156,114 166,136 74,136" fill="url(#gBr)"/>',
          '<rect x="98" y="122" width="44" height="8" rx="2" fill="url(#gYe)"/>',
        ],
        z: [2, 3],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="120,50 122,55 127,55 123,58 125,63 120,60 115,63 117,58 113,55 118,55" fill="url(#gYe)"/>',
          '<path d="M90 48 Q102 38 114 38" fill="none"/>',
        ],
        z: [4, 3],
      },
    ],
  },
  {
    id: 'q58_rollcake_toiletpaper',
    opts: ['Bánh bông lan cuộn', 'Cuộn giấy vệ sinh', 'Khúc giò lụa', 'Ống tre cắt khúc'],
    ok: 1,
    lure: [0, 2],
    why: 'Hình trụ tròn trắng muốt có vòng lõi nâu giữa đỉnh cực giống khúc bánh bông lan cuộn hay giò lụa, nhưng kéo một dải giấy dài có vạch răng cưa thì là giấy vệ sinh!',
    quip: 'Tưởng bánh bông lan cuộn đem cắn là khô cổ họng luôn!',
    stages: [
      {
        cam: [58, 28, 124, 98],
        art: [
          '<ellipse cx="120" cy="54" rx="40" ry="14" fill="url(#gWh)"/>',
          '<ellipse cx="120" cy="54" rx="14" ry="5" fill="url(#gBr)"/>',
          '<path d="M80 54 L80 112 A40 14 0 0 0 160 112 L160 54" fill="url(#gWh)"/>',
        ],
        z: [2, 3, 1],
      },
      {
        cam: [40, 20, 160, 118],
        art: [
          '<path d="M80 54 A40 14 0 0 0 160 54" fill="none"/>',
          '<path d="M158 62 L188 70 L188 126 L158 118" fill="url(#gWh)"/>',
        ],
        z: [3, 2],
      },
      {
        cam: [22, 12, 196, 136],
        art: [
          '<path d="M158 92 L188 100" stroke-dasharray="4 3" fill="none"/>',
        ],
        z: [4],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="64" y="48" width="16" height="8" rx="2" fill="url(#gSt)"/><rect x="160" y="48" width="16" height="8" rx="2" fill="url(#gSt)"/>',
          '<path d="M158 118 L166 122 L174 120 L182 126 L188 126" fill="none"/>',
        ],
        z: [0, 4],
      },
    ],
  },
  {
    id: 'q59_plum_clown',
    opts: ['Trái mận đỏ', 'Chú hề xiếc', 'Quả táo tàu', 'Bong bóng đỏ'],
    ok: 1,
    lure: [0, 3],
    why: 'Quả cầu tròn đỏ au bóng loáng ở giữa ban đầu tưởng trái mận An Phước, nhưng khi vẽ thêm khuôn mặt trắng, miệng cười ngoác và tóc xù cầu vồng thì là chú hề!',
    quip: 'Quả mận này biết tung hứng 3 trái cam cùng lúc luôn!',
    stages: [
      {
        cam: [72, 40, 96, 84],
        art: [
          '<circle cx="120" cy="84" r="22" fill="url(#gRd)"/>',
          '<circle cx="114" cy="76" r="4" fill="url(#gWh)"/>',
        ],
        z: [3, 4],
      },
      {
        cam: [44, 24, 152, 114],
        art: [
          '<circle cx="120" cy="82" r="42" fill="url(#gWh)"/>',
          '<circle cx="104" cy="68" r="4" fill="url(#gDk)"/><circle cx="136" cy="68" r="4" fill="url(#gDk)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [24, 14, 192, 134],
        art: [
          '<path d="M98 100 Q120 120 142 100 Q120 110 98 100 Z" fill="url(#gRd)"/>',
          '<circle cx="78" cy="72" r="14" fill="url(#gOr)"/><circle cx="76" cy="92" r="12" fill="url(#gYe)"/><circle cx="162" cy="72" r="14" fill="url(#gBl)"/><circle cx="164" cy="92" r="12" fill="url(#gPu)"/>',
        ],
        z: [2, 0],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<polygon points="102,44 138,44 120,12" fill="url(#gYe)"/>',
          '<circle cx="120" cy="12" r="5" fill="url(#gRd)"/>',
          '<polygon points="102,130 120,138 102,146" fill="url(#gGn)"/><polygon points="138,130 120,138 138,146" fill="url(#gGn)"/>',
        ],
        z: [2, 3, 2],
      },
    ],
  },
  {
    id: 'q60_chocolate_laptop',
    opts: ['Thanh socola đen', 'Máy tính xách tay', 'Khay làm đá', 'Cửa sổ kính'],
    ok: 1,
    lure: [0, 2],
    why: 'Tấm hình chữ nhật xám đen chia hàng ô vuông đều tăm tắp tưởng thanh socola hay khay đá lạnh, nhưng dựng màn hình sáng lên phía trên thì là chiếc Laptop!',
    quip: 'Bẻ thanh socola này ăn là mất luôn sổ sách kế toán tiệm trái cây!',
    stages: [
      {
        cam: [54, 64, 132, 80],
        art: [
          '<polygon points="62,92 178,92 194,132 46,132" fill="url(#gDk)"/>',
          '<path d="M72 102 L168 102 M66 112 L174 112 M86 96 L78 124 M110 96 L108 124 M130 96 L132 124 M154 96 L162 124" fill="none"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [38, 44, 164, 104],
        art: [
          '<rect x="98" y="122" width="44" height="8" rx="2" fill="url(#gSt)"/>',
        ],
        z: [2],
      },
      {
        cam: [20, 14, 200, 134],
        art: [
          '<rect x="62" y="24" width="116" height="68" rx="4" fill="url(#gDk)"/>',
          '<rect x="68" y="30" width="104" height="56" rx="2" fill="url(#gBl)"/>',
        ],
        z: [1, 2],
      },
      {
        cam: [0, 0, 240, 160],
        art: [
          '<rect x="78" y="38" width="48" height="32" rx="2" fill="url(#gWh)"/>',
          '<circle cx="148" cy="54" r="12" fill="url(#gYe)"/>',
          '<line x1="84" y1="48" x2="118" y2="48"/><line x1="84" y1="56" x2="112" y2="56"/>',
        ],
        z: [3, 3, 4],
      },
    ],
  },
];

// ============================================================================
// EXACT PIXEL-ART SPRITES & ICONS PORTED 1:1 FROM TIỆM NÉT CỎ
// - Bitmaps (zi) + iconCanvas (e1) + Chest (_u) + Flag (Qn) + Trophy (Ou) + FrameFlag (on) + Ticket (Ln)
// ============================================================================

interface PixelBitmap {
  p: Record<string, string>;
  m: string[];
}

const BITMAPS: Record<string, PixelBitmap> = {
  "ask": {
    "p": {
      "k": "#2a1c1c"
    },
    "m": [
      ".kkk.",
      "k...k",
      "...k.",
      "..k..",
      ".....",
      "..k.."
    ]
  },
  "calendar": {
    "p": {
      "k": "#2a1c1c",
      "s": "#dce7f2",
      "m": "#8a9bb0",
      "l": "#ff6b61",
      "r": "#e53935",
      "w": "#fffaf0",
      "c": "#ead6b0",
      "g": "#b8a07a",
      "y": "#ff9f1c"
    },
    "m": [
      "..kk......kk..",
      ".kssk....kssk.",
      "kkmmkkkkkkmmkk",
      "kllllllllllllk",
      "krrrrrrrrrrrrk",
      "kkkkkkkkkkkkkk",
      "kwwwwwwwwwwwwk",
      "kwggwwggwwggwk",
      "kwwwwwwwwwwwwk",
      "kwggwwyywwggwk",
      "kwwwwwwwwwwwwk",
      "kwggwwggwwggwk",
      "kcccccccccccck",
      ".kkkkkkkkkkkk."
    ]
  },
  "bulletin": {
    "p": {
      "k": "#2a1c1c",
      "l": "#e5a45e",
      "b": "#c47a38",
      "d": "#8c4f1d",
      "c": "#f0c888",
      "w": "#fffaf0",
      "s": "#e6d5b8",
      "t": "#7a6a5a",
      "r": "#e53935",
      "p": "#ff8a80"
    },
    "m": [
      ".kkkkkkkkkkkkk.",
      "klllllllllllllk",
      "klkkkkkkkkkkkbk",
      "klkccckpkccckbk",
      "klkcckprrkcckbk",
      "klkcwwwrwwwckbk",
      "klkcwwwwwwwckbk",
      "klkcwtttttwckbk",
      "klkcwwwwwwwckbk",
      "klkcwttttwwckbk",
      "klkcwtttwwwckbk",
      "klkcwssssswckbk",
      "klkkkkkkkkkkkbk",
      "kdddddddddddddk",
      ".kkkkkkkkkkkkk."
    ]
  },
  "chart": {
    "p": {
      "k": "#2a1c1c",
      "w": "#fffaf0",
      "b": "#38a8f5",
      "y": "#ffd23a",
      "o": "#e59a10",
      "g": "#43b856",
      "l": "#8ef59a"
    },
    "m": [
      ".kkkkkkkkkk.",
      "kwwwwwwwwwwk",
      "kwwwwwwwllwk",
      "kwwwwwwwggwk",
      "kwwwwyywggwk",
      "kwwwwyowggwk",
      "kwbbwyowggwk",
      "kwbbwyowggwk",
      "kwbbwyowggwk",
      "kwwwwwwwwwwk",
      "kkkkkkkkkkkk"
    ]
  },
  "check": {
    "p": {
      "k": "#2a1c1c"
    },
    "m": [
      "......k",
      ".....kk",
      "k...kk.",
      "kk.kk..",
      ".kkk...",
      "..k...."
    ]
  },
  "clock": {
    "p": {
      "k": "#2a1c1c",
      "w": "#ffffff"
    },
    "m": [
      "..kkk..",
      ".kwwwk.",
      "kwwkwwk",
      "kwwkkwk",
      "kwwwwwk",
      ".kwwwk.",
      "..kkk.."
    ]
  },
  "close": {
    "p": {
      "k": "#2a1c1c"
    },
    "m": [
      "k.....k",
      "kk...kk",
      ".kk.kk.",
      "..kkk..",
      ".kk.kk.",
      "kk...kk",
      "k.....k"
    ]
  },
  "coin": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff8c4",
      "y": "#ffd43b",
      "s": "#f59e0b",
      "o": "#d97706",
      "d": "#9a4e00"
    },
    "m": [
      "....kkkkkkk....",
      "..kkhhhhhhokk..",
      ".khhhyyyyyoook.",
      ".khhyyyyyyyook.",
      "khhyyyydyyyyook",
      "khhyyydhdyyyook",
      "khyyydhhhdyyyok",
      "kyyyydhshdyyyok",
      "kyyyyydhdyyyook",
      "kyyyyyydyyyyook",
      "koyyyyyyyyysook",
      ".koyyyyyyssddk.",
      ".kooossssddddk.",
      "..kkdddddddkk..",
      "....kkkkkkk...."
    ]
  },
  "crown": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff7b8",
      "y": "#ffd23a",
      "o": "#d48806",
      "r": "#e53935",
      "p": "#ff8a80",
      "b": "#38bdf8",
      "v": "#9b1c1c"
    },
    "m": [
      "......kkkk......",
      ".kk..khyyok..kk.",
      "khyk.khyyok.kyok",
      "khyykkhyyokkhyok",
      "khyyyyyyyyyyyyok",
      "khyybyypryybyyok",
      "khyybyyrryybyyok",
      "khyyyyyyyyyyyyok",
      ".kooooooooooook.",
      ".kvvvvvvvvvvvvk.",
      ".khyyyyyyyyyyok.",
      "..kooooooooook..",
      "..kkkkkkkkkkkk.."
    ]
  },
  "fame": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff8c4",
      "y": "#ffd43b",
      "o": "#d97706",
      "r": "#e03131",
      "p": "#ff6b6b",
      "d": "#9b1c1c"
    },
    "m": [
      "....kkkkkk....",
      "..kkhhyyyokk..",
      ".khhhyyyyyook.",
      ".khyyhyyyyyok.",
      "khyyhhhyyyyyok",
      "khyyyhhyyyyyok",
      ".khyyyyyyyook.",
      ".koyyyyyyoodk.",
      "..kkooooookk..",
      "..kprk..kprk..",
      "..krrk..krrk..",
      ".krrdk..krrdk.",
      ".kddk....kddk.",
      ".kkk......kkk."
    ]
  },
  "gift": {
    "p": {
      "r": "#e53935",
      "y": "#ffd23a"
    },
    "m": [
      ".y...y.",
      "..y.y..",
      "rrryrrr",
      "rrryrrr",
      ".rryrr.",
      ".rryrr.",
      ".rryrr."
    ]
  },
  "hammer": {
    "p": {
      "g": "#9aa1ad",
      "d": "#5b606b",
      "b": "#b0702e"
    },
    "m": [
      "ggggg...",
      "gddgg...",
      "gggbb...",
      "...bb...",
      "....bb..",
      ".....bb.",
      "......bb"
    ]
  },
  "heart": {
    "p": {
      "r": "#ff4d6d",
      "w": "#ffc2cc"
    },
    "m": [
      ".rr.rr.",
      "rwrrrrr",
      "rrrrrrr",
      ".rrrrr.",
      "..rrr..",
      "...r..."
    ]
  },
  "lock": {
    "p": {
      "k": "#2a1c1c",
      "y": "#ffc107"
    },
    "m": [
      "..kkk..",
      ".k...k.",
      ".k...k.",
      "yyyyyyy",
      "yyykyyy",
      "yyykyyy",
      "yyyyyyy"
    ]
  },
  "megaphone": {
    "p": {
      "k": "#2a1c1c",
      "r": "#e53935",
      "p": "#ff7a70",
      "d": "#a81d1d",
      "w": "#fffaf0",
      "c": "#e6d5b8",
      "g": "#94a3b8",
      "s": "#475569",
      "y": "#ffd23a",
      "h": "#fff8c4"
    },
    "m": [
      ".........kkk....",
      ".......kkppk....",
      ".....kkwwppk..y.",
      "...kkwwwwppk.hy.",
      ".kkggwwwwprk....",
      "kggkkwwwwprk.hyy",
      "ksskkwwwwprk....",
      ".kkggccccrdk.hy.",
      "...kkccccrdk..y.",
      "....kggkkddk....",
      "....kssk.kkk....",
      ".....kssk.......",
      ".....kssk.......",
      "......kkk......."
    ]
  },
  "people": {
    "p": {
      "k": "#2a1c1c",
      "h": "#4a3022",
      "s": "#ffd2a6",
      "e": "#f0b27a",
      "b": "#38a8f5",
      "l": "#7cc8ff",
      "g": "#43b856",
      "p": "#80e68e"
    },
    "m": [
      "..kkkk....kkkk..",
      ".khhhhk..khhhhk.",
      ".kssssk..kssssk.",
      ".kseeek..kseeek.",
      "..kkkk....kkkk..",
      ".kllllk..kppppk.",
      "klbbbbk..kpggggk",
      "kbbbbbbkkpgggggk",
      "kbbbbbbkkggggggk",
      "kbbbbbbkkggggggk",
      ".kkkkkk..kkkkkk."
    ]
  },
  "receipt": {
    "p": {
      "k": "#2a1c1c",
      "w": "#fffaf0",
      "c": "#efe3cc",
      "s": "#8a7a62",
      "g": "#2f9e44",
      "l": "#69db7c",
      "y": "#ffd43b"
    },
    "m": [
      "..kkkkkkkkkk..",
      ".kwwwwwwwwwwk.",
      ".kwyyywwwwwwk.",
      ".kwssswwssswk.",
      ".kwwwwwwwwwwk.",
      ".kwsssssswcck.",
      ".kwwwwwwkgggk.",
      ".kwsssskglglk.",
      ".kwwwwkgglggk.",
      ".kccccckgggk..",
      ".kwkwwkwkkk...",
      "..k.kk.k......"
    ]
  },
  "star": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff9cc",
      "y": "#ffd23a",
      "o": "#e68a00"
    },
    "m": [
      "......kkk......",
      ".....khyok.....",
      ".....khyok.....",
      "....khyyyok....",
      "kkkkkhyyyokkkkk",
      "khhhyyyyyyyyyok",
      ".khyyyyyyyyyok.",
      "..khyyyyyyyok..",
      "...khyyyyyok...",
      "...khyyyyyok...",
      "..khyyykyyyok..",
      "..khyok.koyok..",
      ".khyok...koyok.",
      ".khhk.....kook.",
      ".kkk.......kkk."
    ]
  },
  "sun": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff9db",
      "y": "#ffd43b",
      "o": "#ff922b",
      "d": "#d9480f"
    },
    "m": [
      "......kk......",
      "..kk..ko..kk..",
      "..ko.kkkk.ok..",
      "....khyyok....",
      "...khhhyyok...",
      "kk.khhyyyok.kk",
      "kokhyyyyyyokok",
      "kk.khyyyyok.kk",
      "...koyyyook...",
      "....kooodk....",
      "..ko.kkkk.ok..",
      "..kk..kd..kk..",
      "......kk......"
    ]
  },
  "trophy": {
    "p": {
      "y": "#ffd23a",
      "o": "#c88a00"
    },
    "m": [
      "oyyyyyo",
      "yoyyyoy",
      ".oyyyo.",
      "..oyo..",
      "...o...",
      "..ooo.."
    ]
  },
  "warn": {
    "p": {
      "y": "#ffcf33",
      "k": "#2a1c1c"
    },
    "m": [
      "...y...",
      "..yky..",
      "..yky..",
      ".yykyy.",
      ".yyyyy.",
      "yyykyyy",
      "yyyyyyy"
    ]
  },
  "home": {
    "p": {
      "k": "#2a1c1c",
      "r": "#e04b36",
      "h": "#ff7a5c",
      "d": "#b53020",
      "w": "#fff6df",
      "c": "#e8d5b0",
      "b": "#5cb8eb",
      "l": "#cef0ff",
      "o": "#a65f2a",
      "p": "#7a4018",
      "y": "#ffd44d",
      "g": "#4aa148",
      "e": "#76cc68"
    },
    "m": [
      "......kkkk......",
      "....kkhhhhkk....",
      "...khhrrrrhhk...",
      "..khrrrrrrrrhk..",
      ".kddddddddddddk.",
      "krrwwrrwwrrwwrrk",
      "krrwwrrwwrrwwrrk",
      ".kkkkkkkkkkkkkk.",
      "..kwwwwwwwwwwk..",
      "..kwlbbwwoopwk..",
      "..kwbbbwwopywk..",
      "..kwcccwwoopwk..",
      "..kwwwwcwoopwk..",
      ".keeggggggggeek.",
      ".kggggggggggggk.",
      "..kkkkkkkkkkkk.."
    ]
  },
  "chat": {
    "p": {
      "k": "#2a1c1c",
      "l": "#94daff",
      "b": "#38a8f5",
      "d": "#1c76c2",
      "w": "#fffaf0",
      "y": "#ffd23a",
      "o": "#e59a10"
    },
    "m": [
      ".kkkkkkkkkk....",
      "kllllllllllk...",
      "klbbbbbbbbbk...",
      "kbbbbbbbbbbkkk.",
      "kbwwbwwbwwbkyyk",
      "kbwwbwwbwwbkyyk",
      "kbbbbbbbbbbkyyk",
      "kddddddddddkook",
      ".kkddkkkkkkkook",
      "..kdk....kkook.",
      "..kk......kkok.",
      "...........kkk."
    ]
  },
  "up": {
    "p": {
      "k": "#2a1c1c",
      "l": "#8ef59a",
      "g": "#38b849",
      "d": "#1f7a2d",
      "y": "#ffd43b",
      "w": "#fff9db"
    },
    "m": [
      "......kk......",
      ".....kllk.....",
      "....kllggk....",
      "...kllggggk...",
      "..kllggggddk..",
      ".kllggggggddk.",
      "kllggggggggddk",
      "kkkkllggddkkkk",
      "...kllggddk.y.",
      "...kllggddkywy",
      "...kllggddk.y.",
      ".y.kllggddk...",
      "...kddddddk...",
      "...kkkkkkkk..."
    ]
  },
  "money": {
    "p": {
      "k": "#2a1c1c",
      "l": "#b2f2bb",
      "g": "#40c057",
      "d": "#2b8a3e",
      "y": "#ffd43b",
      "o": "#e67700"
    },
    "m": [
      ".kkkkkkkkkkkk.",
      "kllggggggggggk",
      "klggddyyddgggk",
      "kggddyyyyddggk",
      "kggddyyyyddggk",
      "kggddyooyddgdk",
      "kggggggggggddk",
      "kddddddddddddk",
      ".kkkkkkkkkkkk."
    ]
  },
  "fan": {
    "p": {
      "k": "#2a1c1c",
      "w": "#e7f5ff",
      "l": "#74c0fc",
      "b": "#339af0",
      "d": "#1c7ed6",
      "s": "#adb5bd",
      "g": "#495057"
    },
    "m": [
      "....kkkkkk....",
      "..kkwwllbbkk..",
      ".kwwkllllkbbk.",
      ".kwlllkklllbbk",
      "kwlllksgkbllbk",
      "klbbbkgskbbddk",
      ".kbbbkllkbbdk.",
      ".kbbkddddkddk.",
      "..kkddddddkk..",
      "....kkggkk....",
      ".....kggk.....",
      "...kksssskk...",
      "..kggggggggk..",
      "..kkkkkkkkkk.."
    ]
  },
  "bolt": {
    "p": {
      "k": "#2a1c1c",
      "w": "#fff9db",
      "y": "#ffd43b",
      "o": "#f59f00",
      "d": "#d9480f"
    },
    "m": [
      "......kkkkkk..",
      ".....kwwyyyk..",
      "....kwwyyyk...",
      "...kwwyyyok...",
      "..kwwyyyook...",
      ".kwwyyyyyykkk.",
      ".kwwwwyyyyyok.",
      "..kkkkkkyyook.",
      "......kyyook..",
      ".....kyyook...",
      "....kyoodk....",
      "...kyoodk.....",
      "...kddkk......",
      "...kkk........"
    ]
  },
  "book": {
    "p": {
      "k": "#2a1c1c",
      "w": "#fffaf0",
      "c": "#f3e5c8",
      "s": "#b08968",
      "b": "#c06c28",
      "d": "#7f3f10",
      "r": "#e03131",
      "y": "#ffd43b",
      "h": "#fff3bf"
    },
    "m": [
      "......ky......",
      ".....kyhy.....",
      "..kkkkkykkkk..",
      ".kwwwk..kwwwk.",
      "kwwwwk..kwwwwk",
      "kwsswk..kwsswk",
      "kwwwwk..kwwwwk",
      "kwsswk..kwrwwk",
      "kcccck..kcrcck",
      "kbbbbkkkkbbbbk",
      "kddddkrrkddddk",
      ".kkkkkrrkkkkk.",
      "......kk......"
    ]
  },
  "cart": {
    "p": {
      "k": "#2a1c1c"
    },
    "m": [
      "kk......",
      ".kkkkkkk",
      ".k.....k",
      ".kkkkkkk",
      ".k......",
      "..kkkkk.",
      "..k...k."
    ]
  },
  "cup": {
    "p": {
      "y": "#ffd23a",
      "o": "#c88a00"
    },
    "m": [
      "oyyyyyo",
      "yoyyyoy",
      ".oyyyo.",
      "..oyo..",
      "...o...",
      "..ooo.."
    ]
  },
  "kitchen": {
    "p": {
      "w": "#e8e8e8",
      "k": "#555",
      "r": "#e05a3a"
    },
    "m": [
      "..www..",
      ".wwwww.",
      ".wkkkw.",
      ".wwwww.",
      "rrrrrrr",
      "r.....r"
    ]
  },
  "pc": {
    "p": {
      "k": "#2a2a31",
      "b": "#46b3ff",
      "g": "#888"
    },
    "m": [
      "kkkkkkk",
      "kbbbbbk",
      "kbbbbbk",
      "kbbbbbk",
      "kkkkkkk",
      "...g...",
      ".ggggg."
    ]
  },
  "plant": {
    "p": {
      "g": "#4caf50",
      "d": "#2e7d32",
      "b": "#b5651d"
    },
    "m": [
      ".g.g.",
      "ggdgg",
      ".gdg.",
      "..d..",
      ".bbb.",
      ".bbb."
    ]
  },
  "tag": {
    "p": {
      "k": "#2a1c1c",
      "y": "#ffd23a"
    },
    "m": [
      "...kkkkk",
      "..kyyyyk",
      ".kyyyyyk",
      "kyykyyyk",
      ".kyyyyyk",
      "..kyyyyk",
      "...kkkkk"
    ]
  },
  "unlock": {
    "p": {
      "k": "#2a1c1c",
      "y": "#ffc107"
    },
    "m": [
      "..kkk..",
      ".k...k.",
      ".k.....",
      "yyyyyyy",
      "yyykyyy",
      "yyykyyy",
      "yyyyyyy"
    ]
  },
  // --- New original pixel-art icons crafted for Tiệm Bán Trái Cây ---
  "watermelon": {
    "p": {
      "k": "#2a1c1c",
      "g": "#2f9e44",
      "l": "#74d680",
      "w": "#fff5db",
      "r": "#f03e3e",
      "h": "#ff8787",
      "s": "#2a1c1c"
    },
    "m": [
      ".....kkkk.....",
      "...kkhhrrkk...",
      "..khrrrrrrrk..",
      ".khrsrssrrrrk.",
      ".krrrrrrrrsrk.",
      "krrsrrrrsrrrrk",
      "kwwwwwwwwwwwwk",
      "kllllllllllllk",
      ".kggggggggggk.",
      "..kggggggggk..",
      "...kkkkkkkk..."
    ]
  },
  "orange": {
    "p": {
      "k": "#2a1c1c",
      "g": "#37b24d",
      "e": "#8ce99a",
      "b": "#7c4a1d",
      "h": "#ffe066",
      "o": "#ff922b",
      "d": "#d9480f"
    },
    "m": [
      "......kk.kkk..",
      ".....kbbkeegk.",
      "...kkkbkkggkk.",
      "..khhhooooook.",
      ".khhoooooooook",
      ".khooooooooodk",
      ".koooooooooodk",
      ".koooooooooddk",
      "..koooooooddk.",
      "...koodddddk..",
      "....kkkkkkk..."
    ]
  },
  "mango": {
    "p": {
      "k": "#2a1c1c",
      "b": "#7c4a1d",
      "g": "#40c057",
      "e": "#96f2d7",
      "h": "#fff3bf",
      "y": "#fcc419",
      "o": "#f76707",
      "r": "#e8590c"
    },
    "m": [
      ".......kkk....",
      "......keggk...",
      "....kkbkkkk...",
      "...khhhyyyyk..",
      "..khhyyyyyyok.",
      "..khyyyyyyook.",
      ".khyyyyyyoook.",
      ".kyyyyyyooork.",
      "..kyyyyooork..",
      "...koooorkk...",
      "....kkkkk....."
    ]
  },
  "lantern": {
    "p": {
      "k": "#2a1c1c",
      "y": "#ffd43b",
      "o": "#d97706",
      "r": "#e03131",
      "h": "#ff8787",
      "d": "#a61e1e"
    },
    "m": [
      ".....kkkk.....",
      "....kyyyyk....",
      "..kkrrrrrrkk..",
      ".krhrrryrrrdk.",
      "krhrrryyyrrrdk",
      "krhrrryyyrrrdk",
      "krrrrrryrrrrdk",
      ".krrrrrrrrddk.",
      "..kkddddddkk..",
      "....koooook...",
      ".....k..k.....",
      ".....y..y....."
    ]
  },
  "gem": {
    "p": {
      "k": "#2a1c1c",
      "w": "#e7f5ff",
      "l": "#74c0fc",
      "b": "#339af0",
      "d": "#1864ab"
    },
    "m": [
      "...kkkkkkkk...",
      "..kwwllllbbk..",
      ".kwwlllbbbbdk.",
      "kwwlllbbbbbbdk",
      "kllllllllbbbdk",
      ".klllllbbbbdk.",
      "..klllbbbbdk..",
      "...kllbbbdk...",
      "....klbbdk....",
      ".....kddk.....",
      "......kk......"
    ]
  },
  "basket": {
    "p": {
      "k": "#2a1c1c",
      "r": "#ff5252",
      "y": "#ffd43b",
      "g": "#51cf66",
      "p": "#cc5de8",
      "l": "#e8b474",
      "b": "#c07d38",
      "d": "#7f4b18"
    },
    "m": [
      "....kkkkkk....",
      "...k......k...",
      "..k.krrkgyyk..",
      ".k.krppkgyyyk.",
      "kkkkkkkkkkkkkk",
      "kllllllllllllk",
      ".kblblblblbbk.",
      ".kdbdbdbdbddk.",
      "..kblblblbbk..",
      "..kddddddddk..",
      "...kkkkkkkk..."
    ]
  },
  "umbrella": {
    "p": {
      "k": "#2a1c1c",
      "r": "#ff6b6b",
      "w": "#fff9db",
      "b": "#4dabf7",
      "s": "#947049",
      "d": "#5c3d22"
    },
    "m": [
      "......kk......",
      "....kkwwkk....",
      "..kkrrwwbbkk..",
      ".krrrrwwbbbbk.",
      "krrrrrwwbbbbbk",
      "kkkkkkkkkkkkkk",
      "......ks......",
      "......ks......",
      "......ks......",
      "....kkdk......",
      "....kkk......."
    ]
  },
  "blender": {
    "p": {
      "k": "#2a1c1c",
      "g": "#d0ebff",
      "w": "#ffffff",
      "o": "#ff922b",
      "r": "#ff6b6b",
      "s": "#868e96",
      "d": "#495057",
      "y": "#ffd43b"
    },
    "m": [
      "...kkkkkkkk...",
      "..kddddddddk..",
      "...kggwwggk...",
      "...kgoooogk...",
      "...kgrrrrgk...",
      "...kgryrrgk...",
      "....krrrrk....",
      "...kkkkkkkk...",
      "..kssssssssk..",
      "..ksssyssssk..",
      "..kddddddddk..",
      "..kkkkkkkkkk.."
    ]
  },
  "smile": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff3bf",
      "y": "#ffd43b",
      "o": "#f08c00",
      "p": "#ff8787"
    },
    "m": [
      "...kkkkkkkk...",
      "..khhhyyyyyk..",
      ".khyyyyyyyyyk.",
      "khyykkyyykkyyk",
      "kyyykkyyykkyyk",
      "kypyyyyyyyypyk",
      "kyyykppppkyyyk",
      "kyyyykppkyyyok",
      ".kyyykkkkyyok.",
      "..koooooooook.",
      "...kkkkkkkk..."
    ]
  },
  "bench": {
    "p": {
      "k": "#2a1c1c",
      "l": "#f0c888",
      "b": "#c47a38",
      "d": "#84481a",
      "g": "#69db7c"
    },
    "m": [
      ".kkkkkkkkkkkk.",
      "kllllllllllllk",
      "kbbbbbbbbbbbbk",
      ".kkkkkkkkkkkk.",
      ".kbb......bbk.",
      "kllllllllllllk",
      "kddddddddddddk",
      ".kdd......ddk.",
      ".kdd......ddk.",
      ".kkk......kkk."
    ]
  },
  "ledger": {
    "p": {
      "k": "#2a1c1c",
      "r": "#c92a2a",
      "h": "#ff6b6b",
      "y": "#ffd43b",
      "w": "#fff9db",
      "d": "#7a1414"
    },
    "m": [
      "..kkkkkkkkkk..",
      ".khhrrrrrrrrk.",
      ".khrryyyyrrrk.",
      ".khrryrryrrrk.",
      ".khrryyyyrrrk.",
      ".khrrrrrrrrrk.",
      ".khrryyyyrrrk.",
      ".khrrrrrrrrrk.",
      ".kddddddddddk.",
      ".kwwwwwwwwwwk.",
      "..kkkkkkkkkk.."
    ]
  },
  "waterdrop": {
    "p": {
      "k": "#2a1c1c",
      "w": "#e7f5ff",
      "l": "#74c0fc",
      "b": "#228be6",
      "d": "#1864ab",
      "y": "#ffd43b"
    },
    "m": [
      "......kk......",
      ".....kllk.....",
      "....kwwllk....",
      "...kwwllbbk...",
      "..kwwllbbbbk..",
      "..kwllbbbybk..",
      "..kllbbbyybk..",
      "..kllbbbbydk..",
      "...kbbbbddk...",
      "....kddddk....",
      ".....kkkk....."
    ]
  },
  "trowel": {
    "p": {
      "k": "#2a1c1c",
      "w": "#f1f3f5",
      "s": "#adb5bd",
      "d": "#495057",
      "b": "#c47a38",
      "l": "#e8b474"
    },
    "m": [
      "........kkkk..",
      ".......kwwwsk.",
      "......kwwsssk.",
      ".....kwwssddk.",
      "....kwwssddk..",
      "....kssddkk...",
      "...kddkkk.....",
      "..kllk........",
      ".kllbk........",
      ".kbbk.........",
      "..kk.........."
    ]
  },
  "lixi": {
    "p": {
      "k": "#2a1c1c",
      "r": "#e03131",
      "h": "#ff6b6b",
      "d": "#a61e1e",
      "y": "#ffd43b",
      "w": "#fff3bf"
    },
    "m": [
      "..kkkkkkkkkk..",
      ".khhrrrrrrrrk.",
      ".krrkrrrrkrrk.",
      ".krrrkwwkrrrk.",
      ".krrkkyykkrrk.",
      ".krrrkwwkrrrk.",
      ".krrrrrrrrrrk.",
      ".krrryyyyrrrk.",
      ".krrrrrrrrrrk.",
      ".kddddddddddk.",
      "..kkkkkkkkkk.."
    ]
  },
  "frame_ico": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff3bf",
      "y": "#ffd43b",
      "o": "#d97706",
      "r": "#e03131",
      "w": "#fffaf0"
    },
    "m": [
      ".kkkkkkkkkkkk.",
      "khhhyyyyyyrrrk",
      "khykkkkkkkkrrk",
      "khykwwwwwwkyok",
      "khykwwwwwwkyok",
      "khykwwwwwwkyok",
      "khykwwwwwwkyok",
      "khykkkkkkkkook",
      "kooooooooooook",
      ".kkkkkkkkkkkk."
    ]
  },
  "bubble_ico": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff3bf",
      "y": "#ffd43b",
      "w": "#fffaf0",
      "r": "#e03131",
      "c": "#ffe8cc"
    },
    "m": [
      ".kkkkkkkkkkkk.",
      "khhhyyyyyyyyyk",
      "kywwwwwwwwwwyk",
      "kywwrrwwrrwwyk",
      "kywwwwwwwwwwyk",
      "kycccccccccyyk",
      "kkyyyyyyyyyykk",
      "...kkykk......",
      "..kkyk........",
      "..kkk........."
    ]
  },
  "pillar_ico": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff3bf",
      "y": "#ffd43b",
      "o": "#d97706",
      "b": "#339af0",
      "l": "#74c0fc"
    },
    "m": [
      "...kkkkkkkk...",
      "..kllbbbbllk..",
      "..klbbbbbbbk..",
      "...kkhyyokk...",
      "..khhyyyyyok..",
      ".khyyyhhyyyok.",
      ".khyyyyyyyyok.",
      "..koyyyyyook..",
      "...kooooook...",
      "....kkkkkk...."
    ]
  },
  "flag_ico": {
    "p": {
      "k": "#2a1c1c",
      "y": "#ffd43b",
      "b": "#c47a38",
      "r": "#e03131",
      "h": "#ff8787",
      "d": "#a61e1e"
    },
    "m": [
      "..kkk.........",
      "..kyk.........",
      "..kbkkkkkkkk..",
      "..kbkhhrrrrrk.",
      "..kbkrrryyrrk.",
      "..kbkrrryyrrk.",
      "..kbkrrrrdddk.",
      "..kbkkkkkkkk..",
      "..kbk.........",
      ".kbbbk........",
      ".kkkkk........"
    ]
  },
  "veteran_ico": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff8c4",
      "y": "#ffd43b",
      "o": "#d97706",
      "r": "#e03131",
      "p": "#ff8787"
    },
    "m": [
      "....kkkkkk....",
      "..kkhyyyyokk..",
      ".khyyprryyyok.",
      ".khyyrryyyyok.",
      "khyyyyyyyyyyok",
      "khyyyyhhyyyyok",
      ".koyyyyyyyyok.",
      ".krrkoooookrrk",
      "..krk.kk.krk..",
      "..kk......kk.."
    ]
  },
  "tipjar": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff9c4",
      "y": "#ffd43b",
      "o": "#d97706",
      "b": "#b86b2b",
      "l": "#eab676",
      "g": "#e7f5ff",
      "w": "#ffffff",
      "c": "#74c0fc",
      "r": "#e03131",
      "p": "#ff8787"
    },
    "m": [
      ".....kkkk.....",
      "....khyyok....",
      "...kkhyokkk...",
      "..kllllllllk..",
      "..kbbbbbbbbk..",
      "...kkkkkkkk...",
      "..kgwwwwggck..",
      ".kgwgprgrrgck.",
      ".kgwgprrrrgck.",
      ".kgyygprryyck.",
      ".kgyhyyryyyok.",
      ".koyyyyyyoook.",
      "..kooooooook..",
      "...kkkkkkkk..."
    ]
  },
  "icedtea": {
    "p": {
      "k": "#2a1c1c",
      "g": "#37b24d",
      "e": "#8ce99a",
      "w": "#ffffff",
      "i": "#a5d8ff",
      "b": "#4dabf7",
      "h": "#ffe066",
      "a": "#f59f00",
      "d": "#c86d0a",
      "c": "#d0ebff"
    },
    "m": [
      ".........kkk..",
      "........kgek..",
      "..kkkk..kggk..",
      ".kgeegkkkggk..",
      ".kgeggggggkk..",
      ".kkcwwwwwwck..",
      "..kcwiibwwck..",
      "..kchaahihck..",
      "..kchhaaahck..",
      "..kcaiaaadck..",
      "...kcaaadck...",
      "...kcaaadck...",
      "...kccddcck...",
      "....kkkkkk...."
    ]
  },
  "craft_cup": {
    "p": {
      "k": "#2a1c1c",
      "y": "#ffd43b",
      "h": "#fff9c4",
      "r": "#f03e3e",
      "p": "#ff8787",
      "o": "#ff922b",
      "w": "#fffaf0",
      "g": "#40c057",
      "e": "#8ce99a",
      "s": "#a5d8ff",
      "b": "#339af0"
    },
    "m": [
      "..y......kkk...",
      ".yhy....kprk...",
      "..y..kk.krrk...",
      "....keekkkpk...",
      "...kegwwwwkk...",
      "...kkwwwwwwk...",
      "..kssppppppsk..",
      "..ksprrrrrrsk..",
      "..ksohyyyyysk..",
      "...ksooooosk...",
      "....ksooosk....",
      ".....kbsbk.....",
      "......kbk......",
      "....kkssskk....",
      "....kkkkkkk...."
    ]
  },
  "gold_clock": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff9c4",
      "y": "#ffd43b",
      "o": "#f59f00",
      "d": "#b45309",
      "w": "#fffdf5",
      "c": "#f1e4c3",
      "r": "#e03131"
    },
    "m": [
      ".kkk..yhy..kkk.",
      "khyyk..y..kyyok",
      "kyyookkkkkkoodk",
      ".kkkhhyyyyyokk.",
      "..khywwwwwyok..",
      ".khywwwkwwwyok.",
      ".khywwwkwwwyok.",
      ".khywkkrwwwyok.",
      ".khywkwwwwwyok.",
      ".koywcccccwook.",
      "..koywwwwwodk..",
      "...kkoodddkk...",
      "..kdkkkkkkkdk..",
      "..kk.......kk.."
    ]
  },
  "laurel_star": {
    "p": {
      "k": "#2a1c1c",
      "h": "#fff9c4",
      "y": "#ffd43b",
      "o": "#d97706",
      "e": "#8ce99a",
      "g": "#37b24d",
      "d": "#2b8a3e",
      "r": "#e03131",
      "p": "#ff8787"
    },
    "m": [
      "......kkk......",
      "..kk.khyok.kk..",
      ".keekhyyyokeek.",
      "kegkhhhyyyokgek",
      "kgdkkhyyyyokdgk",
      "kdk.khyyyok.kdk",
      "kdgk.khyok.kgdk",
      ".kdkkhykyokkdk.",
      ".kddk.k.k.kddk.",
      "..kddkprpkddk..",
      "...kkprrrpkk...",
      "....krrkrrk....",
      "...krrk.krrk...",
      "...kkk...kkk..."
    ]
  }
};

const ICON_CANVAS_CACHE = new Map<string, HTMLCanvasElement>();
const DATA_URL_CACHE = new Map<string, string>();

// Exact Vé Fruit pixel-art SVG from src/game.js (FRUIT_TICKET_ICON_URI),
// cropped cleanly to viewBox="0 2 16 12" so it fills button/chip/fund heights identically.
const TICKET_SVG_URL =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 2 16 12" shape-rendering="crispEdges" aria-hidden="true">' +
      '<rect x="1" y="3" width="14" height="10" fill="#2b1740"/>' +
      '<rect x="0" y="4" width="16" height="3" fill="#2b1740"/>' +
      '<rect x="0" y="9" width="16" height="3" fill="#2b1740"/>' +
      '<rect x="1" y="4" width="14" height="8" fill="#ffe5ee"/>' +
      '<rect x="1" y="7" width="1" height="2" fill="#2b1740"/>' +
      '<rect x="14" y="7" width="1" height="2" fill="#2b1740"/>' +
      '<rect x="1" y="4" width="14" height="1" fill="#fff8ee"/>' +
      '<rect x="1" y="11" width="14" height="1" fill="#f3abc2"/>' +
      '<rect x="4" y="4" width="1" height="1" fill="#2ea44f"/>' +
      '<rect x="5" y="4" width="2" height="1" fill="#7ee787"/>' +
      '<rect x="7" y="4" width="1" height="1" fill="#2ea44f"/>' +
      '<rect x="11" y="4" width="1" height="1" fill="#d96e8c"/>' +
      '<rect x="3" y="5" width="1" height="1" fill="#ff2e55"/>' +
      '<rect x="4" y="5" width="1" height="1" fill="#ff8aa1"/>' +
      '<rect x="5" y="5" width="2" height="1" fill="#2ea44f"/>' +
      '<rect x="7" y="5" width="1" height="1" fill="#ff2e55"/>' +
      '<rect x="8" y="5" width="1" height="1" fill="#b81737"/>' +
      '<rect x="3" y="6" width="1" height="1" fill="#ff2e55"/>' +
      '<rect x="4" y="6" width="1" height="1" fill="#ffe875"/>' +
      '<rect x="5" y="6" width="2" height="1" fill="#ff2e55"/>' +
      '<rect x="7" y="6" width="1" height="1" fill="#ffe875"/>' +
      '<rect x="8" y="6" width="1" height="1" fill="#b81737"/>' +
      '<rect x="11" y="6" width="1" height="1" fill="#d96e8c"/>' +
      '<rect x="12" y="6" width="1" height="1" fill="#f7b529"/>' +
      '<rect x="3" y="7" width="2" height="1" fill="#ff2e55"/>' +
      '<rect x="5" y="7" width="1" height="1" fill="#ffe875"/>' +
      '<rect x="6" y="7" width="1" height="1" fill="#ff2e55"/>' +
      '<rect x="7" y="7" width="2" height="1" fill="#b81737"/>' +
      '<rect x="12" y="7" width="1" height="1" fill="#fff199"/>' +
      '<rect x="13" y="7" width="1" height="1" fill="#f7b529"/>' +
      '<rect x="4" y="8" width="2" height="1" fill="#ff2e55"/>' +
      '<rect x="6" y="8" width="2" height="1" fill="#b81737"/>' +
      '<rect x="11" y="8" width="1" height="1" fill="#d96e8c"/>' +
      '<rect x="12" y="8" width="1" height="1" fill="#f7b529"/>' +
      '<rect x="5" y="9" width="1" height="1" fill="#ff2e55"/>' +
      '<rect x="6" y="9" width="1" height="1" fill="#b81737"/>' +
      '<rect x="11" y="10" width="1" height="1" fill="#d96e8c"/>' +
    '</svg>'
  );

// Exact in-game money bundle pixel SVG (from src/homeUI.ts)
const GAME_MONEY_SVG_URL =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 15" shape-rendering="crispEdges" aria-hidden="true">' +
      '<rect x="14" y="0" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="13" y="1" width="1" height="1" fill="#2a1c1c"/><rect x="14" y="1" width="1" height="1" fill="#fff0a0"/><rect x="15" y="1" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="12" y="2" width="1" height="1" fill="#2a1c1c"/><rect x="13" y="2" width="1" height="1" fill="#fff0a0"/><rect x="14" y="2" width="1" height="1" fill="#b8841e"/><rect x="15" y="2" width="1" height="1" fill="#f7c948"/><rect x="16" y="2" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="3" y="3" width="9" height="1" fill="#2a1c1c"/><rect x="12" y="3" width="2" height="1" fill="#fff0a0"/><rect x="14" y="3" width="1" height="1" fill="#b8841e"/><rect x="15" y="3" width="2" height="1" fill="#f7c948"/><rect x="17" y="3" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="2" y="4" width="1" height="1" fill="#2a1c1c"/><rect x="3" y="4" width="3" height="1" fill="#b4ecbe"/><rect x="6" y="4" width="1" height="1" fill="#e0302a"/><rect x="7" y="4" width="1" height="1" fill="#b8241e"/><rect x="8" y="4" width="1" height="1" fill="#b4ecbe"/><rect x="9" y="4" width="1" height="1" fill="#e8f8ea"/><rect x="10" y="4" width="2" height="1" fill="#b4ecbe"/><rect x="12" y="4" width="1" height="1" fill="#fff0a0"/><rect x="13" y="4" width="2" height="1" fill="#b8841e"/><rect x="15" y="4" width="2" height="1" fill="#f7c948"/><rect x="17" y="4" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="2" y="5" width="1" height="1" fill="#2a1c1c"/><rect x="3" y="5" width="3" height="1" fill="#7ccf8a"/><rect x="6" y="5" width="1" height="1" fill="#e0302a"/><rect x="7" y="5" width="1" height="1" fill="#b8241e"/><rect x="8" y="5" width="3" height="1" fill="#e8f8ea"/><rect x="11" y="5" width="2" height="1" fill="#7ccf8a"/><rect x="13" y="5" width="3" height="1" fill="#f7c948"/><rect x="16" y="5" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="1" y="6" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="6" width="1" height="1" fill="#7ccf8a"/><rect x="3" y="6" width="3" height="1" fill="#3a7a4a"/><rect x="6" y="6" width="1" height="1" fill="#e0302a"/><rect x="7" y="6" width="1" height="1" fill="#b8241e"/><rect x="8" y="6" width="3" height="1" fill="#e8f8ea"/><rect x="11" y="6" width="5" height="1" fill="#3a7a4a"/><rect x="16" y="6" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="1" y="7" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="7" width="4" height="1" fill="#4a9a5a"/><rect x="6" y="7" width="1" height="1" fill="#e0302a"/><rect x="7" y="7" width="1" height="1" fill="#b8241e"/><rect x="8" y="7" width="7" height="1" fill="#4a9a5a"/><rect x="15" y="7" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="1" y="8" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="8" width="4" height="1" fill="#3a7a4a"/><rect x="6" y="8" width="1" height="1" fill="#e0302a"/><rect x="7" y="8" width="1" height="1" fill="#b8241e"/><rect x="8" y="8" width="7" height="1" fill="#3a7a4a"/><rect x="15" y="8" width="1" height="1" fill="#7ccf8a"/><rect x="16" y="8" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="2" y="9" width="1" height="1" fill="#2a1c1c"/><rect x="3" y="9" width="3" height="1" fill="#4a9a5a"/><rect x="6" y="9" width="1" height="1" fill="#e0302a"/><rect x="7" y="9" width="1" height="1" fill="#b8241e"/><rect x="8" y="9" width="8" height="1" fill="#4a9a5a"/><rect x="16" y="9" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="1" y="10" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="10" width="1" height="1" fill="#7ccf8a"/><rect x="3" y="10" width="3" height="1" fill="#3a7a4a"/><rect x="6" y="10" width="1" height="1" fill="#e0302a"/><rect x="7" y="10" width="1" height="1" fill="#b8241e"/><rect x="8" y="10" width="8" height="1" fill="#3a7a4a"/><rect x="16" y="10" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="1" y="11" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="11" width="4" height="1" fill="#4a9a5a"/><rect x="6" y="11" width="1" height="1" fill="#e0302a"/><rect x="7" y="11" width="1" height="1" fill="#b8241e"/><rect x="8" y="11" width="7" height="1" fill="#4a9a5a"/><rect x="15" y="11" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="1" y="12" width="1" height="1" fill="#2a1c1c"/><rect x="2" y="12" width="4" height="1" fill="#3a7a4a"/><rect x="6" y="12" width="1" height="1" fill="#e0302a"/><rect x="7" y="12" width="1" height="1" fill="#b8241e"/><rect x="8" y="12" width="7" height="1" fill="#3a7a4a"/><rect x="15" y="12" width="1" height="1" fill="#2a1c1c"/>' +
      '<rect x="2" y="13" width="4" height="1" fill="#2a1c1c"/><rect x="6" y="13" width="1" height="1" fill="#e0302a"/><rect x="7" y="13" width="1" height="1" fill="#b8241e"/><rect x="8" y="13" width="7" height="1" fill="#2a1c1c"/>' +
      '<rect x="6" y="14" width="2" height="1" fill="#2a1c1c"/>' +
    '</svg>'
  );

function shadeHex(hex: string, amount: number): string {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#1f6fc4";
  const num = parseInt(clean.slice(1), 16);
  const ch = (c: number) =>
    Math.max(0, Math.min(255, Math.round(c + (amount > 0 ? (255 - c) * amount : c * amount))));
  return `rgb(${ch(num >> 16)},${ch((num >> 8) & 255)},${ch(num & 255)})`;
}

export function mapGuildIconToKey(raw?: string): string {
  const val = String(raw || "").trim();
  if (BITMAPS[val]) return val;
  if (val === "fruit") return "watermelon";
  if (val === "shop") return "home";
  if (val.includes("👑")) return "crown";
  if (val.includes("⭐") || val.includes("🌟") || val.includes("✨")) return "star";
  if (val.includes("🏆") || val.includes("🎖")) return "trophy";
  if (val.includes("🏪") || val.includes("🌴")) return "home";
  if (val.includes("❤") || val.includes("💛")) return "heart";
  if (val.includes("🍉")) return "watermelon";
  if (val.includes("🍊")) return "orange";
  if (val.includes("🥭") || val.includes("🍍")) return "mango";
  if (val.includes("🏮")) return "lantern";
  if (val.includes("💎")) return "gem";
  if (val.includes("📣")) return "megaphone";
  if (val.includes("😊")) return "smile";
  if (val.includes("⚡")) return "bolt";
  if (val.includes("⛱") || val.includes("❄")) return "umbrella";
  if (val.includes("🥤") || val.includes("🍹")) return "blender";
  if (val.includes("🪑")) return "bench";
  if (val.includes("🧧")) return "lixi";
  if (val.includes("💬")) return "bubble_ico";
  if (val.includes("🚩")) return "flag_ico";
  if (val.includes("🖼")) return "frame_ico";
  if (val.includes("🛡")) return "pillar_ico";
  if (val.includes("🧱") || val.includes("🏗")) return "trowel";
  return "crown";
}

function getBaseIconCanvas(name: string): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const key = BITMAPS[name] ? name : mapGuildIconToKey(name);
  const hit = ICON_CANVAS_CACHE.get(key);
  if (hit) return hit;
  const def = BITMAPS[key] || BITMAPS.star;
  const h = def.m.length;
  const w = Math.max(...def.m.map((r) => r.length));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  for (let y = 0; y < h; y++) {
    const row = def.m[y];
    for (let x = 0; x < row.length; x++) {
      const col = def.p[row[x]];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ICON_CANVAS_CACHE.set(key, c);
  return c;
}

export function iconSpriteUrl(name: string, scale = 2): string {
  if (name === "money") return GAME_MONEY_SVG_URL;
  const key = `ico:${name}:${scale}`;
  const hit = DATA_URL_CACHE.get(key);
  if (hit) return hit;
  const base = getBaseIconCanvas(name);
  if (!base || typeof document === "undefined") return "";
  const out = document.createElement("canvas");
  out.width = base.width * scale;
  out.height = base.height * scale;
  const ctx = out.getContext("2d");
  if (!ctx) return base.toDataURL();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, 0, 0, out.width, out.height);
  const url = out.toDataURL();
  DATA_URL_CACHE.set(key, url);
  return url;
}

// 1. Exact 16x14 Chest sprite (_u from Tiệm Nét Cỏ)
const CHEST_PALETTE: Record<string, { body: string; lite: string; band: string; lock: string }> = {
  bronze: { body: "#a5582a", lite: "#d7894a", band: "#6b3a1c", lock: "#ffe986" },
  silver: { body: "#7f8fa1", lite: "#c8d4df", band: "#4c5866", lock: "#ffe986" },
  gold: { body: "#d99a00", lite: "#ffd34d", band: "#8a5a10", lock: "#fff6c0" },
  diamond: { body: "#5a6bea", lite: "#8ff3ff", band: "#2a3484", lock: "#ffffff" },
};

export function chestSpriteUrl(chestId: string, scale = 3, opened = false): string {
  const key = `chest:${chestId}:${scale}:${opened ? 1 : 0}`;
  const hit = DATA_URL_CACHE.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return "";
  const pal = CHEST_PALETTE[chestId] || CHEST_PALETTE.bronze;
  const src = document.createElement("canvas");
  src.width = 16;
  src.height = 14;
  const sctx = src.getContext("2d");
  if (!sctx) return "";
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    sctx.fillStyle = col;
    sctx.fillRect(x, y, w, h);
  };
  const ink = "#2a1c1c";
  if (opened) {
    px(1, 0, 14, 5, ink);
    px(2, 1, 12, 3, pal.band);
    px(3, 1, 10, 1, pal.lite);
    px(4, 4, 8, 2, "#fff6c0");
    px(6, 3, 4, 1, "#ffffff");
  } else {
    px(1, 1, 14, 6, ink);
    px(2, 2, 12, 4, pal.body);
    px(2, 2, 12, 1, pal.lite);
    px(2, 5, 12, 1, pal.band);
  }
  px(1, 6, 14, 8, ink);
  px(2, 7, 12, 6, pal.body);
  px(2, 7, 12, 1, pal.lite);
  px(2, 12, 12, 1, pal.band);
  px(4, 6, 2, 8, ink);
  px(10, 6, 2, 8, ink);
  px(4, 7, 2, 6, pal.band);
  px(10, 7, 2, 6, pal.band);
  px(7, 5, 2, 4, ink);
  px(7, 6, 2, 2, pal.lock);

  const out = document.createElement("canvas");
  out.width = 16 * scale;
  out.height = 14 * scale;
  const octx = out.getContext("2d");
  if (!octx) return src.toDataURL();
  octx.imageSmoothingEnabled = false;
  octx.drawImage(src, 0, 0, out.width, out.height);
  const url = out.toDataURL();
  DATA_URL_CACHE.set(key, url);
  return url;
}

// 2. Exact 20x30 Guild Flag banner sprite (Qn from Tiệm Nét Cỏ)
export function flagSpriteUrl(color: string, iconName = "crown", scale = 3): string {
  const key = `flag:${color}:${iconName}:${scale}`;
  const hit = DATA_URL_CACHE.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return "";
  const c = /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#d96b27";
  const src = document.createElement("canvas");
  src.width = 20;
  src.height = 30;
  const sctx = src.getContext("2d");
  if (!sctx) return "";
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    sctx.fillStyle = col;
    sctx.fillRect(x, y, w, h);
  };
  const ink = "#2a1c1c";
  px(3, 26, 12, 4, ink);
  px(4, 27, 10, 2, "#947049");
  px(4, 27, 10, 1, "#c79a63");
  px(5, 2, 3, 25, ink);
  px(6, 3, 1, 23, "#c79a63");
  px(4, 0, 5, 3, ink);
  px(5, 1, 3, 1, "#ffe986");
  px(8, 4, 12, 13, ink);
  px(9, 5, 10, 11, c);
  px(9, 5, 10, 2, shadeHex(c, 0.35));
  px(9, 14, 10, 2, shadeHex(c, -0.3));
  px(17, 15, 3, 4, ink);
  px(17, 16, 2, 2, shadeHex(c, -0.3));
  px(13, 16, 3, 2, ink);
  px(19, 6, 1, 8, shadeHex(c, -0.45));
  const ic = getBaseIconCanvas(iconName);
  if (ic) {
    const fit = Math.min(1, 8 / ic.width, 8 / ic.height);
    const vw = Math.max(1, Math.round(ic.width * fit));
    const vh = Math.max(1, Math.round(ic.height * fit));
    px(10, 6, 8, 8, shadeHex(c, 0.55));
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(ic, 0, 0, ic.width, ic.height, Math.round(10 + (8 - vw) / 2), Math.round(6 + (8 - vh) / 2), vw, vh);
  }
  const out = document.createElement("canvas");
  out.width = 20 * scale;
  out.height = 30 * scale;
  const octx = out.getContext("2d");
  if (!octx) return src.toDataURL();
  octx.imageSmoothingEnabled = false;
  octx.drawImage(src, 0, 0, out.width, out.height);
  const url = out.toDataURL();
  DATA_URL_CACHE.set(key, url);
  return url;
}

// 2b. Animated native-pixel Guild Flag planted cleanly along the shop sidewalk curb
export function drawStreetGuildFlag(
  ctx: CanvasRenderingContext2D,
  poleX: number,
  curbY: number,
  color: string,
  iconName = "crown",
  time = 0,
  nightAlpha = 0,
  flipLeft = false,
): void {
  const c = /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#e11d48";
  const px = Math.round(poleX);
  const cy = Math.round(curbY);
  const ink = "#2a1c1c";
  const dir = flipLeft ? -1 : 1;

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;

  // Ground contact shadow on curb
  ctx.fillStyle = "rgba(40, 20, 30, 0.28)";
  ctx.fillRect(px - 5, cy - 1, 11, 2);

  // Decorative terracotta/wood sidewalk pedestal base
  ctx.fillStyle = ink;
  ctx.fillRect(px - 4, cy - 4, 9, 4);
  ctx.fillStyle = "#8f5c30";
  ctx.fillRect(px - 3, cy - 3, 7, 2);
  ctx.fillStyle = "#d4a373";
  ctx.fillRect(px - 3, cy - 3, 7, 1);
  ctx.fillStyle = ink;
  ctx.fillRect(px - 2, cy - 6, 5, 2);
  ctx.fillStyle = "#b68444";
  ctx.fillRect(px - 1, cy - 5, 3, 1);

  // Tall wooden/brass flagpole (compact height when flipped inward on narrow mobile screens to stay below fruit crates)
  const poleLen = flipLeft ? 18 : 30;
  const poleTop = cy - (poleLen + 5);
  ctx.fillStyle = ink;
  ctx.fillRect(px - 1, poleTop, 3, poleLen);
  ctx.fillStyle = "#c79a63";
  ctx.fillRect(px, poleTop + 1, 1, poleLen - 2);
  ctx.fillStyle = "#f2d399";
  ctx.fillRect(px, poleTop + 2, 1, Math.min(10, poleLen - 4));

  // Gold finial orb on top of pole
  ctx.fillStyle = ink;
  ctx.fillRect(px - 2, poleTop - 3, 5, 4);
  ctx.fillStyle = "#f59f00";
  ctx.fillRect(px - 1, poleTop - 2, 3, 2);
  ctx.fillStyle = "#fff8c4";
  ctx.fillRect(px - 1, poleTop - 2, 1, 1);

  // Gold tie rings attaching banner to pole
  ctx.fillStyle = "#ffd43b";
  ctx.fillRect(px + (dir > 0 ? 1 : -1), poleTop + 3, 1, 1);
  ctx.fillRect(px + (dir > 0 ? 1 : -1), poleTop + 13, 1, 1);

  // Gently waving swallowtail Guild Banner (15px wide x 13px tall)
  const bannerW = 15;
  const bannerH = 13;
  const topY = poleTop + 2;
  const lite = shadeHex(c, 0.34);
  const dark = shadeHex(c, -0.28);
  const med = shadeHex(c, 0.56);

  const waveAt = (dx: number): number => {
    if (dx <= 1) return 0;
    const amp = dx >= 10 ? 1.15 : dx >= 5 ? 0.72 : 0.35;
    return Math.round(Math.sin(time * 3.1 - dx * 0.42) * amp);
  };

  for (let dx = 0; dx < bannerW; dx++) {
    const x = px + dir * (2 + dx);
    const wy = waveAt(dx);
    const y0 = topY + wy;
    const notch = dx >= 12 ? dx - 11 : 0;
    const midStart = Math.floor(bannerH / 2) - notch + 1;
    const midEnd = Math.floor(bannerH / 2) + notch - 1;

    for (let dy = 0; dy < bannerH; dy++) {
      if (notch > 0 && dy >= midStart && dy <= midEnd) continue;
      const isEdge =
        dy === 0 ||
        dy === bannerH - 1 ||
        dx === 0 ||
        dx === bannerW - 1 ||
        (notch > 0 && (dy === midStart - 1 || dy === midEnd + 1));
      if (isEdge) {
        ctx.fillStyle = ink;
      } else if (dy === 1 || dy === 2) {
        ctx.fillStyle = lite;
      } else if (dy === bannerH - 2) {
        ctx.fillStyle = dx % 2 === 0 ? "#ffd43b" : dark;
      } else if (dy === bannerH - 3) {
        ctx.fillStyle = dark;
      } else {
        ctx.fillStyle = c;
      }
      ctx.fillRect(x, y0 + dy, 1, 1);
    }
  }

  // Guild emblem inside light medallion centered on banner
  const midWy = waveAt(6);
  const medX = dir > 0 ? px + 4 : px - 12;
  const medY = topY + 2 + midWy;
  ctx.fillStyle = med;
  ctx.fillRect(medX, medY, 8, 8);
  const ic = getBaseIconCanvas(iconName);
  if (ic) {
    const fit = Math.min(1, 8 / ic.width, 8 / ic.height);
    const vw = Math.max(1, Math.round(ic.width * fit));
    const vh = Math.max(1, Math.round(ic.height * fit));
    ctx.drawImage(
      ic,
      0,
      0,
      ic.width,
      ic.height,
      Math.round(medX + (8 - vw) / 2),
      Math.round(medY + (8 - vh) / 2),
      vw,
      vh,
    );
  }

  // Subtle warm gold glint at dusk/night
  if (nightAlpha > 0.25) {
    ctx.fillStyle = `rgba(255, 232, 140, ${(Math.min(0.65, nightAlpha * 0.55)).toFixed(2)})`;
    ctx.fillRect(px - 1, poleTop - 2, 3, 2);
  }

  ctx.imageSmoothingEnabled = prevSmooth;
}

// 3. 24x24 Avatar Frame Corner Flag sprite (optionally tinted with the Guild's own color)
export function frameFlagUrl(color?: string): string {
  const fill = color && /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#de6351";
  const key = `frameFlag:24:${fill}`;
  const hit = DATA_URL_CACHE.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return "";
  const src = document.createElement("canvas");
  src.width = 24;
  src.height = 24;
  const sctx = src.getContext("2d");
  if (!sctx) return "";
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    sctx.fillStyle = col;
    sctx.fillRect(x, y, w, h);
  };
  const ink = "#332c2a";
  const lite = fill === "#de6351" ? "#ffad82" : shadeHex(fill, 0.38);
  px(4, 2, 3, 20, ink);
  px(5, 3, 1, 18, "#947049");
  px(3, 20, 5, 3, ink);
  px(4, 21, 3, 1, "#68513d");
  px(4, 1, 3, 2, ink);
  px(5, 1, 1, 1, "#ffe986");
  px(7, 3, 14, 11, ink);
  px(8, 4, 12, 9, fill);
  px(8, 4, 12, 2, lite);
  px(17, 12, 4, 4, ink);
  px(18, 12, 2, 3, fill);
  px(12, 6, 4, 1, ink);
  px(11, 7, 6, 3, ink);
  px(12, 7, 4, 2, "#ffe986");
  px(13, 10, 2, 1, ink);
  px(13, 8, 2, 1, "#edaf2a");
  const url = src.toDataURL();
  DATA_URL_CACHE.set(key, url);
  return url;
}

// 4. Exact 16x16 Trophy sprite (Ou from Tiệm Nét Cỏ)
const TROPHY_PALETTE = [
  { b: "#e6a400", l: "#ffe066", d: "#8a5a10" },
  { b: "#8fa3b6", l: "#e4eef6", d: "#4c5866" },
  { b: "#c0682a", l: "#f2a46a", d: "#6b3a1c" },
  { b: "#2f7fd8", l: "#8fd0ff", d: "#1d4a80" },
];

export function trophySpriteUrl(rank = 1, scale = 3): string {
  const key = `trophy:${rank}:${scale}`;
  const hit = DATA_URL_CACHE.get(key);
  if (hit) return hit;
  if (typeof document === "undefined") return "";
  const pal = TROPHY_PALETTE[Math.min(4, Math.max(1, rank)) - 1];
  const src = document.createElement("canvas");
  src.width = 16;
  src.height = 16;
  const sctx = src.getContext("2d");
  if (!sctx) return "";
  const px = (x: number, y: number, w: number, h: number, col: string) => {
    sctx.fillStyle = col;
    sctx.fillRect(x, y, w, h);
  };
  const ink = "#2a1c1c";
  px(3, 1, 10, 7, ink);
  px(4, 2, 8, 5, pal.b);
  px(4, 2, 3, 4, pal.l);
  px(1, 2, 3, 4, ink);
  px(12, 2, 3, 4, ink);
  px(2, 3, 1, 2, pal.d);
  px(13, 3, 1, 2, pal.d);
  px(5, 8, 6, 2, ink);
  px(6, 8, 4, 1, pal.d);
  px(7, 10, 2, 2, ink);
  px(4, 12, 8, 3, ink);
  px(5, 13, 6, 1, pal.b);
  px(7, 3, 2, 3, "#fff6c0");
  if (rank <= 3) {
    px(6, 3, 4, 1, "#fff6c0");
    px(7, 2, 2, 1, "#ffffff");
  }
  const out = document.createElement("canvas");
  out.width = 16 * scale;
  out.height = 16 * scale;
  const octx = out.getContext("2d");
  if (!octx) return src.toDataURL();
  octx.imageSmoothingEnabled = false;
  octx.drawImage(src, 0, 0, out.width, out.height);
  const url = out.toDataURL();
  DATA_URL_CACHE.set(key, url);
  return url;
}

export function pxImg(U: any, name: string, scale = 2, className = "pxi", alt = "") {
  const src = iconSpriteUrl(name, scale);
  return U("img", {
    className,
    src,
    alt,
    draggable: false,
    "aria-hidden": alt ? undefined : "true",
  });
}

// Exact R(scale) pixel ticket icon from Tiệm Nét Cỏ
export function pxTicket(U: any, scale = 2) {
  return U("img", {
    className: "pxi hcpn",
    src: TICKET_SVG_URL,
    alt: "",
    draggable: false,
    "aria-hidden": "true",
    style: scale >= 3 ? { height: `${scale * 8}px`, width: "auto" } : undefined,
  });
}

// Exact Kt(scale) guild coin icon (= g("coin", scale)) from Tiệm Nét Cỏ
export function pxGuildCoin(U: any, scale = 1) {
  return pxImg(U, "coin", scale, "pxi");
}

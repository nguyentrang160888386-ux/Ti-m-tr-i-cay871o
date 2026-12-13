// Đua Thú Vui Nhộn — khung sự kiện trực tiếp (iframe do client/race.js mở). Máy chủ là nguồn sự thật: giờ, tỉ lệ, vé, THỨ TỰ VỀ ĐÍCH.
// Client chỉ phát lại kịch bản đua máy chủ gửi lúc xuất phát + gửi thao tác (vé, cổ vũ, chat, emoji). ?demo=1: máy chủ giả trong trình duyệt để xem trước.
import * as E from './race-engine.mjs';
import * as A from './race-art.mjs';
import * as C from './race-course.mjs';
import * as Wd from './race-world.mjs';
import {createMusic} from './race-music.mjs';
import {ACCESSORIES,accName,bibPos,drawBib} from './race-sprites.mjs';
const WebSocket=window.__RACE_WS||window.WebSocket;
const fetch=window.__RACE_FETCH||window.fetch.bind(window);

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),m=Math.floor(s/60);return String(m).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
function getLang(){
  try{
    const dl=(window.parent&&window.parent!==window&&window.parent.document&&window.parent.document.documentElement.lang)||document.documentElement.lang;
    const raw=localStorage.getItem('tiemtraicay.lang')||dl||'vi';
    return raw==='en'?'en':(raw==='id'||raw==='fr')?'id':'vi';
  }catch{return 'vi';}
}
let curLang=getLang();
const LOCALE_MAP={vi:'vi-VN',en:'en-US',id:'id-ID'};
const fmt=n=>Number(n||0).toLocaleString(LOCALE_MAP[getLang()]||'vi-VN');
const fmtMoney=n=>getLang()==='id'?'Rp'+fmt(n):fmt(n)+'đ';
const oddTxt=o=>getLang()==='en'?'x'+String(o):'x'+String(o).replace('.',',');
const MEDAL=['','🥇','🥈','🥉','4️⃣','5️⃣'];
const EMOS=['😂','😱','🔥','👏','😭','🤡'];

const THEME_I18N={
  vit:{vi:'Đua Vịt Sông Quê',en:'Duck River Race',id:'Balap Bebek Sungai',an:{vi:'vịt',en:'ducks',id:'bebek'}},
  cho:{vi:'Đua Chó Hẻm Nhỏ',en:'Alley Dog Dash',id:'Balap Anjing Gang',an:{vi:'chó',en:'pups',id:'anjing'}},
  ngua:{vi:'Đua Ngựa Vượt Rào',en:'Steeplechase Horse',id:'Balap Kuda Rintangan',an:{vi:'ngựa',en:'horses',id:'kuda'}},
  bo:{vi:'Đua Bò Ruộng Lúa',en:'Paddy Cow Sprint',id:'Balap Sapi Sawah',an:{vi:'bò',en:'cows',id:'sapi'}},
  heo:{vi:'Đua Heo Ụt Ịt',en:'Oink Piggy Dash',id:'Balap Babi Gemoy',an:{vi:'heo',en:'piggies',id:'babi'}},
  ga:{vi:'Đua Gà Chạy Bộ',en:'Barnyard Chicken Run',id:'Balap Ayam Kampung',an:{vi:'gà',en:'chickens',id:'ayam'}},
  rua:{vi:'Đua Rùa Thần Tốc',en:'Turbo Turtle Race',id:'Balap Kura-Kura Turbo',an:{vi:'rùa',en:'turtles',id:'kura-kura'}},
  meo:{vi:'Đua Mèo Mái Nhà',en:'Rooftop Cat Dash',id:'Balap Kucing Atap',an:{vi:'mèo',en:'cats',id:'kucing'}},
  ech:{vi:'Đua Ếch Lá Sen',en:'Lotus Frog Hop',id:'Balap Katak Teratai',an:{vi:'ếch',en:'frogs',id:'katak'}},
  cua:{vi:'Đua Cua Bò Ngang',en:'Sideways Crab Dash',id:'Balap Kepiting Pantai',an:{vi:'cua',en:'crabs',id:'kepiting'}},
};
function themeName(idOrName){
  const lg=getLang();
  if(THEME_I18N[idOrName])return THEME_I18N[idOrName][lg]||THEME_I18N[idOrName].vi;
  for(const k of Object.keys(THEME_I18N)){
    if(THEME_I18N[k].vi===idOrName||THEME_I18N[k].en===idOrName||THEME_I18N[k].id===idOrName)return THEME_I18N[k][lg];
  }
  const th=E.themeById(idOrName);
  return th?th.name:String(idOrName||'');
}
function animalWord(themeId){
  const lg=getLang();
  return THEME_I18N[themeId]?.an?.[lg]||E.themeById(themeId)?.animal||'';
}

const RACER_FIXED_I18N={
  'Vịt Bầu':['Chubby Duck','Bebek Gembul'],'Vịt Xiêm':['Muscovy Duck','Bebek Entok'],'Quạc Quạc':['Quack Quack','Kwek Kwek'],'Mỏ Vàng':['Golden Bill','Paruh Emas'],
  'Vịt Lội Ngược':['Upstream Duck','Bebek Lawan Arus'],'Bé Lông Tơ':['Fluffy Duckling','Bebek Bulu Halus'],'Vịt Chạy Deadline':['Deadline Duck','Bebek Kejar Tayang'],'Vịt Không Quay':['Unroasted Duck','Bebek Anti Panggang'],
  'Lu Lu':['Lulu','Lu Lu'],'Mực Hẻm':['Alley Shadow','Si Hitam Gang'],'Vàng Ươm':['Golden Pup','Anjing Pirang'],'Bông Xù':['Fluffy Puff','Si Bulu Lebat'],
  'Ki Ki':['Kiki','Ki Ki'],'Đốm Lắm Chuyện':['Chatty Spot','Si Belang Cerewet'],'Cún Ăn Vụng':['Sneaky Pup','Anjing Suka Nyemil'],'Phốc Sóc':['Pom Pom','Si Pomeranian'],
  'Xích Thố Cỏ':['Red Hare','Kuda Merah'],'Gió Lộng':['Gale Wind','Angin Kencang'],'Bạch Mã':['White Steed','Kuda Putih'],'Ô Long':['Oolong Steed','Kuda Oolong'],
  'Chiến Mã Sài Gòn':['Saigon Charger','Kuda Tempur'],'Ngựa Ô':['Black Stallion','Kuda Hitam'],'Hí Hí':['Neigh Neigh','Siering Kuda'],'Nước Kiệu':['Swift Trot','Langkah Cepat'],
  'Bò Vàng':['Golden Cow','Sapi Emas'],'Bò Sữa Nhỏ':['Little Milky','Sapi Susu Kecil'],'Mooo Mooo':['Mooo Mooo','Mooo Mooo'],'Bê Con':['Little Calf','Anak Sapi'],
  'Bò Lạc':['Wander Cow','Sapi Nyasar'],'Sừng Cong':['Curvy Horn','Tanduk Lengkung'],'Bò Bía':['Spring Roll Cow','Sapi Lumpia'],'Bò Khô':['Jerky Cow','Sapi Dendeng'],
  'Ụt Ịt':['Oink Oink','Grook Grook'],'Heo Mập':['Chubby Pig','Babi Gembul'],'Bé Hồng':['Pinky Pig','Si Merah Muda'],'Heo Đất':['Piggy Bank','Celengan Babi'],
  'Ỉn Con':['Little Piglet','Anak Babi'],'Heo Quay Lại':['U-Turn Piggy','Babi Putar Balik'],'Lợn Lành':['Lucky Pig','Babi Hoki'],'Heo Nhảy Dù':['Skydiver Pig','Babi Terjun Payung'],
  'Gà Ri':['Bantam Hen','Ayam Kampung'],'Gà Tre':['Gamecock','Ayam Kate'],'Ò Ó O':['Cock-a-Doodle','Kukuruyuk'],'Gà Mái Mơ':['Speckled Hen','Ayam Betina'],
  'Chíp Chíp':['Chirp Chirp','Ciap Ciap'],'Gà Công Nghiệp':['Broiler Chic','Ayam Negeri'],'Gà Chọi Hiền':['Gentle Fighter','Ayam Jago Kalem'],'Gà Bông':['Plushie Chick','Ayam Boneka'],
  'Rùa Tên Lửa':['Rocket Turtle','Kura Roket'],'Mai Vàng':['Golden Shell','Tempurung Emas'],'Rùa Ngủ Gật':['Dozy Turtle','Kura Ngantuk'],'Cụ Rùa':['Elder Turtle','Kakek Kura'],
  'Rùa Lướt':['Glider Turtle','Kura Selancar'],'Rùa Biển':['Sea Turtle','Penyu Laut'],'Mai Xanh':['Green Shell','Tempurung Hijau'],'Rùa Chậm Mà Chắc':['Steady Turtle','Kura Pasti Sampai'],
  'Mướp':['Tabby Cat','Kucing Belang'],'Miu Lười':['Lazy Kitty','Meongager'],'Tam Thể':['Calico Cat','Kucing Belang Tiga'],'Mèo Mun':['Midnight Cat','Kucing Hitam'],
  'Bé Cam':['Ginger Kitty','Si Oyen'],'Mèo Mập':['Chonky Cat','Kucing Gembul'],'Sữa Tươi':['Fresh Milk','Susu Segar'],'Mèo Ngái Ngủ':['Drowsy Kitty','Kucing Nguap'],
  'Ộp Ộp':['Ribbit Ribbit','Krok Krok'],'Ếch Xanh':['Green Frog','Katak Hijau'],'Nhái Bén':['Tree Frog','Katak Pohon'],'Cóc Tía':['Purple Toad','Kodok Ungu'],
  'Ếch Lá Sen':['Lotus Frog','Katak Teratai'],'Nhảy Xa':['Long Jumper','Lompat Jauh'],'Lưỡi Dài':['Long Tongue','Lidah Panjang'],'Bé Ộp':['Little Ribbit','Katak Kecil'],
  'Cua Đồng':['Paddy Crab','Kepiting Sawah'],'Ghẹ Xanh':['Blue Swimmer','Rajungan Biru'],'Càng To':['Big Claw','Capit Besar'],'Cua Ngang':['Sideways Crab','Kepiting Miring'],
  'Cua Hoàng Đế':['King Crab','Kepiting Raja'],'Cáy Nhỏ':['Little Fiddler','Kepiting Kecil'],'Cua Lột':['Softshell Crab','Kepiting Soka'],'Kẹp Kẹp':['Snip Snap','Capit Capit'],
};
const ANIMAL_PREFIX_I18N={
  'Vịt':['Duck','Bebek'],'Chó':['Pup','Anjing'],'Ngựa':['Horse','Kuda'],'Bò':['Cow','Sapi'],'Heo':['Pig','Babi'],
  'Gà':['Chick','Ayam'],'Rùa':['Turtle','Kura'],'Mèo':['Cat','Kucing'],'Ếch':['Frog','Katak'],'Cua':['Crab','Kepiting'],
};
const ADJ_I18N={
  'Tốc Độ':['Speedy','Ngebut'],'Ngủ Gật':['Sleepy','Ngantuk'],'Lắm Mồm':['Chatty','Cerewet'],'Mập Ú':['Chubby','Gembul'],
  'Tí Hon':['Tiny','Mungil'],'Bá Đạo':['Bossy','Jagoan'],'Hên Xui':['Lucky','Untung-untungan'],'Lười Biếng':['Lazy','Mager'],
  'Siêng Năng':['Busy','Rajin'],'Chảnh Chọe':['Sassy','Jaim'],'Ăn Hại':['Clumsy','Ceroboh'],'Trùm Cuối':['Final Boss','Bos Terakhir'],
  'Bé Bự':['Big Baby','Raksasa'],'Lầy Lội':['Cheeky','Usil'],'Cute Phô Mai':['Super Cute','Gemoy'],'Đi Lạc':['Lost','Nyasar'],
  'Xì Tin':['Trendy','Gaul'],'Nhanh Nhảu':['Nimble','Gesit'],'Hay Quên':['Forgetful','Pelupa'],'Tia Chớp':['Flash','Kilat'],
  'Đậu Hũ':['Tofu','Tahu'],'Bánh Bao':['Dumpling','Bakpao'],'Trà Sữa':['Boba','Boba'],'Mì Tôm':['Noodle','Mie Instan'],'Hột Vịt Lộn':['Balut','Telur'],
};
function racerName(raw){
  const s=String(raw||''),lg=getLang();
  if(lg==='vi'||!s)return s;
  const idx=lg==='en'?0:1;
  if(RACER_FIXED_I18N[s])return RACER_FIXED_I18N[s][idx];
  const sp=s.indexOf(' ');
  if(sp>0){
    const pre=s.slice(0,sp),adj=s.slice(sp+1);
    if(ANIMAL_PREFIX_I18N[pre]&&ADJ_I18N[adj]){
      return lg==='en'?`${ADJ_I18N[adj][0]} ${ANIMAL_PREFIX_I18N[pre][0]}`:`${ANIMAL_PREFIX_I18N[pre][1]} ${ADJ_I18N[adj][1]}`;
    }
  }
  return s;
}

const UI_TEXT={
  vi:{
    title:'Đua Thú Vui Nhộn',
    cupSub:tm=>`Tiệm Trái Cây Cup · 3 đợt · ${tm}`,
    viewers:'Đang xem',
    music:'Nhạc nền',
    sound:'Âm thanh',
    min:'Thu nhỏ',
    track:'Trường đua',
    camAuto:'🎬 Camera tự động',
    camLead:'👑 Bám con dẫn đầu',
    camMine:'⭐ Bám vé của bạn',
    camAll:'🗺️ Toàn cảnh cả đàn',
    camFollow:(l,nm)=>`🎥 Bám theo #${l+1} ${nm}`,
    welcome:'Chào mừng tới trường đua Tiệm Trái Cây!',
    yourTickets:'Vé của bạn',
    tabBet:'Đặt vé',
    tabCheer:'Cổ vũ',
    tabRes:'Kết quả',
    tabChat:'Chat',
    tabInfo:'Vinh danh',
    betHeadBase:'Chọn <b>3 con</b> · thưởng tới <b>top 5</b> · về Nhất ăn nhiều nhất',
    betHeadStreak:(sk,bon)=>`Chọn <b>3 con</b> · thưởng tới <b>top 5</b> · <span class="streak">🔥 ${sk?`Chuỗi ${sk} ngày`:'Ngày 1'} → tối nay +${fmt(bon)} <i class="cpi"></i></span>`,
    cheerHint:'Bấm liên tục để cổ vũ — cả trường đua thấy tim bay 💗',
    resTitle:'Kết quả',
    chatPh:'Chat cổ vũ…',
    chatSend:'Gửi',
    sheetTitle:(idx,tot)=>`Chốt vé ${idx}/${tot}?`,
    sheetNote:`Mỗi đợt chọn 3 con. Thưởng tới top 5, hạng 6–10 vẫn được ${fmt(E.CONSOLATION)} an ủi; <b>cả 3 con vào top 3 = XIÊN 3</b>, jackpot ${fmt(E.XIEN_MIN)}–${fmt(E.XIEN_MAX)} <i class="cpi"></i>. <b>Chốt rồi không đổi.</b>`,
    sheetNo:'Thôi',
    sheetOk:'CHỐT VÉ',
    tapMusic:'🎵 Chạm màn hình để bật nhạc',
    otherTab:'Bạn đã mở trường đua ở tab khác.',
    roundOpenChat:(r,tot,th)=>`🏁 Đợt ${r}/${tot}: ${th} — mở cược!`,
    roundOpenSay:(r,th)=>`Đợt ${r}: ${th}! Mời quý vị chọn tay đua!`,
    lockBanner:'KHOÁ CƯỢC!',
    lockSub:'Các tay đua vào vạch xuất phát…',
    ticketFull:'✅ Đủ 3 vé! Chờ khoá cược rồi xem đua nhé.',
    ticketPicked:(n,tot)=>`🎫 Đã chốt vé ${n}/${tot}`,
    roundHdr:(r,tot,racers,bettors)=>`Đợt ${r}/${tot} · ${racers} con · ${fmt(bettors)} người đặt`,
    roundHdrLive:(r,tot,bettors)=>`Đợt ${r}/${tot} · ${fmt(bettors)} người đã đặt vé`,
    errRetry:'Chưa được, thử lại nhé.',
    phLobby:'SẢNH',phEnd:'HẾT',phBet:'CƯỢC',phGate:'XUẤT',phRace:'ĐUA',phRound:n=>'ĐỢT '+n,phFinal:'TỔNG',
    hallTitle:'🏅 Vinh danh 7 tối gần nhất',
    tonight3:'🏟️ Tối nay 3 đợt đua',
    roundNum:n=>`Đợt ${n}`,
    kingTitle:'Vua Dự Đoán',
    howToPlay:'🎫 Cách chơi',
    rules:(streak)=>`
     <div class="rcd"><b>🎫</b><span>Mỗi đợt <b>3 vé miễn phí</b> = chọn <b>3 con khác nhau</b>. <b>Chốt rồi không đổi.</b></span></div>
     <div class="rcd"><b>🥇</b><span>Thưởng tới <b>TOP 5</b> × hệ số: Nhất <b>${fmt(E.PLACE_BASE[0])}</b> · Nhì ${fmt(E.PLACE_BASE[1])} · Ba ${fmt(E.PLACE_BASE[2])} · Tư ${fmt(E.PLACE_BASE[3])} · Năm ${fmt(E.PLACE_BASE[4])}. Nhất tối đa <b>${fmt(E.PLACE_BASE[0]*E.MULT_MAX)} <i class="cpi"></i></b>.</span></div>
     <div class="rcd"><b>🤝</b><span>Con về hạng 6–10 vẫn được <b>${fmt(E.CONSOLATION)} <i class="cpi"></i> an ủi</b> mỗi vé.</span></div>
     <div class="rcd"><b>✖️</b><span><b>Hệ số x1–x6</b>: con càng ít người tin (sao thấp) hệ số càng cao.</span></div>
     <div class="rcd hot"><b>💥</b><span><b>XIÊN 3</b>: cả 3 con đều vào top 3 → <b>JACKPOT ${fmt(E.XIEN_MIN)}–${fmt(E.XIEN_MAX)} <i class="cpi"></i></b>.</span></div>
     <div class="rcd"><b>🔥</b><span><b>Chuỗi ngày chơi</b>: tối thứ k liên tiếp có vé được thêm <b>${fmt(E.STREAK_STEP)}×k</b> <i class="cpi"></i> (tối đa +${fmt(E.STREAK_STEP*E.STREAK_MAX)} từ ngày ${E.STREAK_MAX}). Bỏ một tối là về lại ngày 1.${streak?` Bạn đang chuỗi <b>${streak} ngày</b>.`:''}</span></div>
     <div class="rcd hot"><b>👑</b><span><b>Vua Dự Đoán</b>: người trúng nhiều nhất tối nay +<b>${fmt(E.KING_BONUS)}</b> <i class="cpi"></i>, có 👑 khi chat trong trường đua &amp; lên Bảng Vinh Danh 7 ngày.</span></div>
     <div class="rcd"><b>🔒</b><span>Máy chủ bốc kết quả lúc khoá cược. Cổ vũ, chat chỉ để vui.</span></div>`,
    watchOnlySuffix:'Bạn vẫn xem được.',
    loading:'Đang tải…',
    hallEmpty:'Chưa có buổi đua nào. Tối nay bạn sẽ là người đầu tiên! 🏆',
    betWait:tm=>`⏳ Đợt 1 mở cược lúc ${tm}.<br>Trong lúc chờ, xem tab 🏅 Vinh danh nhé.`,
    rank45:(p4,p5)=>`hạng 4–5: ${fmt(p4)}/${fmt(p5)}`,
    ticketBadge:'✓ Vé',
    viewOnly:'Chỉ được xem',
    subLockedWait:'Đợt này đã khoá cược — chờ đợt sau',
    subLockedGo:'🔒 Đã khoá cược — sắp xuất phát!',
    subFull:'✅ Đủ 3 vé rồi — chờ đua thôi!',
    subPick:(left,tot)=>`Bấm chọn 3 con · còn ${left}/${tot} vé · thưởng tới top 5`,
    tkLabel:n=>`Vé ${n}`,
    tkEmpty:'+ trống',
    tkWin:(medal,pl,cp)=>`${medal} về ${pl} · +${fmt(cp)}`,
    tkAlmost:cp=>`SUÝT! về 6 · +${fmt(cp)}`,
    tkConsol:(pl,cp)=>`về ${pl} · +${fmt(cp)} an ủi`,
    noRound:'Chưa có đợt đua nào.',
    finalTitle:'🏆 Tổng kết buổi đua',
    finalSub:n=>`${fmt(n)} người chơi`,
    youAreKing:'👑 <b>BẠN LÀ VUA DỰ ĐOÁN!</b><br>',
    finalWin:(cp,w,t)=>`🎉 Tối nay bạn nhận <b>${fmt(cp)} <i class="cpi"></i></b> (${w}/${t} vé vào top 5)`,
    finalStreak:(st,bon)=>`<br><small>🔥 gồm thưởng chuỗi ${st} ngày +${fmt(bon)}</small>`,
    finalKingBon:bon=>`<small> · 👑 thưởng vua +${fmt(bon)}</small>`,
    finalAutoNote:'<br><small>Fruit tự động cộng vào túi sau buổi đua</small>',
    finalIneligible:'Tài khoản không nhận thưởng sự kiện.',
    finalZero:tm=>`Tối nay chưa trúng vé nào 😭 Mai ${tm} phục thù nhé!`,
    finalSeeYou:tm=>`Hẹn bạn ${tm} ngày mai!`,
    tonightLb:'🏆 Bảng xếp hạng tối nay',
    noWinnersYet:'Chưa ai trúng…',
    resWaitRace:'🏁 Đang đua… kết quả hiện khi về đích.',
    resWaitAfter:'Kết quả hiện sau khi đua xong.',
    resRoundTitle:r=>`Kết quả đợt ${r}`,
    resRoundSub:(w,b)=>`${fmt(w)}/${fmt(b)} người trúng`,
    resConsol:cp=>`😭 Không con nào vào top 5 · an ủi <b>+${fmt(cp)} <i class="cpi"></i></b>`,
    resHit:(w,cp)=>`🎉 ${w} con vào top 5: <b>+${fmt(cp)} <i class="cpi"></i></b>`,
    resJackpot:jp=>`<br>💥 XIÊN 3 JACKPOT +${fmt(jp)} <i class="cpi"></i>!!`,
    resMiss:'Trượt hết rồi 😭 Đợt sau gỡ lại!',
    bigWinners:'💰 Trúng đậm đợt này',
    toastJackpot:cp=>`💥 XIÊN 3 JACKPOT! +${fmt(cp)} Fruit!!`,
    toastWin:cp=>`🎉 Trúng ${fmt(cp)} Fruit!`,
    sysWin:(r,no,nm)=>`🏆 Đợt ${r}: #${no} ${nm} về Nhất!`,
    betFeed:(u,no,nm)=>`🎫 ${u} chọn #${no} ${nm}`,
    connLost:'Mất kết nối, thử lại nhé.',
    multLabel:m=>`· hệ số ${m}`,
    rank4Label:'hạng 4',
    rank5Label:'hạng 5',
    rank610Label:cp=>`hạng 6–10: +${fmt(cp)} an ủi`,
    betFail:'Chưa đặt được vé.',
    netFlaky:'Mạng chập chờn, thử lại nhé.',
    musicOnToast:'🎵 Bật nhạc nền',
    musicOffToast:'🔕 Tắt nhạc nền',
    trkLen:m=>`Đường đua dài ${m}`,
    trkRacers:n=>`${n} tay đua`,
    trkLeft:m=>`còn ${m}`,
    trkFin:'🏁 Đã có người về đích!',
    trkFinCnt:(d,t)=>`${d}/${t} về đích`,
    goBanner:'XUẤT PHÁT!',
    goSay:n=>`XUẤT PHÁT!!! ${n} tay đua lao khỏi vạch!`,
    andMore:n=>` và ${n} con nữa`,
    racersCount:n=>`${n} tay đua`,
    buffMine:'Vé của bạn được buff!! Chạy đi!!!',
    sprintNeck:(a,b)=>`NƯỚC RÚT!!! ${a} và ${b} sát nút!!`,
    sprintLead:a=>`NƯỚC RÚT!!! ${a} sắp về đích!`,
    photoBanner:'ẢNH CHỤP ĐÍCH!',
    photoSub:nm=>`${nm} hơn nhau một sợi lông!`,
    win1Banner:no=>`#${no} VỀ NHẤT!`,
    darkHorse:nm=>`NGỰA Ô!!! ${nm} về nhất, không ai ngờ!!`,
    win1Say:nm=>`${nm.toUpperCase()} VỀ NHẤT!!!`,
    win2Say:nm=>`${nm} về nhì!`,
    win3Say:nm=>`${nm} giành hạng ba!`,
    lastSay:[nm=>`${nm} về chót… nhưng vẫn rất tự hào 😂`,nm=>`${nm} thong thả về sau cùng, ngắm cảnh là chính!`],
    leadSay:[nm=>`${nm} vượt lên dẫn đầu!!`,nm=>`Đổi ngôi! ${nm} chiếm vị trí số 1!`,nm=>`${nm} bứt lên kìa!!`,nm=>`Không thể tin nổi! ${nm} lên đầu bảng!`],
  },
  en:{
    title:'Fun Pet Race',
    cupSub:tm=>`Fruit Shop Cup · 3 rounds · ${tm}`,
    viewers:'Watching',
    music:'Background music',
    sound:'Sound effects',
    min:'Minimize',
    track:'Race track',
    camAuto:'🎬 Auto camera',
    camLead:'👑 Follow leader',
    camMine:'⭐ Follow my picks',
    camAll:'🗺️ Full track view',
    camFollow:(l,nm)=>`🎥 Following #${l+1} ${nm}`,
    welcome:'Welcome to the Fruit Shop Race Arena!',
    yourTickets:'Your tickets',
    tabBet:'Picks',
    tabCheer:'Cheer',
    tabRes:'Results',
    tabChat:'Chat',
    tabInfo:'Fame',
    betHeadBase:'Pick <b>3 pets</b> · top <b>5 win</b> · 1st place pays big',
    betHeadStreak:(sk,bon)=>`Pick <b>3 pets</b> · top <b>5 win</b> · <span class="streak">🔥 ${sk?`${sk}-day streak`:'Day 1'} → +${fmt(bon)} <i class="cpi"></i> tonight</span>`,
    cheerHint:'Tap fast to cheer — send hearts flying across the track 💗',
    resTitle:'Results',
    chatPh:'Cheer in chat…',
    chatSend:'Send',
    sheetTitle:(idx,tot)=>`Lock ticket ${idx}/${tot}?`,
    sheetNote:`Pick 3 pets per round. Top 5 win, 6th–10th still get ${fmt(E.CONSOLATION)} consolation; <b>all 3 in Top 3 = TRIO JACKPOT</b> (${fmt(E.XIEN_MIN)}–${fmt(E.XIEN_MAX)} <i class="cpi"></i>). <b>Final once locked.</b>`,
    sheetNo:'Cancel',
    sheetOk:'LOCK PICK',
    tapMusic:'🎵 Tap screen to enable music',
    otherTab:'Race arena is open in another tab.',
    roundOpenChat:(r,tot,th)=>`🏁 Round ${r}/${tot}: ${th} — picks open!`,
    roundOpenSay:(r,th)=>`Round ${r}: ${th}! Pick your favorite racers!`,
    lockBanner:'PICKS LOCKED!',
    lockSub:'Racers are lining up at the gate…',
    ticketFull:'✅ All 3 tickets locked! Get ready for the race.',
    ticketPicked:(n,tot)=>`🎫 Ticket ${n}/${tot} locked`,
    roundHdr:(r,tot,racers,bettors)=>`Round ${r}/${tot} · ${racers} pets · ${fmt(bettors)} players`,
    roundHdrLive:(r,tot,bettors)=>`Round ${r}/${tot} · ${fmt(bettors)} players locked picks`,
    errRetry:'Could not complete, please try again.',
    phLobby:'LOBBY',phEnd:'END',phBet:'PICK',phGate:'READY',phRace:'RACE',phRound:n=>'RND '+n,phFinal:'FINAL',
    hallTitle:'🏅 Last 7 Nights Hall of Fame',
    tonight3:'🏟️ Tonight’s 3 Rounds',
    roundNum:n=>`Round ${n}`,
    kingTitle:'Prediction King',
    howToPlay:'🎫 How to Play',
    rules:(streak)=>`
     <div class="rcd"><b>🎫</b><span>Get <b>3 free tickets</b> each round = pick <b>3 different pets</b>. <b>Locked picks cannot be changed.</b></span></div>
     <div class="rcd"><b>🥇</b><span>Payouts up to <b>TOP 5</b> × odds: 1st <b>${fmt(E.PLACE_BASE[0])}</b> · 2nd ${fmt(E.PLACE_BASE[1])} · 3rd ${fmt(E.PLACE_BASE[2])} · 4th ${fmt(E.PLACE_BASE[3])} · 5th ${fmt(E.PLACE_BASE[4])}. Max 1st prize: <b>${fmt(E.PLACE_BASE[0]*E.MULT_MAX)} <i class="cpi"></i></b>.</span></div>
     <div class="rcd"><b>🤝</b><span>6th–10th place still get <b>${fmt(E.CONSOLATION)} <i class="cpi"></i> consolation</b> per ticket.</span></div>
     <div class="rcd"><b>✖️</b><span><b>Odds x1–x6</b>: underdogs (fewer stars) pay higher multipliers.</span></div>
     <div class="rcd hot"><b>💥</b><span><b>TRIO JACKPOT</b>: all 3 picks finish in Top 3 → <b>JACKPOT ${fmt(E.XIEN_MIN)}–${fmt(E.XIEN_MAX)} <i class="cpi"></i></b>.</span></div>
     <div class="rcd"><b>🔥</b><span><b>Daily Streak</b>: play k nights in a row for <b>+${fmt(E.STREAK_STEP)}×k</b> <i class="cpi"></i> bonus (up to +${fmt(E.STREAK_STEP*E.STREAK_MAX)} from day ${E.STREAK_MAX}).${streak?` Current streak: <b>${streak} days</b>.`:''}</span></div>
     <div class="rcd hot"><b>👑</b><span><b>Prediction King</b>: top winner tonight gets +<b>${fmt(E.KING_BONUS)}</b> <i class="cpi"></i>, a 👑 chat badge &amp; Hall of Fame spot.</span></div>
     <div class="rcd"><b>🔒</b><span>Results are generated when picks lock. Cheering &amp; chat are just for fun!</span></div>`,
    watchOnlySuffix:'You can still watch live.',
    loading:'Loading…',
    hallEmpty:'No past races yet. Be the first champion tonight! 🏆',
    betWait:tm=>`⏳ Round 1 opens at ${tm}.<br>Check the 🏅 Fame tab while waiting!`,
    rank45:(p4,p5)=>`4th–5th: ${fmt(p4)}/${fmt(p5)}`,
    ticketBadge:'✓ Picked',
    viewOnly:'Watch only',
    subLockedWait:'Round locked — wait for next round',
    subLockedGo:'🔒 Picks locked — starting soon!',
    subFull:'✅ All 3 tickets locked — race starting soon!',
    subPick:(left,tot)=>`Pick 3 pets · ${left}/${tot} left · top 5 win`,
    tkLabel:n=>`Ticket ${n}`,
    tkEmpty:'+ empty',
    tkWin:(medal,pl,cp)=>`${medal} #${pl} · +${fmt(cp)}`,
    tkAlmost:cp=>`SO CLOSE! #6 · +${fmt(cp)}`,
    tkConsol:(pl,cp)=>`#${pl} · +${fmt(cp)} bonus`,
    noRound:'No active round yet.',
    finalTitle:'🏆 Race Night Summary',
    finalSub:n=>`${fmt(n)} players`,
    youAreKing:'👑 <b>YOU ARE THE PREDICTION KING!</b><br>',
    finalWin:(cp,w,t)=>`🎉 Tonight you won <b>${fmt(cp)} <i class="cpi"></i></b> (${w}/${t} tickets in Top 5)`,
    finalStreak:(st,bon)=>`<br><small>🔥 includes ${st}-day streak bonus +${fmt(bon)}</small>`,
    finalKingBon:bon=>`<small> · 👑 King bonus +${fmt(bon)}</small>`,
    finalAutoNote:'<br><small>Fruit rewards are automatically added to your bag after the race</small>',
    finalIneligible:'Account not eligible for event rewards.',
    finalZero:tm=>`No winning tickets tonight 😭 Come back tomorrow at ${tm}!`,
    finalSeeYou:tm=>`See you tomorrow at ${tm}!`,
    tonightLb:'🏆 Tonight’s Leaderboard',
    noWinnersYet:'No winners yet…',
    resWaitRace:'🏁 Racing now… results appear at the finish!',
    resWaitAfter:'Results appear after the race.',
    resRoundTitle:r=>`Round ${r} Results`,
    resRoundSub:(w,b)=>`${fmt(w)}/${fmt(b)} winners`,
    resConsol:cp=>`😭 None in Top 5 · consolation <b>+${fmt(cp)} <i class="cpi"></i></b>`,
    resHit:(w,cp)=>`🎉 ${w} in Top 5: <b>+${fmt(cp)} <i class="cpi"></i></b>`,
    resJackpot:jp=>`<br>💥 TRIO JACKPOT +${fmt(jp)} <i class="cpi"></i>!!`,
    resMiss:'Missed this round 😭 Get them next round!',
    bigWinners:'💰 Top Winners This Round',
    toastJackpot:cp=>`💥 TRIO JACKPOT! +${fmt(cp)} Fruit!!`,
    toastWin:cp=>`🎉 You won ${fmt(cp)} Fruit!`,
    sysWin:(r,no,nm)=>`🏆 Round ${r}: #${no} ${nm} takes 1st place!`,
    betFeed:(u,no,nm)=>`🎫 ${u} picked #${no} ${nm}`,
    connLost:'Connection lost, please try again.',
    multLabel:m=>`· odds ${m}`,
    rank4Label:'4th',
    rank5Label:'5th',
    rank610Label:cp=>`6th–10th: +${fmt(cp)} consolation`,
    betFail:'Could not place ticket.',
    netFlaky:'Unstable network, please try again.',
    musicOnToast:'🎵 Music ON',
    musicOffToast:'🔕 Music OFF',
    trkLen:m=>`Track length ${m}`,
    trkRacers:n=>`${n} racers`,
    trkLeft:m=>`${m} left`,
    trkFin:'🏁 Finish line crossed!',
    trkFinCnt:(d,t)=>`${d}/${t} finished`,
    goBanner:'GO!',
    goSay:n=>`AND THEY'RE OFF! ${n} racers burst out of the gate!`,
    andMore:n=>` and ${n} more`,
    racersCount:n=>`${n} racers`,
    buffMine:'Your pick got a speed boost!! Go go go!!!',
    sprintNeck:(a,b)=>`FINAL SPRINT! ${a} and ${b} are neck and neck!!`,
    sprintLead:a=>`FINAL SPRINT! ${a} is charging to the finish!`,
    photoBanner:'PHOTO FINISH!',
    photoSub:nm=>`${nm} wins by a whisker!`,
    win1Banner:no=>`#${no} WINS 1ST!`,
    darkHorse:nm=>`DARK HORSE!! ${nm} takes 1st place in a massive upset!!`,
    win1Say:nm=>`${nm.toUpperCase()} TAKES 1ST PLACE!!!`,
    win2Say:nm=>`${nm} takes 2nd!`,
    win3Say:nm=>`${nm} grabs 3rd place!`,
    lastSay:[nm=>`${nm} finishes last… still proud though 😂`,nm=>`${nm} strolls in last, just enjoying the view!`],
    leadSay:[nm=>`${nm} surges into the lead!!`,nm=>`Lead change! ${nm} takes the #1 spot!`,nm=>`${nm} breaks ahead!!`,nm=>`Unbelievable move! ${nm} is now in front!`],
  },
  id:{
    title:'Balap Hewan Seru',
    cupSub:tm=>`Piala Toko Buah · 3 ronde · ${tm}`,
    viewers:'Penonton',
    music:'Musik latar',
    sound:'Efek suara',
    min:'Ciutkan',
    track:'Lintasan balap',
    camAuto:'🎬 Kamera otomatis',
    camLead:'👑 Ikuti pemimpin',
    camMine:'⭐ Ikuti tiketmu',
    camAll:'🗺️ Kamera penuh',
    camFollow:(l,nm)=>`🎥 Mengikuti #${l+1} ${nm}`,
    welcome:'Selamat datang di Arena Balap Toko Buah!',
    yourTickets:'Tiketmu',
    tabBet:'Tiket',
    tabCheer:'Sorak',
    tabRes:'Hasil',
    tabChat:'Chat',
    tabInfo:'Juara',
    betHeadBase:'Pilih <b>3 hewan</b> · hadiah s/d <b>top 5</b> · Juara 1 hadiah terbesar',
    betHeadStreak:(sk,bon)=>`Pilih <b>3 hewan</b> · hadiah s/d <b>top 5</b> · <span class="streak">🔥 ${sk?`Beruntun ${sk} hari`:'Hari 1'} → malam ini +${fmt(bon)} <i class="cpi"></i></span>`,
    cheerHint:'Ketuk terus untuk bersorak — kirim hati ke lintasan 💗',
    resTitle:'Hasil',
    chatPh:'Chat semangati…',
    chatSend:'Kirim',
    sheetTitle:(idx,tot)=>`Kunci tiket ${idx}/${tot}?`,
    sheetNote:`Tiap ronde pilih 3 hewan. Hadiah s/d top 5, posisi 6–10 tetap dapat hiburan ${fmt(E.CONSOLATION)}; <b>ketiganya masuk top 3 = JACKPOT TRIO</b> (${fmt(E.XIEN_MIN)}–${fmt(E.XIEN_MAX)} <i class="cpi"></i>). <b>Tidak bisa diubah setelah dikunci.</b>`,
    sheetNo:'Batal',
    sheetOk:'KUNCI TIKET',
    tapMusic:'🎵 Ketuk layar untuk menyalakan musik',
    otherTab:'Arena balap sudah dibuka di tab lain.',
    roundOpenChat:(r,tot,th)=>`🏁 Ronde ${r}/${tot}: ${th} — pilih tiket!`,
    roundOpenSay:(r,th)=>`Ronde ${r}: ${th}! Ayo pilih jagoanmu!`,
    lockBanner:'TIKET DIKUNCI!',
    lockSub:'Para pembalap bersiap di garis start…',
    ticketFull:'✅ Lengkap 3 tiket! Tunggu balapan dimulai ya.',
    ticketPicked:(n,tot)=>`🎫 Tiket ${n}/${tot} terkunci`,
    roundHdr:(r,tot,racers,bettors)=>`Ronde ${r}/${tot} · ${racers} hewan · ${fmt(bettors)} pemain`,
    roundHdrLive:(r,tot,bettors)=>`Ronde ${r}/${tot} · ${fmt(bettors)} pemain ikut`,
    errRetry:'Belum berhasil, coba lagi ya.',
    phLobby:'LOBI',phEnd:'SELESAI',phBet:'PILIH',phGate:'SIAP',phRace:'BALAP',phRound:n=>'RONDE '+n,phFinal:'TOTAL',
    hallTitle:'🏅 Juara 7 Malam Terakhir',
    tonight3:'🏟️ 3 Ronde Malam Ini',
    roundNum:n=>`Ronde ${n}`,
    kingTitle:'Raja Tebakan',
    howToPlay:'🎫 Cara Bermain',
    rules:(streak)=>`
     <div class="rcd"><b>🎫</b><span>Tiap ronde dapat <b>3 tiket gratis</b> = pilih <b>3 hewan berbeda</b>. <b>Tiket terkunci tak bisa diubah.</b></span></div>
     <div class="rcd"><b>🥇</b><span>Hadiah s/d <b>TOP 5</b> × kelipatan: Juara 1 <b>${fmt(E.PLACE_BASE[0])}</b> · ke-2 ${fmt(E.PLACE_BASE[1])} · ke-3 ${fmt(E.PLACE_BASE[2])} · ke-4 ${fmt(E.PLACE_BASE[3])} · ke-5 ${fmt(E.PLACE_BASE[4])}. Maks Juara 1: <b>${fmt(E.PLACE_BASE[0]*E.MULT_MAX)} <i class="cpi"></i></b>.</span></div>
     <div class="rcd"><b>🤝</b><span>Posisi 6–10 tetap dapat <b>hiburan ${fmt(E.CONSOLATION)} <i class="cpi"></i></b> per tiket.</span></div>
     <div class="rcd"><b>✖️</b><span><b>Kelipatan x1–x6</b>: makin sedikit bintang, hadiah makin besar.</span></div>
     <div class="rcd hot"><b>💥</b><span><b>JACKPOT TRIO</b>: ke-3 pilihan masuk top 3 → <b>JACKPOT ${fmt(E.XIEN_MIN)}–${fmt(E.XIEN_MAX)} <i class="cpi"></i></b>.</span></div>
     <div class="rcd"><b>🔥</b><span><b>Main Beruntun</b>: main k malam berturut-turut dapat bonus <b>+${fmt(E.STREAK_STEP)}×k</b> <i class="cpi"></i> (maks +${fmt(E.STREAK_STEP*E.STREAK_MAX)} mulai hari ${E.STREAK_MAX}).${streak?` Beruntun saat ini: <b>${streak} hari</b>.`:''}</span></div>
     <div class="rcd hot"><b>👑</b><span><b>Raja Tebakan</b>: pemenang tertinggi malam ini dapat +<b>${fmt(E.KING_BONUS)}</b> <i class="cpi"></i>, ikon 👑 di chat &amp; masuk Papan Juara 7 hari.</span></div>
     <div class="rcd"><b>🔒</b><span>Hasil diundi server saat tiket dikunci. Sorak &amp; chat hanya untuk seru-seruan!</span></div>`,
    watchOnlySuffix:'Kamu tetap bisa menonton.',
    loading:'Memuat…',
    hallEmpty:'Belum ada riwayat balapan. Jadilah juara pertama malam ini! 🏆',
    betWait:tm=>`⏳ Ronde 1 dibuka pukul ${tm}.<br>Sambil menunggu, cek tab 🏅 Juara ya!`,
    rank45:(p4,p5)=>`pos 4–5: ${fmt(p4)}/${fmt(p5)}`,
    ticketBadge:'✓ Tiket',
    viewOnly:'Hanya menonton',
    subLockedWait:'Ronde ini sudah dikunci — tunggu ronde berikutnya',
    subLockedGo:'🔒 Tiket dikunci — segera dimulai!',
    subFull:'✅ 3 tiket lengkap — tunggu balapan dimulai!',
    subPick:(left,tot)=>`Pilih 3 hewan · sisa ${left}/${tot} tiket · hadiah s/d top 5`,
    tkLabel:n=>`Tiket ${n}`,
    tkEmpty:'+ kosong',
    tkWin:(medal,pl,cp)=>`${medal} ke-${pl} · +${fmt(cp)}`,
    tkAlmost:cp=>`NYARIS! ke-6 · +${fmt(cp)}`,
    tkConsol:(pl,cp)=>`ke-${pl} · +${fmt(cp)} hiburan`,
    noRound:'Belum ada ronde balapan.',
    finalTitle:'🏆 Rekap Malam Balapan',
    finalSub:n=>`${fmt(n)} pemain`,
    youAreKing:'👑 <b>KAMU RAJA TEBAKAN MALAM INI!</b><br>',
    finalWin:(cp,w,t)=>`🎉 Malam ini kamu dapat <b>${fmt(cp)} <i class="cpi"></i></b> (${w}/${t} tiket masuk Top 5)`,
    finalStreak:(st,bon)=>`<br><small>🔥 termasuk bonus beruntun ${st} hari +${fmt(bon)}</small>`,
    finalKingBon:bon=>`<small> · 👑 bonus raja +${fmt(bon)}</small>`,
    finalAutoNote:'<br><small>Hadiah Fruit otomatis masuk ke tas setelah balapan selesai</small>',
    finalIneligible:'Akun tidak memenuhi syarat hadiah event.',
    finalZero:tm=>`Belum hoki malam ini 😭 Besok pukul ${tm} balas dendam ya!`,
    finalSeeYou:tm=>`Sampai jumpa besok pukul ${tm}!`,
    tonightLb:'🏆 Klasemen Malam Ini',
    noWinnersYet:'Belum ada pemenang…',
    resWaitRace:'🏁 Sedang balapan… hasil muncul saat finis.',
    resWaitAfter:'Hasil muncul setelah balapan selesai.',
    resRoundTitle:r=>`Hasil Ronde ${r}`,
    resRoundSub:(w,b)=>`${fmt(w)}/${fmt(b)} menang`,
    resConsol:cp=>`😭 Belum masuk Top 5 · hiburan <b>+${fmt(cp)} <i class="cpi"></i></b>`,
    resHit:(w,cp)=>`🎉 ${w} hewan masuk Top 5: <b>+${fmt(cp)} <i class="cpi"></i></b>`,
    resJackpot:jp=>`<br>💥 JACKPOT TRIO +${fmt(jp)} <i class="cpi"></i>!!`,
    resMiss:'Meleset semua 😭 Balas di ronde berikutnya!',
    bigWinners:'💰 Pemenang Terbesar Ronde Ini',
    toastJackpot:cp=>`💥 JACKPOT TRIO! +${fmt(cp)} Fruit!!`,
    toastWin:cp=>`🎉 Menang ${fmt(cp)} Fruit!`,
    sysWin:(r,no,nm)=>`🏆 Ronde ${r}: #${no} ${nm} Juara 1!`,
    betFeed:(u,no,nm)=>`🎫 ${u} pilih #${no} ${nm}`,
    connLost:'Koneksi terputus, coba lagi ya.',
    multLabel:m=>`· kelipatan ${m}`,
    rank4Label:'pos 4',
    rank5Label:'pos 5',
    rank610Label:cp=>`pos 6–10: +${fmt(cp)} hiburan`,
    betFail:'Gagal memasang tiket.',
    netFlaky:'Jaringan kurang stabil, coba lagi ya.',
    musicOnToast:'🎵 Musik dinyalakan',
    musicOffToast:'🔕 Musik dimatikan',
    trkLen:m=>`Panjang lintasan ${m}`,
    trkRacers:n=>`${n} pembalap`,
    trkLeft:m=>`sisa ${m}`,
    trkFin:'🏁 Sudah ada yang finis!',
    trkFinCnt:(d,t)=>`${d}/${t} finis`,
    goBanner:'MULAI!',
    goSay:n=>`MULAI!!! ${n} pembalap melesat dari garis start!`,
    andMore:n=>` dan ${n} lainnya`,
    racersCount:n=>`${n} pembalap`,
    buffMine:'Jagoanmu dapat buff ngebut!! Lariii!!!',
    sprintNeck:(a,b)=>`SPRINT AKHIR!!! ${a} dan ${b} kejar-kejaran tipis!!`,
    sprintLead:a=>`SPRINT AKHIR!!! ${a} hampir menyentuh garis finis!`,
    photoBanner:'FOTO FINIS!',
    photoSub:nm=>`${nm} menang tipis banget!`,
    win1Banner:no=>`#${no} JUARA 1!`,
    darkHorse:nm=>`KUDA HITAM!!! ${nm} juara 1, tak ada yang menyangka!!`,
    win1Say:nm=>`${nm.toUpperCase()} JUARA 1!!!`,
    win2Say:nm=>`${nm} juara 2!`,
    win3Say:nm=>`${nm} meraih posisi ke-3!`,
    lastSay:[nm=>`${nm} finis paling buncit… tapi tetap bangga 😂`,nm=>`${nm} santai finis terakhir sambil menikmati pemandangan!`],
    leadSay:[nm=>`${nm} menyalip ke posisi pertama!!`,nm=>`Salip menyalip! ${nm} merebut posisi #1!`,nm=>`${nm} melesat ke depan!!`,nm=>`Luar biasa! ${nm} memimpin balapan!`],
  },
};
function T(){return UI_TEXT[getLang()]||UI_TEXT.vi;}
function applyStaticI18n(){
  const t=T(),lg=getLang();
  document.documentElement.lang=lg;
  document.title=t.title;
  const vw=document.querySelector('.viewers');if(vw)vw.title=t.viewers;
  const bm=$('b-music');if(bm)bm.setAttribute('aria-label',t.music);
  const bs=$('b-sound');if(bs)bs.setAttribute('aria-label',t.sound);
  const bmin=$('b-min');if(bmin)bmin.setAttribute('aria-label',t.min);
  const cvEl=$('cv');if(cvEl)cvEl.setAttribute('aria-label',t.track);
  const cAuto=document.querySelector('#camctl [data-cm="auto"]');if(cAuto)cAuto.setAttribute('aria-label',t.camAuto);
  const cLead=document.querySelector('#camctl [data-cm="lead"]');if(cLead)cLead.setAttribute('aria-label',t.camLead);
  const cMine=document.querySelector('#camctl [data-cm="mine"]');if(cMine)cMine.setAttribute('aria-label',t.camMine);
  const cAll=document.querySelector('#camctl [data-cm="all"]');if(cAll)cAll.setAttribute('aria-label',t.camAll);
  if(!S.round&&!S.final){const ct=$('comm-t');if(ct)ct.textContent=t.welcome;}
  const tk=$('tickets');if(tk)tk.setAttribute('aria-label',t.yourTickets);
  const tbBet=document.querySelector('#tabs [data-tab="bet"] span');if(tbBet)tbBet.textContent=t.tabBet;
  const tbCheer=document.querySelector('#tabs [data-tab="cheer"] span');if(tbCheer)tbCheer.textContent=t.tabCheer;
  const tbRes=document.querySelector('#tabs [data-tab="res"] span');if(tbRes)tbRes.textContent=t.tabRes;
  const tbChat=document.querySelector('#tabs [data-tab="chat"] span');if(tbChat)tbChat.textContent=t.tabChat;
  const tbInfo=document.querySelector('#tabs [data-tab="info"] span');if(tbInfo)tbInfo.textContent=t.tabInfo;
  const bh=document.querySelector('#p-bet .bet-head');if(bh)bh.innerHTML=t.betHeadBase;
  const chHint=document.querySelector('#p-race .hint');if(chHint)chHint.textContent=t.cheerHint;
  const cx=$('chat-x');if(cx){cx.placeholder=t.chatPh;cx.setAttribute('aria-label',t.chatPh);}
  const csb=document.querySelector('#chat-form button[type="submit"]');if(csb)csb.textContent=t.chatSend;
  const shNote=document.querySelector('#sheet .sh-note');if(shNote)shNote.innerHTML=t.sheetNote;
  const shNo=$('sh-no');if(shNo)shNo.textContent=t.sheetNo;
  const shOk=$('sh-ok');if(shOk)shOk.textContent=t.sheetOk;
}
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
const params=new URLSearchParams(location.search),DEMO=false;   // bản prod: không có chế độ demo
document.documentElement.style.setProperty('--cp',`url(${A.couponURL()})`);

const S={offset:0,me:{name:'',eligible:true,reason:''},themes:[],round:null,lock:null,race:null,result:null,final:null,mine:[],pools:null,bettors:0,
 count:0,cheer:Array(6).fill(0),startAt:0,endAt:0,sound:true,pending:null,lastView:'',hello:false};
// Bản demo dùng đồng hồ ảo (tua +30s, ×2, ×4); bản thật dùng giờ máy chủ.
const VC={v0:Date.now(),r0:Date.now(),speed:1};
const vclock=()=>VC.v0+(Date.now()-VC.r0)*VC.speed;
const now=()=>DEMO?vclock():(typeof window.__RACE_NOW==='function'?window.__RACE_NOW():Date.now()+S.offset);
function raceStartLabel(){
  const ts=S.startAt||P_START||E.defaultStartAt(E.vnDay(now()));
  const d=new Date(ts),dv=new Date(ts+E.VN_OFFSET_MS);
  const loc=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  const vn=String(dv.getUTCHours()).padStart(2,'0')+':'+String(dv.getUTCMinutes()).padStart(2,'0');
  return d.getTimezoneOffset()===-420?loc:`${loc} (${vn} GMT+7)`;
}

// ---------- âm thanh (WebAudio tổng hợp, không tải tệp) ----------
let AC=null;
let audioPaused=false;
try{if(parent&&parent!==window&&parent.NetcoRace&&!parent.NetcoRace.overlayOn)audioPaused=true;}catch{}
const isAudioAllowed=()=>!audioPaused&&!document.hidden;
const sfx=(kind)=>{
  if(!S.sound||!isAudioAllowed())return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();}catch{return;}
  if(AC.state==='suspended')AC.resume().catch(()=>{});
  const t=AC.currentTime,tone=(f,d,type='square',v=0.05,at=0)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);g.gain.setValueAtTime(v,t+at);g.gain.exponentialRampToValueAtTime(0.0001,t+at+d);o.connect(g).connect(AC.destination);o.start(t+at);o.stop(t+at+d+0.02);};
  if(kind==='tick')tone(660,0.09);
  else if(kind==='go'){tone(990,0.35,'square',0.07);tone(1320,0.3,'square',0.04,0.05);}
  else if(kind==='bet'){tone(523,0.07);tone(784,0.12,'square',0.05,0.07);}
  else if(kind==='lock')tone(220,0.3,'sawtooth',0.05);
  else if(kind==='finish'){[523,659,784,1046].forEach((f,i)=>tone(f,0.16,'square',0.05,i*0.09));}
  else if(kind==='win'){[784,988,1175,1568,1175,1568].forEach((f,i)=>tone(f,0.1,'triangle',0.07,i*0.07));}
  else if(kind==='cheer')tone(880+Math.random()*300,0.05,'triangle',0.03);
  else if(kind==='gag')tone(300+Math.random()*200,0.12,'triangle',0.04);
};
addEventListener('pointerdown',()=>{if(S.sound&&isAudioAllowed()&&!AC)sfx('');},{once:true});
// ---------- nhạc nền ----------
const MUSIC=createMusic(()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume().catch(()=>{});return AC;}catch{return null;}});
let musicOn=true;try{musicOn=localStorage.getItem('race-music')!=='0';}catch{}
const TRACK={lobby:'lobby',bet:'bet',gate:'roll',race:'race',result:'lobby',final:''};
function musicFor(v){const tr=TRACK[v]||'';if(!musicOn||!S.sound||!isAudioAllowed()||!tr){MUSIC.stop();return;}MUSIC.setEnabled(true);MUSIC.play(tr);}
function setAudioPaused(p){
  audioPaused=!!p;
  if(audioPaused){
    MUSIC.stop();
    if(AC&&AC.state==='running'){try{AC.suspend().catch(()=>{});}catch{}}
  }else{
    if(AC&&AC.state==='suspended'&&S.sound){try{AC.resume().catch(()=>{});}catch{}}
    musicFor(view());
  }
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    MUSIC.stop();
    if(AC&&AC.state==='running'){try{AC.suspend().catch(()=>{});}catch{}}
  }else if(!audioPaused){
    if(AC&&AC.state==='suspended'&&S.sound){try{AC.resume().catch(()=>{});}catch{}}
    musicFor(view());
  }
});
addEventListener('pagehide',()=>{
  audioPaused=true;
  MUSIC.stop();
  if(AC){try{AC.close().catch(()=>{});}catch{}}
});
addEventListener('message',e=>{
  if(e.origin!==location.origin||!e.data||typeof e.data!=='object')return;
  if(e.data.raceCmd==='pause'){setAudioPaused(true);}
  else if(e.data.raceCmd==='wake'){setAudioPaused(false);}
  else if(e.data.raceCmd==='lang'){
    curLang=getLang();
    betBuilt='';cheerBuilt='';clockLast='';
    applyStaticI18n();
    renderAll();
  }
});
let musicHinted=false;
function musicNeedsTap(){if(musicHinted||!musicOn||!isAudioAllowed()||!TRACK[view()])return;if(!AC||AC.state!=='running'){musicHinted=true;setTimeout(()=>{if(isAudioAllowed()&&TRACK[view()]&&(!AC||AC.state!=='running'))toast(T().tapMusic);},1200);}}
addEventListener('pointerdown',()=>{if(!isAudioAllowed())return;if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});musicFor(view());},{passive:true});

// ---------- giao tiếp ----------
let send=()=>{};
const RACE_DAY=/^\d{8}$/.test(params.get('day')||'')?params.get('day'):'';
const P_START=Number(params.get('s'))||0,P_END=Number(params.get('e'))||0;
function inRaceWindow(){
  const t=now();let from,until;
  const st=S.startAt||P_START,en=S.endAt||P_END;
  if(st>0&&en>0){from=st-E.WINDOW_BEFORE_MS;until=Math.max(st+E.WINDOW_AFTER_MS,en+120000);}
  else{const c=E.configForDay(RACE_DAY||E.vnDay(t));from=c.windowFrom;until=c.windowUntil;}
  return t>=from-60000&&t<=until+60000;
}
function connectReal(){
  let ws=null,retry=1000,dead=false,pingT=null,retryT=null;
  const later=()=>{clearTimeout(retryT);if(dead||!inRaceWindow())return;retryT=setTimeout(open,retry);retry=Math.min(10000,retry*2);};
  const open=()=>{
    clearTimeout(retryT);
    if(dead||!inRaceWindow())return;
    if(ws&&ws.readyState<2)return;
    try{ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/race/socket?v=2');}catch{later();return;}
    ws.onopen=()=>{retry=1000;clearInterval(pingT);pingT=setInterval(()=>send({t:'ping'}),20000);};
    ws.onmessage=e=>{try{onMsg(JSON.parse(e.data));}catch(err){console.warn('[race]',err);}};
    ws.onclose=e=>{clearInterval(pingT);if(e.code===4001){dead=true;toast(T().otherTab,true);return;}if(e.code===4002)return;later();};
  };
  send=m=>{if(ws&&ws.readyState===1){ws.send(JSON.stringify(m));return true;}return false;};
  addEventListener('message',e=>{if(e.origin===location.origin&&e.data?.raceCmd==='wake'&&(!ws||ws.readyState>1)){retry=1000;open();}});
  open();
}

// ---------- xử lý tin từ máy chủ ----------
function sync(m){if(!DEMO&&typeof m.serverNow==='number')S.offset=m.serverNow-Date.now();if(typeof m.count==='number')S.count=m.count;}
function onMsg(m){
  sync(m);
  const t=T();
  switch(m.t){
    case 'hello':S.hello=true;S.me=m.me||S.me;S.lastKing=m.lastKing||null;S.themes=m.themes||[];S.startAt=m.startAt;S.endAt=m.endAt;S.rules=m.rules;if(m.phase==='lobby'){S.round=null;}renderAll();break;
    case 'chatlog':$('chat-log').innerHTML='';(m.list||[]).forEach(addChat);break;
    case 'chat':addChat(m.m);break;
    case 'round':S.round=m;S.lock=null;S.race=null;S.result=null;S.final=null;S.mine=m.mine||[];S.pools=m.pools;S.bettors=m.bettors||0;S.cheer=m.cheer||Array(6).fill(0);
      scene.reset(m);sysChat(t.roundOpenChat(m.r+1,m.total,themeName(m.theme)));say(t.roundOpenSay(m.r+1,themeName(m.theme)),true);renderAll();break;
    case 'lock':S.lock=m;if(m.pools)S.pools=m.pools;S.bettors=m.bettors||S.bettors;if(!S.race){banner(t.lockBanner,'red',t.lockSub,1600);sfx('lock');}closeSheet();renderAll();break;
    case 'race':S.race=m;scene.load(m);renderAll();break;
    case 'result':S.result=m;scene.result(m);renderAll();onMyResult(m);if(musicOn&&S.sound&&isAudioAllowed())MUSIC.fanfare();break;
    case 'final':S.final=m;MUSIC.stop();renderAll();if(musicOn&&S.sound&&isAudioAllowed())setTimeout(()=>{if(musicOn&&S.sound&&isAudioAllowed())MUSIC.fanfare();},400);break;
    case 'ticket':S.mine=m.mine||[];S.pending=null;sfx('bet');renderBet();renderTickets();if(S.mine.length>=E.TICKETS)toast(t.ticketFull);else toast(t.ticketPicked(S.mine.length,E.TICKETS));break;
    case 'live':
      if(m.pools)S.pools=m.pools;if(m.bettors!=null)S.bettors=m.bettors;if(m.cheer)S.cheer=m.cheer;
      (m.feed||[]).forEach(f=>betChat(f));
      (m.cheerNew||[]).forEach((n,l)=>scene.hearts(l,Math.min(6,n)));
      (m.emo||[]).forEach((n,i)=>scene.emojis(i,Math.min(5,n)));
      if(UI.tab==='bet')renderBet();if(UI.tab==='cheer')renderCheers();if(S.round)$('h-round').textContent=t.roundHdrLive(S.round.r+1,S.round.total,S.bettors);break;
    case 'err':S.pending=null;toast(m.msg||t.errRetry,true);renderBet();break;
    case 'pong':case 'pulse':break;
  }
  $('h-count').textContent=fmt(S.count);
}

// ---------- pha hiện tại (theo giờ máy chủ) ----------
function view(){
  if(S.final&&(!S.round||now()>=S.round.nextAt-50))return 'final';
  const R=S.round;if(!R)return S.final?'final':'lobby';
  const t=now();
  if(t<R.lockAt&&!S.lock)return 'bet';
  if(t<R.goAt||!S.race)return 'gate';
  if(t<R.resultAt||!S.result)return 'race';
  return 'result';
}
function nextMark(){
  const R=S.round,v=view(),t=T();
  if(v==='lobby')return [S.startAt,t.phLobby];
  if(v==='final')return [0,t.phEnd];
  if(v==='bet')return [R.lockAt,t.phBet];
  if(v==='gate')return [R.goAt,t.phGate];
  if(v==='race')return [R.resultAt,t.phRace];
  return [R.nextAt,R.r+1<R.total?t.phRound(R.r+2):t.phFinal];
}

// ---------- vẽ giao diện HTML ----------
function laneColor(l){return A.LANE_COLORS[l%A.LANE_COLORS.length][0];}
function mini(theme,lane,scale=2){
  const sp=A.sprite(theme,0,lane),c=document.createElement('canvas');c.width=sp.width*scale;c.height=sp.height*scale;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(sp,0,0,c.width,c.height);return c;
}
function stars(n){return '★'.repeat(n)+'<span style="opacity:.35">'+'★'.repeat(5-n)+'</span>';}
// ---------- tab: mỗi lúc một việc; tự chuyển theo pha (người chơi vẫn bấm đổi được) ----------
const UI={tab:'info',seg:1,unread:0,wide:false,autoFor:''};
const PHASE_TAB={lobby:'info',bet:'bet',gate:'bet',race:'cheer',result:'res',final:'res'};
function setTab(t,user){
  if(t==='chat'&&UI.wide)t='bet';
  UI.tab=t;
  for(const b of $('tabs').querySelectorAll('[data-tab]')){const on=b.dataset.tab===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);}
  for(const p of document.querySelectorAll('.panels>.panel'))p.hidden=p.dataset.tab!==t;
  const c=$('p-chat');c.hidden=!(UI.wide||(!UI.raceDock&&t==='chat'));
  if(t==='chat'){UI.unread=0;paintUnread();const log=$('chat-log');log.scrollTop=log.scrollHeight;}
  if(t==='bet')renderBet();if(t==='cheer')renderCheers();if(t==='res')renderResult();if(t==='info')renderLobby();
}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)setTab(b.dataset.tab,true);});
function paintUnread(){const u=$('unread');u.hidden=!UI.unread||UI.wide||UI.raceDock||UI.tab==='chat';u.textContent=UI.unread>9?'9+':String(UI.unread);}
// Màn rộng: chat luôn hiện dưới sân; màn hẹp: chat là một tab.
const WIDE=matchMedia('(min-width:760px) and (min-height:521px) and (min-aspect-ratio:4/3)');
// Đang đua trên màn hẹp: chat nằm ngay trong tab Cổ vũ (vừa xem vừa chat/thả emoji, không phải đổi tab).
function placeChat(){
  UI.wide=WIDE.matches;const v=view();UI.raceDock=!UI.wide&&(v==='race'||v==='gate');
  document.body.classList.toggle('wide',UI.wide);document.body.classList.toggle('racedock',UI.raceDock);
  const c=$('p-chat'),log=$('chat-log'),form=$('chat-form'),dest=UI.wide?$('chatdock'):document.querySelector('.panels');
  if(c.parentNode!==dest)dest.appendChild(c);
  // đang đua (màn hẹp): khung chat thành lớp mờ trên sân, ô gõ nằm ở dải điều khiển dưới cùng
  if(UI.raceDock){log.classList.add('overlay');$('stage').appendChild(log);$('p-race').appendChild(form);}
  else{log.classList.remove('overlay');c.prepend(log);c.appendChild(form);}
  c.hidden=!(UI.wide||(!UI.raceDock&&UI.tab==='chat'));
  if(UI.wide&&UI.tab==='chat')setTab('bet');
  if(UI.raceDock){UI.unread=0;const log=$('chat-log');log.scrollTop=log.scrollHeight;}
  paintUnread();
}
WIDE.addEventListener?.('change',placeChat);placeChat();
applyStaticI18n();

function renderAll(){
  const t=T();
  const v=view();if(S.lastView!==v){musicFor(v);musicNeedsTap();if(DEMO&&VC.speed!==1&&S.lastView&&window.__demoSpeed)window.__demoSpeed(1);}S.lastView=v;document.body.dataset.view=v;
  const R=S.round;
  $('h-theme').textContent=R?themeName(R.theme):t.title;
  $('h-round').textContent=R?t.roundHdr(R.r+1,R.total,R.racers.length,S.bettors):t.cupSub(raceStartLabel());
  $('tickets').hidden=!R||v==='final';
  const key=v+':'+(R?R.r:'-');
  if(UI.autoFor!==key){UI.autoFor=key;placeChat();setTab(PHASE_TAB[v]||'info');}
  renderTickets();
  if(UI.tab==='bet')renderBet();if(UI.tab==='cheer')renderCheers();if(UI.tab==='res')renderResult();if(UI.tab==='info')renderLobby();
  try{parent.postMessage({raceEvent:'state',view:v},location.origin);}catch{}
}
function renderLobby(){
  const t=T();
  const list=(S.themes||[]).map((x,i)=>`<li><b>${esc(t.roundNum(i+1))}</b> · ${esc(themeName(x.id||x.name))}</li>`).join('');
  $('lobby').innerHTML=`<h3>${t.hallTitle}</h3><div class="hall" id="hall">${hallHtml()}</div>`+(list?`<h3>${t.tonight3}</h3><ol>${list}</ol>`:'')+
   (S.lastKing?`<div class="kingbar">👑 <b>${esc(t.kingTitle)}</b> ${esc(S.lastKing.day?S.lastKing.day.slice(6,8)+'/'+S.lastKing.day.slice(4,6):'')}: <b>${esc(S.lastKing.name)}</b> (+${fmt(S.lastKing.coupon)} <i class="cpi"></i>)</div>`:'')+
   `<h3>${t.howToPlay}</h3>
   <div class="rulecards">${t.rules(S.me?.streak||0)}</div>`+
   (S.me&&!S.me.eligible&&S.me.reason?`<p class="rule" style="color:#ffb4ae">⚠️ ${esc(S.me.reason)} ${esc(t.watchOnlySuffix)}</p>`:'');
  loadHall();
}
// ---------- vinh danh: top 5 mỗi tối, 7 tối gần nhất (GET /api/race/hall, tải lại tối đa 5 phút/lần) ----------
let HALL=null,hallAt=0;
function hallHtml(){
  const t=T();
  if(!HALL)return `<div class="empty">${esc(t.loading)}</div>`;
  if(!HALL.length)return `<div class="empty">${esc(t.hallEmpty)}</div>`;
  return HALL.map(d=>`<div class="hd"><b>📅 ${esc(d.label)}</b>${d.top.map((x,i)=>`<div class="wl"><span>${x.king?'👑':['🥇','🥈','🥉','4.','5.'][i]||''} ${esc(x.name)}${x.king?` <small class="kt">${esc(t.kingTitle)}</small>`:''}${x.streak>=3?` <small class="kt">🔥${x.streak}</small>`:''}</span><b>${fmt(x.coupon)} <i class="cpi"></i></b></div>`).join('')}</div>`).join('');
}
function loadHall(){
  if(Date.now()-hallAt<300000&&HALL)return;hallAt=Date.now();
  const done=d=>{HALL=d;const el=$('hall');if(el)el.innerHTML=hallHtml();};
  if(DEMO){const N=['Sạp Chợ Lớn','Tiệm Xoài Lắc','Vựa Miền Tây','Sinh Tố Bơ'];done(Array.from({length:4},(_,k)=>{const dt=new Date(Date.now()-(k+1)*86400000);return {label:String(dt.getDate()).padStart(2,'0')+'/'+String(dt.getMonth()+1).padStart(2,'0'),top:E.shuffle(N,Math.random).slice(0,5).map((name,i)=>({name,coupon:Math.round((14000-i*2500)*(0.6+Math.random()*0.5)/10)*10,streak:Math.floor(Math.random()*8)})).sort((a,b)=>b.coupon-a.coupon).map((x,i)=>i?x:{...x,king:true})};}));return;}
  fetch('/api/race/hall',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():{days:[]}).then(j=>done(j.days||[])).catch(()=>{hallAt=0;done([]);});
}
const payOf=(R,l,p)=>R.pay[l][p-1];
const multTxt=m=>oddTxt(m);
let betBuilt='';
function renderBet(){
  const R=S.round,v=view(),box=$('racers'),t=T(),lg=getLang();
  if(!R){box.innerHTML=`<div class="empty">${t.betWait(esc(raceStartLabel()))}</div>`;betBuilt='';$('bet-sub').textContent='';return;}
  const key=R.r+':'+R.openAt+':'+lg;
  if(betBuilt!==key){
    betBuilt=key;box.innerHTML='';
    R.racers.forEach((rc,l)=>{
      const row=document.createElement('button');row.type='button';row.className='rc';row.dataset.l=l;
      const acc=ACCESSORIES[l%10];
      row.innerHTML=`<span class="no" style="background:${laneColor(l)}">${rc.no}</span><span class="sp"></span><span class="nm"><b>${esc(racerName(rc.name))}</b><small>${stars(R.stars[l])}${acc?` <i class="acc">· ${esc(accName(acc,lg))}</i>`:''}<em data-c></em></small></span>`+
        `<span class="pay"><small>${multTxt(R.mult[l])}</small><b>🥇${fmt(payOf(R,l,1))}</b><em>🥈${fmt(payOf(R,l,2))} · 🥉${fmt(payOf(R,l,3))}</em><em>${esc(t.rank45(payOf(R,l,4),payOf(R,l,5)))}</em></span><span class="tick" data-k></span>`;
      row.querySelector('.sp').replaceWith(mini(R.theme,l,2));
      box.appendChild(row);
    });
  }
  const open=v==='bet'&&now()<R.lockAt,full=S.mine.length>=E.TICKETS,ok=S.me.eligible!==false;
  for(const b of box.querySelectorAll('.rc')){
    const l=+b.dataset.l,mine=S.mine.some(k=>k[0]===l),n=S.pools?.[l]||0;
    b.classList.toggle('mine',mine);b.disabled=!open||!ok||mine||full||!!S.pending;
    const c=b.querySelector('[data-c]'),txt=n?' · 👥'+fmt(n):'';if(c.textContent!==txt)c.textContent=txt;
    const k=b.querySelector('[data-k]'),kt=mine?t.ticketBadge:'';if(k.textContent!==kt)k.textContent=kt;
    b.setAttribute('aria-label',`${racerName(R.racers[l].name)}, ${multTxt(R.mult[l])}: 1st ${fmt(payOf(R,l,1))}, 2nd ${fmt(payOf(R,l,2))}, 3rd ${fmt(payOf(R,l,3))}${mine?' ('+t.ticketBadge+')':''}`);
  }
  const sk=S.me?.streak||0,head=document.querySelector('.bet-head');
  if(head&&ok)head.innerHTML=t.betHeadStreak(sk,E.streakBonus(sk+1));
  const sub=$('bet-sub');sub.className='bet-sub'+(open&&!full&&ok?'':' off');
  sub.textContent=!ok?(S.me.reason||t.viewOnly):v!=='bet'&&v!=='gate'?t.subLockedWait:!open?t.subLockedGo:full?t.subFull:t.subPick(E.TICKETS-S.mine.length,E.TICKETS);
}
function renderTickets(){
  const R=S.round,res=S.result&&view()==='result'?S.result.me:null,box=$('tickets'),t=T();
  let h='';
  for(let i=0;i<E.TICKETS;i++){
    const k=S.mine[i];
    if(!k||!R){h+=`<button type="button" class="tk" data-go="bet"><b>${esc(t.tkLabel(i+1))}</b><span>${esc(t.tkEmpty)}</span></button>`;continue;}
    const [l]=k,r=res?.tickets?.[i],cls=r?(r.win?' win':' lose'):'',real=S.result?S.result.order.indexOf(l)+1:0;
    h+=`<div class="tk on${cls}" style="--lc:${laneColor(l)}"><b>#${l+1} ${esc(racerName(R.racers[l].name))}</b><span>${r?(r.win?t.tkWin(MEDAL[real],real,r.coupon):real===6?t.tkAlmost(r.coupon):t.tkConsol(real,r.coupon)):`🥇${fmt(payOf(R,l,1))} · ${multTxt(R.mult[l])}`}</span></div>`;
  }
  box.innerHTML=h;
}
$('tickets').addEventListener('click',e=>{if(e.target.closest('[data-go]'))setTab('bet',true);});
$('camctl').addEventListener('click',e=>{const b=e.target.closest('[data-cm]');if(b)setCamMode(b.dataset.cm);});
$('trk-chips').addEventListener('click',e=>{const c=e.target.closest('.tc');if(!c)return;const l=+c.dataset.l;if(CAM.mode==='follow'&&CAM.follow===l)setCamMode('auto');else setCamMode('follow',l);});
let cheerBuilt='';
function renderCheers(){
  const R=S.round,box=$('cheers'),t=T();
  if(!R){box.innerHTML=`<div class="empty">${esc(t.noRound)}</div>`;cheerBuilt='';return;}
  const key=R.r+':'+R.openAt+':'+S.mine.length+':'+getLang(),mineL=new Set(S.mine.map(k=>k[0]));
  if(cheerBuilt!==key){
    cheerBuilt=key;box.innerHTML='';
    const order=[...R.racers.keys()].sort((a,b)=>(mineL.has(b)-mineL.has(a))||a-b);
    for(const l of order){
      const b=document.createElement('button');b.type='button';b.className='ch'+(mineL.has(l)?' mine':'');b.dataset.l=l;
      b.innerHTML=`<span class="no" style="background:${laneColor(l)}">${l+1}</span><span class="cnm">${mineL.has(l)?'⭐ ':''}${esc(racerName(R.racers[l].name))}<span class="bar"><i></i></span></span><span class="cn"></span>`;
      box.appendChild(b);
    }
  }
  const max=Math.max(1,...S.cheer);
  for(const b of box.querySelectorAll('.ch')){const l=+b.dataset.l;b.querySelector('i').style.width=Math.round(100*(S.cheer[l]||0)/max)+'%';b.querySelector('.cn').textContent='📣'+fmt(S.cheer[l]||0);}
}
function renderResult(){
  const v=view(),t=T();
  if(v==='final'&&S.final){
    const f=S.final,me=f.me;
    $('res-title').textContent=t.finalTitle;$('res-sub').textContent=t.finalSub(f.bettors);
    const nextTm=esc(raceStartLabel());
    $('podium').innerHTML=me?`<div class="mywin${me.coupon>0?' big':''}" style="flex:1">${me.coupon>0?`${me.king?t.youAreKing:''}${t.finalWin(me.coupon,me.wins,me.tickets)}${me.streakBonus?t.finalStreak(me.streak,me.streakBonus):''}${me.kingBonus?t.finalKingBon(me.kingBonus):''}${t.finalAutoNote}`:me.eligible===false?esc(t.finalIneligible):t.finalZero(nextTm)}</div>`:`<div class="mywin" style="flex:1">${t.finalSeeYou(nextTm)}</div>`;
    $('winners').innerHTML=`<div class="wl head"><span>${esc(t.tonightLb)}</span><span></span></div>`+(f.top.length?f.top.map((x,i)=>`<div class="wl"><span>${x.king?'👑':i+1+'.'} ${esc(x.name)}</span><b>${fmt(x.coupon)} <i class="cpi"></i></b></div>`).join(''):`<div class="wl"><span>${esc(t.noWinnersYet)}</span></div>`);
    return;
  }
  const m=S.result,R=S.round;
  if(!m||!R||v!=='result'){$('res-title').textContent=t.resTitle;$('res-sub').textContent='';$('podium').innerHTML='';$('winners').innerHTML=`<div class="empty">${esc(v==='race'?t.resWaitRace:t.resWaitAfter)}</div>`;return;}
  $('res-title').textContent=t.resRoundTitle(R.r+1);$('res-sub').textContent=t.resRoundSub(m.winners,m.bettors);
  const pod=$('podium');pod.innerHTML='';
  [1,0,2].forEach(k=>{const l=m.order[k];if(l==null)return;const d=document.createElement('div');d.className='pd p'+(k+1);d.appendChild(mini(R.theme,l,3));
    d.insertAdjacentHTML('beforeend',`<b>#${l+1} ${esc(racerName(R.racers[l].name))}</b><div class="st">${k+1}</div>`);pod.appendChild(d);});
  const me=m.me,mine=me?`<div class="mywin${me.coupon>0?' big':''}">${me.coupon>0&&me.wins===0?t.resConsol(me.coupon):me.coupon>0?`${t.resHit(me.wins,me.coupon)}${me.all3?t.resJackpot(me.jackpot||0):''}`:esc(t.resMiss)}</div>`:'';
  $('winners').innerHTML=mine+(m.top.length?`<div class="wl head"><span>${esc(t.bigWinners)}</span><span></span></div>`+m.top.map((x,i)=>`<div class="wl"><span>${i+1}. ${esc(x.name)}</span><b>+${fmt(x.coupon)} <i class="cpi"></i></b></div>`).join(''):'');
}
function onMyResult(m){
  const R=S.round,w=R?.racers[m.order[0]],t=T();
  if(m.me&&m.me.coupon>0){setTimeout(()=>{sfx('win');toast(m.me.all3?t.toastJackpot(m.me.coupon):t.toastWin(m.me.coupon));if(m.me.all3){flash();banner('JACKPOT!!','gold',`+${fmt(m.me.coupon)} Fruit`,3500);}},900);}
  if(w)sysChat(t.sysWin(R.r+1,m.order[0]+1,racerName(w.name)));
}

// ---------- chat ----------
function addChat(c){
  const log=$('chat-log'),d=document.createElement('div');d.className='cl';
  const hue=parseInt(c.k||'0',36)%360;
  d.innerHTML=`${c.king?'👑 ':''}<b style="color:hsl(${hue} 80% 72%)">${esc(c.n)}</b>: ${esc(c.x)}`;
  push(log,d);
  scene.chatBubble(c.x);
  if(!UI.wide&&!UI.raceDock&&UI.tab!=='chat'){UI.unread++;paintUnread();}
}
function sysChat(x){const d=document.createElement('div');d.className='cl sys';d.textContent=x;push($('chat-log'),d);}
function betChat(f){const R=S.round;if(!R)return;const d=document.createElement('div');d.className='cl bet';d.textContent=T().betFeed(f.n,f.l+1,racerName(R.racers[f.l]?.name||''));push($('chat-log'),d);}
function push(log,d){const stick=log.scrollTop+log.clientHeight>=log.scrollHeight-8;log.appendChild(d);while(log.children.length>60)log.firstChild.remove();if(stick)log.scrollTop=log.scrollHeight;}
$('chat-form').addEventListener('submit',e=>{e.preventDefault();const i=$('chat-x'),x=i.value.trim(),t=T();if(!x)return;if(S.me.eligible===false){toast(S.me.reason||t.viewOnly,true);return;}if(send({t:'chat',x}))i.value='';else toast(t.connLost,true);});

// ---------- thao tác ----------
$('emos').innerHTML=EMOS.map((e,i)=>`<button type="button" class="emo" data-e="${i}" aria-label="${e}">${e}</button>`).join('');
let emoAt=0;
$('emos').addEventListener('click',e=>{const b=e.target.closest('.emo');if(!b)return;const t=Date.now();if(t-emoAt<250)return;emoAt=t;const i=+b.dataset.e;scene.emojis(i,1);send({t:'emo',e:i});});
let cheerAt=0;
$('cheers').addEventListener('click',e=>{const b=e.target.closest('.ch');if(!b)return;const t=Date.now();if(t-cheerAt<200)return;cheerAt=t;const l=+b.dataset.l;scene.hearts(l,2);S.cheer[l]=(S.cheer[l]||0)+1;renderCheers();sfx('cheer');send({t:'cheer',lane:l});});
$('racers').addEventListener('click',e=>{const b=e.target.closest('.rc');if(!b||b.disabled)return;openSheet(+b.dataset.l);});
let sheetPick=null;
function openSheet(l){
  const R=S.round,t=T();sheetPick=[l];
  const box=$('sh-ticket');box.innerHTML='';box.appendChild(mini(R.theme,l,3));
  box.insertAdjacentHTML('beforeend',`<div><div>#${l+1} ${esc(racerName(R.racers[l].name))} <small style="color:#5a4a3a">${esc(t.multLabel(multTxt(R.mult[l])))}</small></div><div style="font-size:13px;color:#5a4a3a;line-height:1.5">🥇 <b>+${fmt(payOf(R,l,1))}</b> · 🥈 <b>+${fmt(payOf(R,l,2))}</b> · 🥉 <b>+${fmt(payOf(R,l,3))}</b> · ${esc(t.rank4Label)}: +${fmt(payOf(R,l,4))} · ${esc(t.rank5Label)}: +${fmt(payOf(R,l,5))} <i class="cpi"></i><br><small>${esc(t.rank610Label(E.CONSOLATION))}</small></div></div>`);
  $('sh-t').textContent=t.sheetTitle(S.mine.length+1,E.TICKETS);
  const shNote=document.querySelector('#sheet .sh-note');if(shNote)shNote.innerHTML=t.sheetNote;
  $('sheet').hidden=false;$('sh-ok').focus();
}
function closeSheet(){$('sheet').hidden=true;sheetPick=null;}
$('sh-no').onclick=closeSheet;
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet();});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sheet').hidden)closeSheet();});
$('sh-ok').onclick=()=>{
  if(!sheetPick)return;const [l]=sheetPick,R=S.round,t=T();closeSheet();
  if(!send({t:'bet',r:R.r,lane:l})){
    // HTTP dự phòng khi socket chập chờn
    S.pending=1;fetch('/api/race/bet',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({r:R.r,lane:l})})
      .then(r=>r.json()).then(j=>{S.pending=null;if(j.ok){S.mine=j.mine||S.mine;sfx('bet');}else toast(j.msg||t.betFail,true);renderBet();renderTickets();}).catch(()=>{S.pending=null;toast(t.netFlaky,true);renderBet();});
  }else{S.pending=1;setTimeout(()=>{if(S.pending){S.pending=null;renderBet();}},4000);}
  renderBet();
};
$('b-sound').onclick=()=>{S.sound=!S.sound;$('b-sound').textContent=S.sound?'🔊':'🔇';try{localStorage.setItem('race-sound',S.sound?'1':'0');}catch{}musicFor(view());};
const paintMusic=()=>{$('b-music').textContent=musicOn?'🎵':'🔕';$('b-music').setAttribute('aria-pressed',musicOn);};paintMusic();
$('b-music').onclick=()=>{musicOn=!musicOn;try{localStorage.setItem('race-music',musicOn?'1':'0');}catch{}paintMusic();if(!musicOn)MUSIC.stop();musicFor(view());toast(musicOn?T().musicOnToast:T().musicOffToast);};
try{if(localStorage.getItem('race-sound')==='0'){S.sound=false;$('b-sound').textContent='🔇';}}catch{}
$('b-min').onclick=()=>{try{if(parent!==window)parent.postMessage({raceEvent:'minimize'},location.origin);else toast('Minimize');}catch{}};

let toastT=null;
function toast(x,bad){const t=$('toast');t.textContent=x;t.classList.toggle('bad',!!bad);t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2600);}
let bannerT=null;
function banner(txt,cls='',small='',ms=1400){const b=$('banner');b.className='banner '+cls;b.innerHTML=esc(txt)+(small?`<small>${esc(small)}</small>`:'');b.hidden=false;b.style.animation='none';void b.offsetWidth;b.style.animation='';clearTimeout(bannerT);bannerT=setTimeout(()=>b.hidden=true,ms);}
function flash(){if(REDUCED)return;const f=$('flash');f.hidden=false;f.style.animation='none';void f.offsetWidth;f.style.animation='';setTimeout(()=>f.hidden=true,520);}

// ---------- cảnh đua (Canvas): đường đua biến ảo, camera bám người dẫn đầu ----------
const cv=$('cv'),g=cv.getContext('2d');
const scene={
  R:null,X:null,course:null,theme:'vit',S:2,W:240,H:150,cam:{x:-120,y:-90},parts:[],hype:0,confetti:null,
  last:{leader:-1,sec:-1,said:new Set(),finish:new Set(),go:false,count:-1,sprint:false},
  reset(R){
    this.R=R;this.X=null;this.theme=R.theme;this.parts=[];this.confetti=null;this.fd=undefined;this.mode='';
    this.course=C.buildCourse(R.theme,R.course??(R.openAt|0),Math.max(10,Math.round((R.raceMs||300000)/10000)));
    this.last={leader:-1,sec:-1,said:new Set(),finish:new Set(),go:false,count:-1,sprint:false};
  },
  load(m){this.X=m.script;},
  result(){},
  hearts(l,n){if(!this.R||REDUCED)return;for(let i=0;i<n;i++)this.parts.push({k:'heart',lane:l,dx:Math.random()*10-5,vy:-14-Math.random()*10,life:1.4,age:-i*0.12});if(this.parts.length>220)this.parts.splice(0,this.parts.length-220);},
  emojis(i,n){if(REDUCED)return;for(let k=0;k<n;k++)this.parts.push({k:'emo',e:EMOS[i],x:this.W*(0.12+Math.random()*0.6),y:this.H-14,vy:-22-Math.random()*16,vx:(Math.random()-0.5)*8,life:2,age:-k*0.1});if(this.parts.length>220)this.parts.splice(0,this.parts.length-220);},
  chatBubble(x){if(REDUCED||!x||UI.raceDock||this.parts.filter(q=>q.k==='chat').length>=3)return;this.parts.push({k:'chat',x0:this.W+4,y:22+Math.random()*30,txt:x.slice(0,28),vx:-38,life:9,age:0});},
};
function resize(){
  const r=cv.getBoundingClientRect(),dpr=Math.min(3,window.devicePixelRatio||1),pw=Math.max(1,Math.round(r.width*dpr)),ph=Math.max(1,Math.round(r.height*dpr));
  if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}
  // tỉ lệ nguyên: cảnh cao ~125 điểm ảnh logic (con vật to, rõ hơn), rộng tối thiểu ~170
  const s=Math.max(1,Math.min(Math.round(ph/125),Math.floor(pw/170)));scene.S=s;scene.W=Math.floor(pw/s);scene.H=Math.floor(ph/s);
}
new ResizeObserver(resize).observe(cv);resize();

const SEC_SAY_I18N={
 vi:{
  climb:['Vào khúc cua tay áo! Leo núi dốc đứng!','Cua gắt!! Cả đàn dồn cục ở khúc cua!'],loop:['VÒNG XOẮN TỬ THẦN!! Chạy lộn ngược luôn!','Lộn một vòng 360 độ, chóng mặt chưa!'],
  tunnel:['Chui vào đường hầm tối om… ai còn thấy đường không?'],water:['Nhảy ùm xuống sông! {a} mà cũng biết bơi?!','Bơi! Bơi! Bơi!!'],
  dive:['LẶN XUỐNG ĐÁY BIỂN!! Cá mập đâu rồi?','Xuống biển sâu, có cả rương kho báu kìa!'],sky:['Bóng bay kéo cả đàn lên TRỜI!!','{A} bay lên mây, chuyện lạ có thật!'],
  rocket:['PHÓNG TÊN LỬA!! 3…2…1… lên vũ trụ!!'],space:['Đang ở ngoài VŨ TRỤ! Không trọng lực, bay lơ lửng!'],glide:['Bung dù!! Hạ cánh xuống đường đua!'],
  air:['Bay qua hố tử thần!! Đừng nhìn xuống!'],slide:['Cầu trượt băng! Trượt vèo vèo!'],ramp:['Lên dốc phóng!!'],finish:['Vào đoạn về đích!! Khán giả đứng hết dậy rồi!'],
 },
 en:{
  climb:['Hairpin turn! Climbing a steep cliff!','Sharp turn!! The whole pack is bunched up!'],loop:['LOOP OF DOOM!! Running upside down!','Full 360 loop — talk about dizzy!'],
  tunnel:['Into the dark tunnel… who’s coming out first?'],water:['Splash into the river! Since when can {a} swim?!','Swim! Swim! Swim!!'],
  dive:['DEEP SEA DIVE!! Watch out for sharks!','Under the sea, right past a treasure chest!'],sky:['Balloons lifting the whole pack into the SKY!!','{A} flying in the clouds — unreal!'],
  rocket:['ROCKET BLAST!! 3… 2… 1… to outer space!!'],space:['OUTER SPACE! Zero gravity floating!'],glide:['Parachutes open!! Gliding back to the track!'],
  air:['Leaping across the abyss!! Don’t look down!'],slide:['Icy slide! Slipping and sliding fast!'],ramp:['Hitting the launch ramp!!'],finish:['Home stretch!! The crowd is on their feet!'],
 },
 id:{
  climb:['Masuk tikungan tajam! Nanjak tebing curam!','Tikungan ekstrem!! Semua numpuk di belokan!'],loop:['PUTARAN MAUT!! Lari terbalik 360 derajat!','Muter 360 derajat, bikin pusing!'],
  tunnel:['Masuk terowongan gelap… siapa yang bakal memimpin?'],water:['Nyebur ke sungai! {A} ternyata jago renang?!','Berenang! Ayo berenang!!'],
  dive:['MENYELAM KE DASAR LAUT!! Awas ada hiu!','Menyelam ke laut dalam, ada peti harta karun!'],sky:['Balon udara mengangkat semuanya ke LANGIT!!','{A} terbang ke awan, ajaib banget!'],
  rocket:['MELUNCUR DENGAN ROKET!! 3… 2… 1… ke luar angkasa!!'],space:['Di LUAR ANGKASA! Melayang tanpa gravitasi!'],glide:['Buka parasut!! Mendarat kembali ke lintasan!'],
  air:['Melompati jurang maut!! Jangan lihat ke bawah!'],slide:['Seluncuran es! Meluncur kencang!'],ramp:['Naik tanjakan peluncur!!'],finish:['Lintasan lurus terakhir!! Penonton berdiri semua!'],
 },
};
const COMM_I18N={
 vi:{
  lan:['{n} lặn xuống tìm… không biết tìm gì!','{n} chơi trò trốn tìm!'],banhmi:['{n} quay xe vì một mẩu bánh mì!!','Ai ném bánh mì vậy? {n} dừng lại ăn luôn!'],quac:['{n} QUẠC một tiếng rồi lao vút như tên lửa!'],
  bong:['Ai đó ném bóng! {n} quên luôn cuộc đua!'],ngui:['{n} dừng lại… ngửi hoa. Rất tình cảm!'],vaydui:['{n} vẫy đuôi tăng tốc kinh hoàng!'],
  co:['{n} thấy cỏ non… và dừng lại ăn trưa!'],hi:['{n} chồm lên HÍ một tiếng thật ngầu!'],phi:['{n} phi nước đại, bụi mù trời!'],
  gam:['{n} đứng nhai cỏ giữa đường đua 😑'],mooo:['{n} cất tiếng MOOO vang cả ruộng!'],hoang:['{n} nhìn thấy khăn đỏ, lao như xe tải!!'],
  bun:['{n} nhảy ùm vào vũng bùn tắm mát!'],dua:['{n} ngửi thấy mùi dưa hấu… mất tập trung!'],
  trung:['{n} dừng lại… đẻ một quả trứng?! Giữa cuộc đua!'],thoc:['{n} mổ thóc cốc cốc, quên cả về đích!'],bay:['{n} vỗ cánh BAY lên! Gà mà biết bay!'],
  ngu:['{n} ngủ gật giữa đường… Zzz'],lat:['{n} bị lật ngửa! Ai giúp với!'],truot:['{n} trượt mai vèo vèo như ván trượt!'],
  buom:['{n} đuổi theo con bướm… sai hướng rồi!'],phong:['{n} PHÓNG như mèo thấy dưa chuột!'],
  ruoi:['{n} thè lưỡi bắt ruồi, chụp được rồi!'],te:['{n} trượt chân TÉ ÙM!'],nhay:['{n} NHẢY CÓC một phát thật xa!'],
  kep:['{n} quay sang kẹp càng nhau, đánh nhau rồi!'],chui:['{n} chui xuống trốn… trốn nợ à?'],ngang:['{n} bò ngang tốc độ ánh sáng!'],
 },
 en:{
  lan:['{n} dives underwater looking for snacks!','{n} is playing hide and seek!'],banhmi:['{n} stops for a piece of bread!!','Who tossed bread?! {n} stopped to eat!'],quac:['{n} lets out a mighty QUACK and rockets ahead!'],
  bong:['Someone threw a ball! {n} forgot all about the race!'],ngui:['{n} stops to smell the flowers!'],vaydui:['{n} wags its tail into turbo speed!'],
  co:['{n} spots fresh grass… and stops for lunch!'],hi:['{n} rears up with a majestic NEIGH!'],phi:['{n} goes full gallop in a cloud of dust!'],
  gam:['{n} is calmly chewing grass mid-track 😑'],mooo:['{n} lets out a booming MOOO!'],hoang:['{n} sees a red cape and charges like a truck!!'],
  bun:['{n} cannonballs into a mud puddle!'],dua:['{n} smells watermelon and loses focus!'],
  trung:['{n} stops… to lay an egg mid-race?!'],thoc:['{n} is pecking grain, totally distracted!'],bay:['{n} flaps and FLIES ahead!'],
  ngu:['{n} dozes off mid-track… Zzz'],lat:['{n} flipped upside down! Help!'],truot:['{n} surfs on its shell like a skateboard!'],
  buom:['{n} is chasing a butterfly… wrong way!'],phong:['{n} ZOOMS like a cat seeing a cucumber!'],
  ruoi:['{n} zaps a fly with its tongue!'],te:['{n} slips and SPLASHES!'],nhay:['{n} pulls off a massive SUPER HOP!'],
  kep:['{n} starts a claw-pinching brawl!'],chui:['{n} burrows into the sand to hide!'],ngang:['{n} sidesteps at lightning speed!'],
 },
 id:{
  lan:['{n} menyelam entah cari apa!','{n} malah main petak umpet!'],banhmi:['{n} putar balik demi sepotong roti!!','Siapa lempar roti?! {n} berhenti makan dulu!'],quac:['{n} teriak KWEK lalu melesat bak roket!'],
  bong:['Ada yang lempar bola! {n} lupa lagi balapan!'],ngui:['{n} berhenti… mencium bunga. Santai banget!'],vaydui:['{n} goyang ekor sambil ngebut kencang!'],
  co:['{n} lihat rumput segar… malah makan siang!'],hi:['{n} meringkik gagah sekali!'],phi:['{n} berlari kencang sampai berdebu!'],
  gam:['{n} santai ngunyah rumput di tengah jalan 😑'],mooo:['{n} melenguh MOOO keras banget!'],hoang:['{n} lihat kain merah, seruduk kayak truk!!'],
  bun:['{n} nyebur mandi lumpur dulu!'],dua:['{n} mencium bau semangka… langsung gagal fokus!'],
  trung:['{n} berhenti… bertelur di tengah balapan?!'],thoc:['{n} sibuk matuk gabah, lupa garis finis!'],bay:['{n} kepakkan sayap dan TERBANG!'],
  ngu:['{n} ketiduran di tengah jalan… Zzz'],lat:['{n} terbalik! Tolongin dong!'],truot:['{n} meluncur pakai tempurung kayak skateboard!'],
  buom:['{n} malah mengejar kupu-kupu!'],phong:['{n} NGEBUT kayak kucing kaget!'],
  ruoi:['{n} menangkap lalat pakai lidahnya!'],te:['{n} terpeleset dan JATUH!'],nhay:['{n} melakukan LOMPATAN KODOK super jauh!'],
  kep:['{n} malah adu capit di lintasan!'],chui:['{n} ngumpet di dalam pasir!'],ngang:['{n} jalan miring secepat kilat!'],
 },
};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const EVT_I18N={
 vi:{
  set:['⚡ SÉT ĐÁNH!','Sét đánh trúng {list}!! Cháy khét lẹt, đứng hình luôn!'],chuoi:['🍌 VỎ CHUỐI!','{list} giẫm vỏ chuối, trượt té lăn quay!!'],
  ho:['🕳️ SỤP Ổ GÀ!','{list} sụp ổ gà!! Đang dẫn đầu mà!!'],gio:['🌪️ GIÓ LỐC!','Gió lốc thổi bay đám phía sau lên top!! Đảo lộn hết!'],
  tat:['🌀 ĐƯỜNG TẮT!','{list} tìm ra đường tắt bí mật!! Gian lận à?!'],nam:['🍄 NẤM THẦN KỲ!','{list} ăn nấm, to gấp đôi và phóng như bay!'],
  ong:['🐝 BẦY ONG!','Bầy ong rượt {list} chạy trối chết!!'],
 },
 en:{
  set:['⚡ LIGHTNING STRIKE!','Lightning zaps {list}!! Frozen in place!'],chuoi:['🍌 BANANA PEEL!','{list} slipped on a banana peel and spun out!!'],
  ho:['🕳️ POTHOLE TRAP!','{list} fell into a pothole right from the lead!!'],gio:['🌪️ TAILWIND GUST!','A whirlwind blows the back pack to the front!! Total chaos!'],
  tat:['🌀 SECRET SHORTCUT!','{list} found a secret portal shortcut!! Is that legal?!'],nam:['🍄 MAGIC MUSHROOM!','{list} ate a giant mushroom and is charging ahead!'],
  ong:['🐝 BEE SWARM!','An angry bee swarm chases {list} at top speed!!'],
 },
 id:{
  set:['⚡ SAMBARAN PETIR!','Petir menyambar {list}!! Gosong dan terpaku!'],chuoi:['🍌 KULIT PISANG!','{list} terpeleset kulit pisang sampai terguling!!'],
  ho:['🕳️ JATUH KE LUBANG!','{list} nyungsep ke lubang jalan!! Padahal lagi memimpin!!'],gio:['🌪️ ANGIN PUTING BELIUNG!','Angin kencang mendorong barisan belakang ke depan!! Kacau balau!'],
  tat:['🌀 JALAN PINTAS!','{list} menemukan jalan pintas rahasia!! Curang nih?!'],nam:['🍄 JAMUR AJAIB!','{list} makan jamur ajaib, jadi raksasa dan ngebut!'],
  ong:['🐝 SERANGAN LEBAH!','Kawanan lebah mengejar {list} sampai lari terbirit-birit!!'],
 },
};
const CAY_I18N={
 vi:['VÉ CỦA BẠN BAY MÀU!! Cay chưa?!','Trời ơi vé của bạn!! Dẫn đầu cả trận mà!!','Hết cứu! Vé của bạn dính đòn rồi 😭','Ối giời ơi… sát đích rồi mà!!'],
 en:['YOUR PICK JUST GOT WRECKED!! Ouch!','Oh no, your pick!! They were leading the whole way!!','Disaster! Your pick took a direct hit 😭','Nooo… right before the finish line!!'],
 id:['TIKETMU KENA MENTAL!! Sakit banget!','Aduh jagoanmu!! Padahal tadi memimpin!!','Gawat! Jagoanmu kena jebakan 😭','Ya ampun… padahal sudah dekat finis!!'],
};
let commQ=[],commAt=0,commHotT=null;
function say(x,hot=false,force=false){if(force){commQ=[];commAt=0;}commQ.push({x,hot});}
function commTick(t){
  if(!commQ.length||t-commAt<(commQ[0].hot?900:1700))return;
  const c=commQ.shift();commAt=t;if(commQ.length>3)commQ.splice(0,commQ.length-2);
  $('comm-t').textContent=c.x;const box=$('comm');box.classList.toggle('hot',c.hot);if(c.hot){clearTimeout(commHotT);commHotT=setTimeout(()=>box.classList.remove('hot'),1800);}
}

const SNAP=Math.PI/4,snap=a=>Math.round(a/SNAP)*SNAP;
const normA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
let lastT=performance.now(),lastD=null;
function worldPos(Cc,d){
  if(d>=0)return C.pointAt(Cc,d);
  const p0=Cc.pts[0];return {x:p0.x+d,y:p0.y,a:0,kind:'start',d};
}
function frame(ts){
  requestAnimationFrame(frame);
  const dt=Math.min(0.1,(ts-lastT)/1000);lastT=ts;const tsec=ts/1000;
  clock();commTick(ts);
  if(document.hidden)return;
  drawScene(dt,tsec);
}
function drawScene(dt,tsec){
  const sc=scene,{S:k,W,H}=sc;g.setTransform(k,0,0,k,0,0);g.imageSmoothingEnabled=false;
  const R=S.round,v=view(),theme=R?R.theme:(S.themes[0]?.id||'vit'),lg=getLang(),tTxt=T();
  if(!sc.course||(R&&sc.R!==R))sc.reset(R||{theme,course:7,openAt:0});
  const Cc=sc.course,n=R?R.racers.length:E.LANES,t=now();
  // tiến độ từng tay đua
  let tau=-1,ps=Array(n).fill(0);
  if(R&&sc.X&&S.race){tau=(t-S.race.goAt)/S.race.raceMs;ps=sc.X.lanes.map(kn=>E.posAtSmooth(kn,tau));}
  const racing=v==='race'||(v==='result'&&tau>=0);
  const rs=ps.map((p,l)=>{
    // trước xuất phát: xếp lưới sau vạch (3 hàng); khi đua: theo kịch bản + lệch ngang tự do
    const fin=sc.X?.fin?.[l]??1,d=racing?(p>=1?Cc.len+Math.min(80,Math.max(0,tau-fin)*Cc.len*0.25)+(l%3)*6:p*Cc.len):-(l%4)*13-6,q=worldPos(Cc,d),lat=racing?C.lateral(l,d,tsec,Cc.seed)*C.HW*0.9:((Math.floor(l/4)/Math.max(1,Math.ceil(n/4)-1))*2-1)*C.HW*0.85;
    return {l,p,d,q,x:q.x-Math.sin(q.a)*lat,y:q.y+Math.cos(q.a)*lat,mode:racing?C.modeAt(q):'run'};
  });
  // ---------- CAMERA ĐẠO DIỄN: tự zoom theo nhóm, tự cắt cảnh theo sự kiện, lò xo mượt; người xem chọn chế độ ----------
  const order=[...rs].sort((a,b)=>b.p-a.p);
  const tgt=cameraTarget(R,v,rs,order,Cc,t,tau,tsec,W,H);
  // đoán trước: cộng vận tốc đích (làm mượt) × độ trễ của lò xo → camera đi KỊP đàn đua, không tụt phía sau
  const tv=sc.tv||(sc.tv={x:0,y:0,px:tgt.x,py:tgt.y});
  if(dt>0){const jx=tgt.x-tv.px,jy=tgt.y-tv.py,jump=Math.hypot(jx,jy)>25;   // đích nhảy (đổi nhóm) ≠ chuyển động: không đoán trước
    if(jump){tv.x*=0.5;tv.y*=0.5;}else{const a=Math.min(1,dt*2.5);tv.x+=(jx/dt-tv.x)*a;tv.y+=(jy/dt-tv.y)*a;}
    const vm=Math.hypot(tv.x,tv.y),vcap=220;if(vm>vcap){tv.x*=vcap/vm;tv.y*=vcap/vm;}}
  tv.px=tgt.x;tv.py=tgt.y;
  const OM=3.2,px=tgt.x+tv.x*(2/OM)*0.9,py=tgt.y+tv.y*(2/OM)*0.9;
  const cs=sc.cs||(sc.cs={x:px,y:py,vx:0,vy:0,E:k,want:k,wantAt:0});
  // zoom theo BẬC điểm ảnh nguyên (giữ nét pixel), đổi sau khi ổn định 1,2s
  // trễ đổi zoom: chỉ đổi khi lệch rõ (>0,7 bậc) và giữ ổn định 2s
  const zc=k*tgt.z,lo=Math.max(2,k-1),hi=k+1;let wantE=cs.E;if(Math.abs(zc-cs.E)>0.7)wantE=Math.max(lo,Math.min(hi,Math.round(zc)));
  if(wantE!==cs.want){cs.want=wantE;cs.wantAt=tsec;}
  let cut=!!tgt.snap;
  if(cs.E!==cs.want&&tsec-cs.wantAt>2){cs.E=cs.want;}
  // đổi bậc zoom: tween ~0,3s (chỉ lúc chuyển mới có tỉ lệ lẻ), xong về đúng bậc nguyên → hình nét
  cs.Es=cs.Es??cs.E;cs.Es+=(cs.E-cs.Es)*Math.min(1,dt*9);if(Math.abs(cs.E-cs.Es)<0.02)cs.Es=cs.E;
  const Ec=cs.Es,Wv=cv.width/Ec,Hv=cv.height/Ec;sc.vw=Wv;sc.vh=Hv;sc.E=Ec;
  if(Math.hypot(px-cs.x,py-cs.y)>Wv*1.6)cut=true;                       // quá xa: CẮT CẢNH (tối nhanh) thay vì lia chóng mặt
  if(cut){cs.x=px;cs.y=py;cs.vx=cs.vy=0;if(!tgt.snap||sc.fade===undefined)sc.fade=1;}
  else{const h2=Math.min(dt,0.05),n2=Math.ceil(dt/h2);for(let it=0;it<n2;it++){const ax=OM*OM*(px-cs.x)-2*OM*cs.vx,ay=OM*OM*0.8*(py-cs.y)-2*OM*0.9*cs.vy;cs.vx+=ax*h2;cs.vy+=ay*h2;cs.x+=cs.vx*h2;cs.y+=cs.vy*h2;}}
  const cam={x:Math.round((cs.x-Wv*0.5)*Ec)/Ec,y:Math.round((cs.y-Hv*0.56)*Ec)/Ec};
  g.setTransform(Ec,0,0,Ec,0,0);
  MUSIC.setHype(racing?(order[0].p-0.65)/0.3:0);MUSIC.setHurry(v==='bet'&&R&&R.lockAt-t<15000);
  sc.hype+=((racing?0.35+0.65*Math.max(0,Math.min(1,(order[0].p-0.6)/0.35)):v==='result'?0.8:0.1)-sc.hype)*Math.min(1,dt*2);
  Wd.drawBackground(g,cam,Math.ceil(Wv)+1,Math.ceil(Hv)+1,tsec,theme);
  Wd.drawCourse(g,Cc,cam,Math.ceil(Wv)+1,Math.ceil(Hv)+1,tsec,theme,sc.hype);
  // tay đua (xa trước, gần sau theo y)
  const X=sc.X,active=[];
  if(X&&tau>=0)for(const gg of X.gags)if(tau>=gg.t0&&tau<gg.t1)active[gg.lane]=gg;
  const mineL=new Set(S.mine.map(x=>x[0])),mut=[];
  if(X?.ev&&tau>=0)for(const e of X.ev){
    if(tau>=e.t0&&tau<e.t1+0.004)for(const l of e.lanes)mut[l]=e;
    if(tau>=e.t0&&!sc.last.said.has(e)){sc.last.said.add(e);if(tau-e.t0<0.02)announce(e,R,mineL);}
  }
  const draw=[...rs].sort((a,b)=>a.y-b.y);
  FRAME_DT=dt;const leadL=racing&&order[0]&&order[0].p<1?order[0].l:-1;
  for(const r of draw)drawRacer(r,cam,theme,active[r.l],mineL.has(r.l),tsec,tau,v,Wv,mut[r.l],r.l===leadL);
  // sét: tia chớp từ trời xuống trong ~1,5s đầu
  for(const r of rs){const e=mut[r.l];if(e?.id==='set'&&(tau-e.t0)*(S.race?.raceMs||180000)<1500){let x=r.x-cam.x,y=0;g.fillStyle='#fff6a0';const ty2=r.y-cam.y-10;while(y<ty2){const nx=x+(Math.random()<0.5?-3:3);g.fillRect(Math.round(Math.min(x,nx)),Math.round(y),3,7);x=nx;y+=6;}}}
  {const cand=draw.filter(r=>{const gag=active[r.l];return gag&&(gag.kind==='stall'||(tau-gag.t0)<0.006)&&r.x>cam.x&&r.x<cam.x+Wv;})
    .sort((a,b)=>((b.l===leadL)*3+mineL.has(b.l)*2)-((a.l===leadL)*3+mineL.has(a.l)*2)).slice(0,3);
   for(const r of cand)bubble(A.gagText(theme,active[r.l].id,lg),r.x-cam.x,r.y-cam.y-30,Wv);}
  if(v==='bet'&&R){const l=Math.floor(tsec/1.6)%n,r=rs[l];bubble(racerName(R.racers[l].name)+(R.stars[l]>=5?' ⭐':''),r.x-cam.x,r.y-cam.y-28,Wv);}
  const commMap=COMM_I18N[lg]||COMM_I18N.vi;
  if(R&&X&&tau>=0)for(const r of rs){const gag=active[r.l];if(gag&&!sc.last.said.has(gag)&&(r.l===order[0].l||mineL.has(r.l)||Math.random()<0.25)){sc.last.said.add(gag);sfx('gag');if(r.l===order[0].l||mineL.has(r.l))directorCut([r.l],2.2,mineL.has(r.l)?1:0);say(pick(commMap[gag.id]||['{n}!']).replace('{n}',`#${r.l+1} ${racerName(R.racers[r.l].name)}`),gag.kind==='boost');}}
  if(R&&racing)commentary(R,rs,order,tau);
  // hạt
  for(let i=sc.parts.length-1;i>=0;i--){
    const q=sc.parts[i];q.age+=dt;if(q.age<0)continue;if(q.age>q.life){sc.parts.splice(i,1);continue;}
    if(q.k==='dust'){const k=q.age/q.life,x=Math.round(q.x-cam.x),y=Math.round(q.y-cam.y-k*3),rr=1+Math.round(k*2.5);g.globalAlpha=0.6*(1-k);g.fillStyle=q.kind==='slide'?'#ffffff':q.kind==='climb'?'#cfc2b0':'#e9d7b0';g.fillRect(x-rr,y-rr+1,rr*2,rr);g.fillRect(x-rr+1,y-rr,rr*2-2,rr*2);g.globalAlpha=1;continue;}
    if(q.k==='drop'){const x=Math.round(q.x-cam.x+q.vx*q.age),y=Math.round(q.y-cam.y+q.vy*q.age+40*q.age*q.age);g.fillStyle=q.c||'#e6f8ff';g.fillRect(x,y,1,2);continue;}
    if(q.k==='heart'){const r=rs[q.lane];if(!r)continue;const x=Math.round(r.x-cam.x+q.dx-3),y=Math.round(r.y-cam.y-16+q.vy*q.age);g.fillStyle='#ff4f7b';g.fillRect(x,y,2,2);g.fillRect(x+3,y,2,2);g.fillRect(x,y+1,5,2);g.fillRect(x+1,y+3,3,1);g.fillRect(x+2,y+4,1,1);}
    else if(q.k==='emo'||q.k==='chat')continue;
    if(false){g.globalAlpha=Math.max(0,1-q.age/q.life);g.font='9px sans-serif';g.textAlign='center';g.fillText(q.e,q.x+q.vx*q.age,q.y+q.vy*q.age);g.globalAlpha=1;}
    else if(q.k==='chat'){const x=q.x0+q.vx*q.age;g.font='bold 6px sans-serif';g.textAlign='left';g.fillStyle='rgba(0,0,0,.55)';g.fillText(q.txt,x+0.5,q.y+0.5);g.fillStyle='#fff';g.fillText(q.txt,x,q.y);if(x<-200)q.age=q.life;}
  }
  // lớp màn hình (không zoom): emoji, chữ chat bay, hoa giấy
  g.setTransform(k,0,0,k,0,0);
  if(sc.fade>0){g.fillStyle=`rgba(10,6,16,${Math.min(1,sc.fade).toFixed(3)})`;g.fillRect(0,0,W+1,H+1);sc.fade=Math.max(0,sc.fade-dt*4);}
  for(const q of sc.parts){if(q.age<0)continue;
    if(q.k==='emo'){g.globalAlpha=Math.max(0,1-q.age/q.life);g.font='9px sans-serif';g.textAlign='center';g.fillText(q.e,q.x+q.vx*q.age,q.y+q.vy*q.age);g.globalAlpha=1;}
    else if(q.k==='chat'){const x=q.x0+q.vx*q.age;g.font='bold 6px sans-serif';g.textAlign='left';g.fillStyle='rgba(0,0,0,.55)';g.fillText(q.txt,x+0.5,q.y+0.5);g.fillStyle='#fff';g.fillText(q.txt,x,q.y);if(x<-200)q.age=q.life;}}
  if(sc.confetti){for(const c of sc.confetti){c.x+=c.vx*dt;c.y+=c.vy*dt;c.vx*=0.99;if(c.y>H)c.y=-4;g.fillStyle=c.c;g.fillRect(Math.round(c.x),Math.round(c.y),c.s,c.s+((tsec*8+c.x)|0)%2);}}
  trackStrip(R,rs,order,Cc,v,mineL,tsec);
  if(R&&v==='gate'){const left=Math.ceil((R.goAt-t)/1000);if(left!==sc.last.count&&left<=3&&left>=1){sc.last.count=left;banner(String(left),'gold','',800);sfx('tick');}}
  if(R&&v==='race'&&!sc.last.go){sc.last.go=true;if(tau<0.02){banner(tTxt.goBanner,'red','',900);sfx('go');say(tTxt.goSay(n),true,true);}}
  ranks(R,rs,order,v);
  sc.prevD=rs.map(r=>r.d);
}
function announce(e,R,mineL){
  const lg=getLang(),t=T(),evtMap=EVT_I18N[lg]||EVT_I18N.vi,cayList=CAY_I18N[lg]||CAY_I18N.vi;
  directorCut(e.lanes.slice(0,3),2.8,e.kind==='stall'?2:1);
  const names=e.lanes.slice(0,3).map(l=>`#${l+1} ${racerName(R.racers[l].name)}`).join(', ')+(e.lanes.length>3?t.andMore(e.lanes.length-3):'');
  const [title,line]=evtMap[e.id]||['!','{list}'];
  banner(title,e.kind==='stall'?'red':'gold',e.lanes.length<=2?names:t.racersCount(e.lanes.length),1800);
  if(e.id==='set')flash();
  if(musicOn&&S.sound&&isAudioAllowed())MUSIC.sting(e.kind==='stall'?'stall':'boost');else sfx(e.kind==='stall'?'lock':'go');
  const hitMine=e.lanes.some(l=>mineL.has(l));
  say(line.replace('{list}',names),true,true);
  if(hitMine)say(e.kind==='stall'?pick(cayList):t.buffMine,true);
}
// ---------- camera đạo diễn ----------
const CAM={mode:'auto',follow:-1,cut:null,cutUntil:0,lockUntil:0};
function directorCut(lanes,sec,prio=0){
  const tn=performance.now()/1000;if(CAM.mode!=='auto')return;
  if(CAM.cut&&tn<CAM.cutUntil&&prio<=(CAM.cut.prio||0))return;   // đang cắt cảnh quan trọng hơn
  if(tn<CAM.lockUntil&&prio<2)return;                              // vừa cắt xong: giữ ít nhất 1,2s
  CAM.cut={lanes,prio};CAM.cutUntil=tn+sec+0.8;CAM.lockUntil=tn+sec+3.5;
}
function setCamMode(m,lane){CAM.mode=m;CAM.follow=lane??-1;CAM.cut=null;
  for(const b of document.querySelectorAll('#camctl [data-cm]'))b.classList.toggle('on',b.dataset.cm===m);
  const R=S.round,t=T();toast(m==='follow'&&R?t.camFollow(lane,racerName(R.racers[lane]?.name||'')):{auto:t.camAuto,lead:t.camLead,mine:t.camMine,all:t.camAll}[m]||'');}
/** Đích camera: tâm (x,y) thế giới + zoom z. Khung theo NHÓM tay đua đáng xem, chừa khoảng trống phía trước. */
function cameraTarget(R,v,rs,order,Cc,t,tau,tsec,W,H){
  const sc=scene,end=Cc.pts[Cc.pts.length-1],start=Cc.pts[0];
  if(!R)return {x:start.x+40,y:start.y-10,z:0.95};
  if(v==='bet'){
    const span=Math.max(1,R.lockAt-6000-R.openAt),tour=Math.min(span*0.75,70000),u=(t-R.openAt)/tour;
    if(u<1&&u>0){const q=C.pointAt(Cc,u*Cc.len),q2=C.pointAt(Cc,Math.min(Cc.len,u*Cc.len+120));const snap=sc.camPhase!=='tour';sc.camPhase='tour';return {x:(q.x+q2.x)/2,y:(q.y+q2.y)/2,z:0.8,w:2.4,snap};}
  }
  const racing=v==='race'||(v==='result'&&tau>=0);
  if(!racing){const snap=sc.camPhase!=='start';sc.camPhase='start';return {x:start.x-10,y:start.y-6,z:1.1,snap};}
  sc.camPhase='race';
  const run=order.filter(r=>r.p<1),done=order.length-run.length,mine=new Set(S.mine.map(x=>x[0])),tn=performance.now()/1000;
  if(!run.length||(done>=3&&CAM.mode==='auto'))return {x:end.x+20,y:end.y-8,z:1.05};
  let group;
  const near=(a,dist)=>run.filter(r=>Math.abs(r.d-a.d)<=dist);
  if(CAM.mode==='follow'&&rs[CAM.follow])group=[rs[CAM.follow],...near(rs[CAM.follow],50).filter(r=>r.l!==CAM.follow).slice(0,2)];
  else if(CAM.mode==='lead')group=[run[0],...near(run[0],60).filter(r=>r!==run[0]).slice(0,1)];
  else if(CAM.mode==='mine'&&run.some(r=>mine.has(r.l))){const m=run.filter(r=>mine.has(r.l));group=near(m[0],140).slice(0,5);if(!group.includes(m[0]))group.push(m[0]);}
  else if(CAM.mode==='all')group=run.slice();
  else{
    // tự động: đang cắt cảnh sự kiện → các con trong cảnh; không thì nhóm tranh ngôi đầu (≤5 con trong ~4% quãng đua)
    let cutL=CAM.cut&&tn<CAM.cutUntil?CAM.cut.lanes.map(l=>rs[l]).filter(r=>r&&r.p<1):[];
    // sự kiện ở xa (ngoài ~1,3 khung) không cắt cảnh (đã có banner + bình luận; muốn xem vé mình thì bấm ⭐) — trừ khi dính con dẫn đầu
    if(cutL.length&&sc.cs){const vw=sc.vw||W,far=cutL.every(r=>Math.hypot(r.x-sc.cs.x,r.y-sc.cs.y)>vw*1.3);if(far&&!cutL.some(r=>r.l===run[0].l)){CAM.cut=null;cutL=[];}}
    if(cutL.length)group=cutL.sort((a,b)=>b.d-a.d);
    else{const gap=Math.max(110,Cc.len*0.035);group=near(run[0],gap).filter(r=>r.d>=run[0].d-gap).slice(0,5);
      if(run[0].p>0.88)group=run.slice(0,3);}                         // nước rút: soi top 3
  }
  // nhóm phải nằm gọn trong một khung (ở zoom nhỏ nhất): lấy con quan trọng nhất làm tâm, bỏ con quá xa
  {const zMin0=CAM.mode==='all'?0.35:0.55,pri=group[0]||run[0],mx=W/zMin0*0.42,my=H/zMin0*0.36;
   group=group.filter(r=>Math.abs(r.x-pri.x)<=mx&&Math.abs(r.y-pri.y)<=my);if(!group.length)group=[pri];}
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const r of group){x0=Math.min(x0,r.x);x1=Math.max(x1,r.x);y0=Math.min(y0,r.y);y1=Math.max(y1,r.y);}
  const front=group.reduce((a,b)=>b.d>a.d?b:a,group[0]),dir=Math.cos(front.q.a)<-0.3?-1:1;
  const bw=x1-x0,bh=y1-y0,zMin=CAM.mode==='all'?0.35:0.55;
  let z=Math.min(W/(bw+150),H/(bh+120));z=Math.max(zMin,Math.min(group.length<=1?1.25:1.15,z));
  return {x:(x0+x1)/2+dir*W/z*0.1,y:(y0+y1)/2-6,z,w:CAM.mode==='follow'?4:3.2};
}
let FRAME_DT=0.016;
function drawRacer(r,cam,theme,gag,mine,tsec,tau,v,W,mu,lead){
  const {l,q,mode}=r,EE=scene.E||1,sx=Math.round((r.x-cam.x)*EE)/EE,sy=Math.round((r.y-cam.y)*EE)/EE;
  if(sx<-30||sx>W+30||sy<-40||sy>(scene.vh||scene.H)+40)return;
  const sp0=A.sprite(theme,0,l),w=sp0.width,h=sp0.height,dd=scene.prevD?.[l]??r.d,moving=Math.abs(r.d-dd)>0.02;
  const left=Math.cos(q.a)<-0.3&&q.kind!=='loop';
  // xoay theo dốc nhưng tối đa 45° (dốc dựng đứng vẫn giữ con vật đứng thẳng); chỉ vòng xoắn mới xoay trọn vòng. Tên lửa: không xoay.
  let rot=0;if(q.kind==='loop')rot=snap(q.a);else if(Math.abs(normA(left?q.a-Math.PI:q.a))>0.45&&(mode==='run'||mode==='slide'||mode==='cart'))rot=Math.max(-SNAP,Math.min(SNAP,snap(normA(left?q.a-Math.PI:q.a))));
  let f=0,dy=0,clip=0,flipV=false;
  const idle=!(v==='race'||v==='result')||tau<0;
  // nhịp chân theo tốc độ thật (khung/giây), cộng dồn riêng từng con → chân bước đều, không giật
  const sc=scene,an=(sc.anim||(sc.anim=[]));
  const spd=Math.abs(r.d-dd)/Math.max(FRAME_DT,0.001),fps=Math.min(18,7+spd*0.12);
  if(idle){an[l]=(an[l]||0)+FRAME_DT*5;f=((an[l]|0)%2)*2;dy=0;}
  else if(r.p>=1){an[l]=(an[l]||0)+FRAME_DT*12;f=(an[l]|0)%8;dy=((tsec*5+l)|0)%2?-2:0;}
  else if(moving||gag?.kind==='boost'||mu?.kind==='boost'){
    const prev=an[l]||0;an[l]=prev+FRAME_DT*fps*((gag?.kind==='boost'||mu?.kind==='boost')?1.6:1);f=(an[l]|0)%8;
    // bụi tung khi chân chạm đất (khung 0 và 4)
    if(mode==='run'&&((prev|0)%4!==0)&&f%4===0&&!REDUCED)sc.parts.push({k:'dust',x:r.x-(Math.cos(q.a)<-0.3?-1:1)*(w/2-4),y:r.y,life:0.45,age:0,kind:q.kind});
    if(!REDUCED&&sc.parts.length<260){
      const back=Math.cos(q.a)<-0.3?1:-1;
      if(mode==='swim'&&Math.random()<FRAME_DT*8)for(let i=0;i<2;i++)sc.parts.push({k:'drop',x:r.x+back*(w/2-2),y:r.y-3,vx:back*(6+Math.random()*10),vy:-20-Math.random()*15,life:0.5,age:0});
      if(mode==='rocket'&&Math.random()<FRAME_DT*24)sc.parts.push({k:'drop',x:r.x+(Math.cos(q.a)<-0.3?1:-1)*(w/2-5)+Math.random()*4-2,y:r.y+10,vx:Math.random()*16-8,vy:30+Math.random()*30,life:0.4,age:0,c:Math.random()<0.5?'#ffcf33':'#ff6b1f'});
    }
    if(mode==='run'){if(theme==='ech'){const ph=(r.d/22)%1;dy=-Math.round(Math.sin(Math.PI*ph)*(gag?.id==='nhay'?12:6));f=ph>0.15&&ph<0.85?3:0;}}
    if(mode==='air')f=3;if(mode==='slide')f=0;
  }
  if(mode==='swim'){clip=5;dy=Math.round(Math.sin(tsec*5+l));}
  if(mode==='under'||mode==='space'||mode==='balloon'||mode==='chute')dy=Math.round(Math.sin(tsec*3+l*1.3)*2);
  if(gag){
    if((gag.id==='lan'&&theme==='vit')||gag.id==='te'||gag.id==='chui')clip=Math.max(clip,h-4);
    if(gag.id==='lat')flipV=true;if(gag.id==='ngu')f=0,dy=0;if(gag.id==='bay')dy=-6;if(gag.id==='hi')dy=-3;
    if(gag.kind==='stall')f=0;
    if(mode==='run'||mode==='swim')A.drawProp(g,theme,gag.id,sx-w/2,sy,(tau-gag.t0)/Math.max(0.001,gag.t1-gag.t0),tsec);
  }
  const col=A.LANE_COLORS[l%A.LANE_COLORS.length],mid=mu?.id;
  let big=1,spin=0,char=false;
  if(mid==='nam')big=2;if(mid==='chuoi')spin=(((tsec*8)|0)%4)*Math.PI/2;if(mid==='ho')clip=Math.max(clip,h-3);if(mid==='set')char=true;
  if(mid==='chuoi'){g.fillStyle=A.INK;g.fillRect(sx-4,sy-3,9,4);g.fillStyle='#ffe14d';g.fillRect(sx-3,sy-2,7,2);g.fillRect(sx-4,sy-3,2,1);g.fillRect(sx+3,sy-3,2,1);}
  if(mid==='ho'){g.fillStyle=A.INK;g.fillRect(sx-w/2-1,sy-2,w+2,4);g.fillStyle='#3a2a1a';g.fillRect(sx-w/2,sy-1,w,2);}
  if(mid==='tat'){g.strokeStyle=((tsec*6)|0)%2?'#c46bff':'#7dd3ff';g.lineWidth=1;g.beginPath();g.ellipse(sx,sy-h/2,w*0.8,h*0.9,0,0,Math.PI*2);g.stroke();}
  // phụ kiện phía sau: bóng bay, dù, tên lửa
  if(mode==='balloon'){for(const [ox,oy,c] of [[-3,-h-15,col[0]],[3,-h-18,'#fff8ea'],[0,-h-21,col[0]]]){const bx=sx+ox+Math.round(Math.sin(tsec*2+l+ox)),by=sy+dy+oy;g.fillStyle=A.INK;g.fillRect(bx-3,by-1,7,8);g.fillStyle=c;g.fillRect(bx-2,by,5,6);g.fillStyle='#fff';g.fillRect(bx-1,by+1,1,1);g.fillStyle='rgba(42,28,28,.6)';g.fillRect(bx,by+7,1,Math.max(1,-oy-h-6));}}
  if(mode==='chute'){const by=sy+dy-h-14;g.fillStyle=A.INK;g.fillRect(sx-10,by-1,21,7);for(let i=0;i<5;i++){g.fillStyle=i%2?'#fff8ea':col[0];g.fillRect(sx-9+i*4,by,4,5);}g.fillStyle='rgba(42,28,28,.7)';g.fillRect(sx-8,by+6,1,8);g.fillRect(sx+8,by+6,1,8);}
  if(mine&&!REDUCED){const pu=((tsec*3)|0)%2;g.fillStyle=pu?'rgba(255,225,77,.85)':'rgba(255,225,77,.55)';g.fillRect(sx-w/2+1,sy-1,w-2,1);g.fillRect(sx-w/2+3,sy+1,w-6,1);g.fillRect(sx-w/2,sy,1,1);g.fillRect(sx+w/2-1,sy,1,1);}
  if((mode==='run'||mode==='slide'||mode==='air')&&!clip){const sh=mode==='air'?0.15:0.3;g.fillStyle=`rgba(30,15,10,${sh})`;g.fillRect(sx-w/2+3,sy,w-6,1);g.fillRect(sx-w/2+6,sy+1,w-12,1);}
  const boosting=!idle&&(gag?.kind==='boost'||mu?.kind==='boost'||mode==='rocket');
  if(boosting&&!REDUCED&&!spin&&big===1){const bx=-Math.cos(q.a),by=-Math.sin(q.a);for(const [k,al] of [[1,0.2]]){g.save();g.globalAlpha=al;g.translate(Math.round(sx+bx*k*8),Math.round(sy+dy+by*k*8));if(rot)g.rotate(rot);if(left)g.scale(-1,1);g.drawImage(A.sprite(theme,(f+8-k)%8,l),-Math.floor(w/2),-h+1);g.restore();}}
  g.save();g.translate(sx,sy+dy);if(rot||spin)g.rotate(rot+spin);if(big!==1)g.scale(big,big);
  if(mode==='rocket'){const fl=((tsec*12)|0)%2,rx=(left?1:-1)*(Math.floor(w/2)-5);   // tên lửa dựng đứng sau lưng, lửa phun xuống
    g.fillStyle=A.INK;g.fillRect(rx-4,-h-3,8,h+5);g.fillRect(rx-2,-h-6,4,3);g.fillStyle='#fff8ea';g.fillRect(rx-3,-h-2,6,h+3);g.fillStyle='#e53935';g.fillRect(rx-1,-h-5,2,3);g.fillRect(rx-3,-h-2,6,3);
    g.fillStyle=col[0];g.fillRect(rx-3,-6,6,3);g.fillStyle='#9aa3b5';g.fillRect(rx-5,-2,2,4);g.fillRect(rx+3,-2,2,4);
    g.fillStyle=fl?'#ffcf33':'#ff8f1f';g.fillRect(rx-2,3,4,4+fl*2);g.fillStyle='#ff4a1f';g.fillRect(rx-1,7+fl*2,2,3);}
  if(left)g.scale(-1,1);if(flipV){g.scale(1,-1);g.translate(0,h);}
  if(clip){g.beginPath();g.rect(-w/2-2,-h-20,w+4,h+20-clip);g.clip();}
  g.drawImage(A.sprite(theme,f,l),-Math.floor(w/2),-h+1);
  if(!clip||clip<h-6){const [bx,by]=bibPos(theme,f);g.save();if(left)g.scale(-1,1);if(flipV){g.scale(1,-1);g.translate(0,h);}drawBib(g,(left?-1:1)*(bx-Math.floor(w/2)),by-h+1,l+1,l);g.restore();}
  if(char){g.globalAlpha=0.55;g.fillStyle='#1a1414';g.fillRect(-Math.floor(w/2),-h+1,w,h);g.globalAlpha=1;}
  if(mode==='cart'){const cw=w-4;g.fillStyle=A.INK;g.fillRect(-cw/2-1,-8,cw+2,8);g.fillStyle=col[0];g.fillRect(-cw/2,-7,cw,6);g.fillStyle=col[2]||col[1];g.fillRect(-cw/2,-3,cw,2);g.fillStyle='#ffffff';g.fillRect(-cw/2+1,-7,cw-2,1);
    for(const wx of [-cw/2+3,cw/2-5]){g.fillStyle=A.INK;g.fillRect(wx-1,-2,5,4);g.fillStyle='#9aa3b5';g.fillRect(wx,-1,3,2);}}
  g.restore();
  if(char){for(let i=0;i<3;i++){const k=(tsec*1.5+i/3)%1;g.globalAlpha=1-k;g.fillStyle='#8a8a8a';g.fillRect(sx-3+i*3,sy-h-2-Math.round(k*10),3,3);}g.globalAlpha=1;}
  if(mid==='gio'){for(let i=0;i<4;i++){const a=tsec*8+i*1.6;g.fillStyle='#ffffff';g.fillRect(Math.round(sx+Math.cos(a)*(w*0.7)),Math.round(sy-h/2+Math.sin(a)*h*0.6),3,1);}}
  if(mid==='ong'){for(let i=0;i<4;i++){const a=tsec*9+i*1.57;const bx=Math.round(sx-w/2-4+Math.cos(a)*5),by=Math.round(sy-h+Math.sin(a*1.3)*4);g.fillStyle=A.INK;g.fillRect(bx,by,3,2);g.fillStyle='#ffcf33';g.fillRect(bx+1,by,1,2);}}
  if(mode==='swim'){g.fillStyle='#ffffff';g.fillRect(sx-w/2+2+((tsec*8)|0)%3,sy+dy-clip+1,w-6,1);}
  if(mode==='under'){g.globalAlpha=0.22;g.fillStyle='#1e6fb8';g.fillRect(sx-w/2,sy-h+dy,w,h);g.globalAlpha=1;const b=(tsec*1.2+l*0.37)%1;g.fillStyle='#e6f8ff';g.fillRect(sx+(left?-w/2:w/2-2),sy-h-Math.round(b*14)+dy,2,2);g.fillRect(sx+(left?-w/2-2:w/2),sy-h-4-Math.round(((b+0.5)%1)*14)+dy,1,1);}
  if(mode==='space'){g.strokeStyle='rgba(220,240,255,.85)';g.lineWidth=1;g.beginPath();g.arc(sx+(left?-w/4:w/4),sy-h+4+dy,6,0,Math.PI*2);g.stroke();}
  if(mode==='slide'&&moving){g.fillStyle='#ffffff';g.fillRect(sx-w/2-4,sy-1,3,1);g.fillRect(sx-w/2-8,sy-3,2,1);}
  if((mode==='run'||mode==='slide')&&moving&&!idle&&gag?.kind==='boost')for(let i=0;i<3;i++){g.fillStyle='#ffffff';g.fillRect(sx-(left?-w/2-2:w/2+12)-i*2,sy-8+i*3,8,1);}
  // vương miện nhỏ trên đầu con dẫn đầu (số áo đã nằm trên thân)
  if(lead){const cy=sy+dy-Math.round((h-5)*big)-4,cx=sx-4;g.fillStyle=A.INK;g.fillRect(cx-1,cy-1,10,6);g.fillStyle='#ffe14d';g.fillRect(cx,cy+1,8,3);g.fillRect(cx,cy,1,1);g.fillRect(cx+3,cy-1,2,2);g.fillRect(cx+7,cy,1,1);g.fillStyle='#e53935';g.fillRect(cx+4,cy+2,1,1);}
}
// ---------- thanh tiến độ ----------
const SEC_IC={water:'🌊',dive:'🌊',fall:'💦',sky:'☁️',cloud:'☁️',rocket:'🚀',space:'🚀',loop:'🎢',coaster:'🎢',cannon:'💣',bridge:'🌉',bounce:'🤸',snow:'❄️',tunnel:'🕳️',climb:'⛰️',slide:'⛷️'};
let trkKey='',trkAt=0;
function trackStrip(R,rs,order,Cc,v,mineL,tsec){
  const on=!!R&&(v==='race'||v==='result'||v==='gate'||v==='bet');document.body.classList.toggle('trkon',on);$('trk').hidden=!on;if(!on)return;
  if(trkKey!==Cc.seed+':'+Cc.len){trkKey=Cc.seed+':'+Cc.len;let last=-1,h='';
    for(const s of Cc.secs){const ic=SEC_IC[s.kind];if(!ic)continue;const x=s.d0/Cc.len;if(x-last<0.07)continue;last=x;h+=`<span style="left:${(x*100).toFixed(1)}%">${ic}</span>`;}
    $('trk-ic').innerHTML=h;
    $('trk-chips').innerHTML=R.racers.map((rc,l)=>`<i class="tc" data-l="${l}" style="background:${laneColor(l)};color:${l%10===2||l%10===9?'#2a1c1c':'#fff'}">${l+1}</i>`).join('');}
  const now2=performance.now();if(now2-trkAt<90)return;trkAt=now2;
  const racing=v==='race'||v==='result',lead=racing?order.find(r=>r.p<1)||order[0]:null;
  // xếp tối đa 3 tầng theo khoảng cách thật (px); con dẫn đầu luôn ở tầng dưới cùng
  const bw=Math.max(60,$('trk-chips').clientWidth),gap=19/bw,last=[9,9,9],rowOf=[];
  const xs=l=>racing?Math.min(1,Math.max(0,rs[l].p)):l/(rs.length*8);
  const byPos=[...rs].sort((a,b)=>(lead&&b.l===lead.l)-(lead&&a.l===lead.l)||xs(b.l)-xs(a.l));
  for(const r of byPos){const x=xs(r.l);let best=0,bd=-1;for(let k=0;k<3;k++){const d=last[k]-x;if(d>=gap){best=k;bd=1e9;break;}if(d>bd){bd=d;best=k;}}rowOf[r.l]=best;last[best]=x;}
  for(const el of $('trk-chips').children){const l=+el.dataset.l,r=rs[l],x=xs(l);
    el.style.left=(x*100).toFixed(2)+'%';el.className='tc r'+rowOf[l]+(mineL.has(l)?' me':'')+(lead&&lead.l===l?' lead':'')+(r.p>=1?' done':'');}
  const lp=lead?Math.min(1,lead.p):0;$('trk-fill').style.width=(lp*100).toFixed(1)+'%';
  const m=n=>fmt(Math.max(0,Math.round(n/10)*10))+' m',t=T();
  $('trk-info').innerHTML=!racing?`<b>${esc(t.trkLen(m(Cc.len*0.5)))}</b><span>${esc(t.trkRacers(R.racers.length))}</span>`
    :lead&&lead.p<1?`<b>👑 #${lead.l+1} ${esc(racerName(R.racers[lead.l].name))}</b><span>${esc(t.trkLeft(m((1-lead.p)*Cc.len*0.5)))}</span>`:`<b>${esc(t.trkFin)}</b><span>${esc(t.trkFinCnt(rs.filter(r=>r.p>=1).length,rs.length))}</span>`;
}
function bubble(txt,cx,y,W){
  g.font='bold 6px sans-serif';const w=Math.ceil(g.measureText(txt).width)+6,x=Math.round(Math.max(1,Math.min(W-w-1,cx-w/2))),yy=Math.round(y-10);
  g.fillStyle=A.INK;g.fillRect(x-1,yy-1,w+2,10);g.fillStyle='#fff8ea';g.fillRect(x,yy,w,8);g.fillStyle=A.INK;g.fillRect(Math.round(cx),yy+9,2,2);
  g.textAlign='left';g.fillText(txt,x+3,yy+6.3);
}
function commentary(R,rs,order,tau){
  const sc=scene,X=sc.X,Cc=sc.course;if(!X||tau<0)return;
  const lg=getLang(),t=T(),secMap=SEC_SAY_I18N[lg]||SEC_SAY_I18N.vi;
  const lead=order[0].l,nm=l=>`#${l+1} ${racerName(R.racers[l].name)}`,an=animalWord(R.theme),An=an?an[0].toUpperCase()+an.slice(1):'';
  if(tau>0.03&&lead!==sc.last.leader&&order[0].p<0.97){
    if(sc.last.leader>=0&&musicOn&&S.sound&&isAudioAllowed()&&tau<0.95)MUSIC.sting('lead');
    if(sc.last.leader>=0)say(pick(t.leadSay)(nm(lead)),true);
    sc.last.leader=lead;
  }
  const si=Cc.secs.findIndex(s=>order[0].d>=s.d0&&order[0].d<=s.d1);
  if(si>sc.last.sec){sc.last.sec=si;const k=Cc.secs[si].kind,lines=secMap[k==='under'||k==='rise'?'dive':k];if(lines&&!(k==='finish'&&order[0].p<0.9))say(pick(lines).replace('{a}',an).replace('{A}',An),true);}
  if(!sc.last.sprint&&order[0].p>0.85){sc.last.sprint=true;const gap=(order[0].p-order[1].p)*Cc.len;say(gap<12?t.sprintNeck(nm(order[0].l),nm(order[1].l)):t.sprintLead(nm(lead)),true);}
  // nhiều con cán đích trong cùng một khung (máy chậm/tua): xét theo đúng thứ tự cán đích của kịch bản
  for(const r of rs.filter(r=>r.p>=1&&!sc.last.finish.has(r.l)).sort((a,b)=>X.fin[a.l]-X.fin[b.l])){
    const l=r.l;sc.last.finish.add(l);const place=sc.last.finish.size,rNm=racerName(R.racers[l].name);
    if(place===1){
      const fin=X.fin.slice().sort((a,b)=>a-b),photo=fin[1]-fin[0]<0.006;
      if(photo){flash();banner(t.photoBanner,'red',t.photoSub(`#${l+1} ${rNm}`),2400);}
      else banner(t.win1Banner(l+1),'gold',rNm,2200);
      say(R.stars[l]<=2?t.darkHorse(nm(l)):t.win1Say(nm(l)),true,true);
      sfx('finish');if(!REDUCED)sc.confetti=A.confetti(60,sc.W);
    } else if(place===2)say(t.win2Say(nm(l))); else if(place===3)say(t.win3Say(nm(l)));
    else if(place===rs.length)say(pick(t.lastSay)(nm(l)));
  }
}
let rankKey='';
function ranks(R,rs,order,v){
  const box=$('ranks');if(!R||v==='bet'||v==='lobby'||v==='final'){if(rankKey){box.innerHTML='';rankKey='';}return;}
  const X=scene.X;let ord=v==='result'&&S.result?S.result.order:order.map(r=>r.l);
  if(v!=='result'&&X){const done=ord.filter(l=>rs[l].p>=1).sort((a,b)=>X.fin[a]-X.fin[b]);ord=[...done,...ord.filter(l=>rs[l].p<1)];}
  const mine=new Set(S.mine.map(x=>x[0])),show=ord.slice(0,5).map((l,i)=>[l,i]);
  ord.forEach((l,i)=>{if(i>=5&&mine.has(l))show.push([l,i]);});
  const key=show.map(x=>x.join(':')).join(',');if(key===rankKey)return;rankKey=key;
  box.innerHTML=show.map(([l,i])=>`<span class="rk${mine.has(l)?' me':''}">${i+1}.<i style="background:${laneColor(l)}">${l+1}</i></span>`).join('');
}
let clockLast='';
function clock(){
  const nl=getLang();
  if(nl!==curLang){
    curLang=nl;betBuilt='';cheerBuilt='';clockLast='';
    applyStaticI18n();renderAll();
  }
  const [at,label]=nextMark(),left=at?at-now():0,txt=at?mmss(left):'--:--';
  if(txt+label!==clockLast){clockLast=txt+label;$('h-time').textContent=txt;$('h-phase').textContent=label;$('h-clock').classList.toggle('hot',view()==='bet'&&left<10000);}
  const v=view();if(v!==S.lastView)renderAll();
}
requestAnimationFrame(frame);

connectReal();

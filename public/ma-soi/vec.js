/* Ma Sói – đồ hoạ vector phẳng (không pixel): icon, avatar, tranh vai.
   window.MsVec = { icon(name, px, color), avatar(seed, px), art(role) } – tất cả trả về chuỗi SVG. */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------ ICON (viewBox 24×24, tô bằng currentColor) */
  var P = {
    moon: '<path d="M20.5 14.6A8.6 8.6 0 1 1 9.4 3.5a7 7 0 0 0 11.1 11.1z"/>',
    sun: '<circle cx="12" cy="12" r="4.4"/><g stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M5.4 18.6l1.7-1.7M16.9 7.1l1.7-1.7"/></g>',
    heart: '<path d="M12 21.2s-8.200-5-9.900-10.400C1 7.100 3.200 4 6.500 4c2 0 3.700 1.100 5.500 3.200C13.800 5.100 15.500 4 17.500 4c3.300 0 5.500 3.100 4.400 6.800C20.200 16.200 12 21.200 12 21.200z"/>',
    paw: '<ellipse cx="12" cy="15.600" rx="5" ry="4"/><ellipse cx="5.300" cy="10.200" rx="2.100" ry="2.800"/><ellipse cx="18.700" cy="10.200" rx="2.100" ry="2.800"/><ellipse cx="9.200" cy="5.800" rx="2.100" ry="2.900"/><ellipse cx="14.800" cy="5.800" rx="2.100" ry="2.900"/>',
    mic: '<rect x="8.500" y="2.500" width="7" height="12" rx="3.500"/><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    'mic-off': '<rect x="8.500" y="2.500" width="7" height="12" rx="3.500"/><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3.500 3.500l17 17" stroke="#ff5d5d" stroke-width="2.600" stroke-linecap="round"/>',
    speaker: '<path d="M3 9.500h4l5-4.500v14l-5-4.500H3z"/><path d="M15.500 8.500a5 5 0 0 1 0 7M18.300 5.800a9 9 0 0 1 0 12.400" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    'speaker-off': '<path d="M3 9.500h4l5-4.500v14l-5-4.500H3z"/><path d="M15.500 9.500l5 5M20.500 9.500l-5 5" stroke="#ff5d5d" stroke-width="2.200" stroke-linecap="round"/>',
    chat: '<path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>',
    eye: '<path d="M1.800 12S5.600 5.500 12 5.500 22.200 12 22.200 12 18.400 18.500 12 18.500 1.800 12 1.800 12z"/><circle cx="12" cy="12" r="3.400" fill="var(--cut,#1b1533)"/><circle cx="13.100" cy="10.900" r="1.100"/>',
    shield: '<path d="M12 2.200l8.200 3v6.100c0 5-3.500 8.700-8.200 10.500C7.300 20 3.800 16.300 3.800 11.300V5.200z"/>',
    bite: '<path d="M3.500 3.500h7.200L8.600 21 3.500 3.500zM13.300 3.500h7.200L15.400 21z"/>',
    'potion-heal': '<path d="M9 2.500h6V5l-1 .6V9l4.600 8.600a2.600 2.600 0 0 1-2.300 3.900H7.700a2.600 2.600 0 0 1-2.300-3.900L10 9V5.600L9 5z"/><path d="M12 12.500v5M9.500 15h5" stroke="var(--cut,#1b1533)" stroke-width="1.900" stroke-linecap="round"/>',
    'potion-poison': '<path d="M9 2.500h6V5l-1 .6V9l4.600 8.600a2.600 2.600 0 0 1-2.300 3.900H7.700a2.600 2.600 0 0 1-2.300-3.900L10 9V5.600L9 5z"/><circle cx="12" cy="16" r="2.600" fill="var(--cut,#1b1533)"/>',
    shot: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.200"/><circle cx="12" cy="12" r="2.200"/><path d="M12 1.500v5M12 17.500v5M1.500 12h5M17.500 12h5" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
    target: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.200"/><circle cx="12" cy="12" r="4.800" fill="none" stroke="currentColor" stroke-width="2.200"/><circle cx="12" cy="12" r="1.600"/>',
    rope: '<path d="M12 1.500v7" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/><circle cx="12" cy="15" r="6" fill="none" stroke="currentColor" stroke-width="2.600"/>',
    skull: '<path d="M12 2.500c-4.700 0-8 3.200-8 7.500 0 2.600 1.200 4.400 3 5.600V20h3v-2h4v2h3v-4.400c1.800-1.200 3-3 3-5.600 0-4.300-3.300-7.500-8-7.500z"/><circle cx="8.800" cy="10.800" r="2" fill="var(--cut,#1b1533)"/><circle cx="15.200" cy="10.800" r="2" fill="var(--cut,#1b1533)"/>',
    vote: '<path d="M7 3.500h10v8H7z" opacity=".9"/><path d="M3.500 11.500h17V20a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 20z"/><path d="M8.500 7.500l2 2 4-4" fill="none" stroke="var(--cut,#1b1533)" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>',
    crown: '<path d="M2.500 18.500L1.500 7l5.500 4.500L12 4l5 7.500L22.500 7l-1 11.500z"/><rect x="3" y="19.500" width="18" height="2.200" rx="1"/>',
    hourglass: '<path d="M6 2.500h12v4.200l-5 5.300 5 5.300v4.200H6v-4.200l5-5.300-5-5.300z"/>',
    /* vai */
    soi: '<path d="M2.500 2.500l5.200 3.200h8.600l5.200-3.200-1.200 10c-.6 5.200-4 8.800-8.300 9-4.300-.2-7.700-3.800-8.300-9z"/><path d="M6.500 10.800l3.600 1.400-.8 1.800-3.600-1zM17.500 10.800l-3.600 1.400.8 1.800 3.600-1z" fill="var(--cut,#1b1533)"/><path d="M10 17.500l2 1.700 2-1.700" fill="none" stroke="var(--cut,#1b1533)" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/>',
    tientri: '<circle cx="12" cy="10.500" r="8"/><path d="M6 20.500h12l1.200 1.500H4.800z"/><path d="M8 8.500a5 5 0 0 1 3-2.400" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.600" stroke-linecap="round"/>',
    baove: '<path d="M12 2.200l8.200 3v6.100c0 5-3.500 8.700-8.200 10.500C7.300 20 3.800 16.300 3.800 11.300V5.200z"/><path d="M8.500 11.800l2.600 2.600 4.600-5" fill="none" stroke="var(--cut,#1b1533)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    phuthuy: '<path d="M9 2.500h6V5l-1 .6V9l4.600 8.600a2.600 2.600 0 0 1-2.300 3.900H7.700a2.600 2.600 0 0 1-2.300-3.900L10 9V5.600L9 5z"/><circle cx="10.500" cy="16.500" r="1.200" fill="var(--cut,#1b1533)"/><circle cx="14" cy="14.500" r=".9" fill="var(--cut,#1b1533)"/>',
    thosan: '<path d="M5 3.500c8 1 14 7 15 15" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/><path d="M5 3.500L19.500 18.500" stroke="currentColor" stroke-width="1.200"/><path d="M8 16l9.500-9.500M17.500 6.500l-4 .3M17.500 6.500l-.3 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>',
    dan: '<circle cx="12" cy="8" r="4.200"/><path d="M3.800 21.500c.4-5.200 3.800-8 8.200-8s7.800 2.800 8.200 8z"/>',
  };
  function icon(name, px, color) {
    var p = P[name]; if (!p) return '';
    px = px || 18;
    return '<svg class="vi" viewBox="0 0 24 24" width="' + px + '" height="' + px + '" fill="' + (color || 'currentColor') + '" aria-hidden="true" focusable="false">' + p + '</svg>';
  }

  /* ------------------------------------------------------------ AVATAR (viewBox 64×64, tròn) – dân làng cổ tích:
     phông hoàng hôn, áo choàng/ gile/ khăn quàng/ yếm, mũ rơm/ nón/ khăn đội/ mũ thợ săn/ vòng hoa, râu, kính, tàn nhang… */
  var BGP = [['#4d7aa8', '#16294a'], ['#8a5a9a', '#2a1a44'], ['#5a9a82', '#163830'], ['#b07a48', '#3a2012'], ['#a8485a', '#2e1220'], ['#4a8a9a', '#102a36'], ['#a89a48', '#3a3010'], ['#6a5aa8', '#1c1640']];
  var SKIN = ['#ffdcbc', '#f3c6a0', '#e2a97c', '#c68a5a', '#9c6a46', '#76492e'];
  var HAIR = ['#1f1812', '#4a2f1c', '#7a4a22', '#c99a3e', '#b5482f', '#3c3c52', '#e6e0d2', '#6b3a86'];
  var CLOTH = ['#a8333f', '#2f8a76', '#3a6fb0', '#c07a32', '#7050a8', '#3f8a4f', '#b04a72', '#2f7596'];
  var IRIS = ['#3a2a1c', '#2c5a7a', '#3a6a3a', '#6a3a2a', '#4a3a6a'];
  function h32(n) { n = (n | 0) >>> 0; n = Math.imul(n ^ (n >>> 15), 2246822507) >>> 0; n = Math.imul(n ^ (n >>> 13), 3266489909) >>> 0; return (n ^ (n >>> 16)) >>> 0; }
  var uid = 0;
  function avatar(seed, px, gray) {
    var r = h32(Number(seed) || 1), pk = function (a, k) { return a[(r >>> k) % a.length]; }, bits = function (k, n) { return (r >>> k) % n; };
    var bgp = pk(BGP, 0), skin = pk(SKIN, 3), hair = pk(HAIR, 6), cloth = pk(CLOTH, 9), iris = pk(IRIS, 12);
    var outfit = bits(14, 6), hairSt = bits(17, 8), hat = bits(20, 9), brow = bits(23, 3), eyes = bits(25, 3), mouth = bits(27, 3), extra = bits(29, 12);
    var cloth2 = shade(cloth, -0.35), skinD = shade(skin, -0.18), hairD = shade(hair, -0.3), hairL = shade(hair, 0.25);
    var id = 'a' + (++uid), back = '', hoodUp = outfit === 0 && hat >= 6;
    if (hat >= 1 && hat <= 5 && hairSt === 6) hairSt = 0;
    // —— tóc sau đầu
    if (hairSt === 1 || hairSt === 7) back += '<path d="M15 42c-3-16 0-30 17-30s20 14 17 30c-1 6-2 10-4 12H19c-2-2-3-6-4-12z" fill="' + hairD + '"/>';
    if (hairSt === 3) back += '<path d="M16 34c-2 10 1 20 5 26l4-3c-2-6-4-14-3-23zM48 34c2 10-1 20-5 26l-4-3c2-6 4-14 3-23z" fill="' + hair + '"/><path d="M19 48l4-1M20 54l4-1M45 48l-4-1M44 54l-4-1" stroke="' + hairD + '" stroke-width="1.200"/>';
    if (hairSt === 2) back += '<circle cx="32" cy="9.500" r="6.500" fill="' + hair + '"/><path d="M28 6q4 3 8 0" stroke="' + hairL + '" stroke-width="1.100" fill="none"/>';
    if (hairSt === 4) back += '<circle cx="19" cy="22" r="6" fill="' + hair + '"/><circle cx="45" cy="22" r="6" fill="' + hair + '"/><circle cx="25" cy="14" r="6.500" fill="' + hair + '"/><circle cx="39" cy="14" r="6.500" fill="' + hair + '"/><circle cx="32" cy="12" r="6.500" fill="' + hair + '"/>';
    if (hoodUp) back += '<path d="M10 66c-2-18 4-34 22-34 18 0 24 16 22 34z" fill="' + cloth2 + '"/>';
    // —— thân áo
    var body = '', sh = '<path d="M6 66c1-12 8-19 20-20h12c12 1 19 8 20 20z" fill="' + cloth + '"/><path d="M6 66c1-12 8-19 20-20h4c-8 4-14 10-15 20z" fill="#fff" opacity=".1"/>';
    if (outfit === 0) body = '<path d="M5 66c1-13 9-19 21-20h12c12 1 20 7 21 20z" fill="' + cloth + '"/><path d="M26 46q6 6 12 0l-2 20h-8z" fill="' + cloth2 + '"/><path d="M5 66c1-13 9-19 21-20-6 6-9 12-9 20z" fill="#fff" opacity=".1"/><circle cx="32" cy="53" r="2.200" fill="#e9c15a"/><circle cx="31.400" cy="52.400" r=".8" fill="#fff6c8"/>';
    else if (outfit === 1) body = sh + '<path d="M26 46l6 12 6-12" fill="#f3ead4"/><path d="M26 46l6 14-9 6H6c1-12 8-19 20-20z" fill="' + cloth2 + '"/><path d="M38 46l-6 14 9 6h17c-1-12-8-19-20-20z" fill="' + cloth2 + '"/><circle cx="32" cy="62" r="1.200" fill="#e9c15a"/>';
    else if (outfit === 2) body = sh + '<path d="M22 46q10 6 20 0l1 5q-11 6-22 0z" fill="#d9a94a"/><path d="M22 46q10 6 20 0" stroke="' + shade('#d9a94a', -0.3) + '" stroke-width=".8" fill="none"/><path d="M38 50l5 12-5-1z" fill="#d9a94a"/><path d="M26 49l-1 2M30 51l-1 2M34 51l-1 2M38 49l-1 2" stroke="' + shade('#d9a94a', -0.35) + '" stroke-width=".9"/>';
    else if (outfit === 3) body = sh + '<path d="M22 66V54l4-5 6 4 6-4 4 5v12z" fill="#efe3c6"/><path d="M26 49v-3M38 49v-3" stroke="#efe3c6" stroke-width="2.200"/><path d="M22 66V56h20v10" fill="#000" opacity=".06"/>';
    else if (outfit === 4) body = sh + '<path d="M26 46l6 11 6-11z" fill="' + skin + '"/><path d="M26 46l6 11 6-11" fill="none" stroke="' + cloth2 + '" stroke-width="1.400"/><path d="M30 52l4 2M30 56l4-2M31 59l2-1" stroke="#efe3c6" stroke-width=".9"/>';
    else body = sh + [22, 27, 32, 37, 42].map(function (x, i) { return '<circle cx="' + x + '" cy="' + (49 + (i % 2) * 1.6) + '" r="4.200" fill="#f1e7d2"/>'; }).join('') + '<path d="M20 49q12 6 24 0" stroke="#fff" opacity=".45" fill="none" stroke-width="1"/>';
    // —— cổ + đầu
    var head = '<path d="M27 40h10v8c-2 3-8 3-10 0z" fill="' + skinD + '"/><ellipse cx="18.500" cy="32" rx="2.400" ry="3.400" fill="' + skinD + '"/><ellipse cx="45.500" cy="32" rx="2.400" ry="3.400" fill="' + skinD + '"/>' +
      '<ellipse cx="32" cy="31" rx="13.500" ry="15.500" fill="url(#' + id + 's)"/>';
    // —— tóc trước
    var fr = '';
    if (hat === 0 || hat === 6 || hat === 7 || hat === 8 || hoodUp) {
      if (hairSt === 0) fr = '<path d="M18 29c-1.500-11 5-17.500 14-17.500S47.500 18 46 29c-2.500-4-5-8-14-8s-11.500 4-14 8z" fill="' + hair + '"/><path d="M24 15q6-3 12-1" stroke="' + hairL + '" stroke-width="1.200" fill="none"/>';
      else if (hairSt === 1 || hairSt === 7) fr = '<path d="M17.500 33c-2-14 5-21.500 14.500-21.500S48.500 19 46.500 33c-1-8-5-12-10-14-3 4-10 8-19 14z" fill="' + hair + '"/><path d="M22 16q6-4 14-1" stroke="' + hairL + '" stroke-width="1.200" fill="none"/>';
      else if (hairSt === 2) fr = '<path d="M18 30c0-11 6-17 14-17s14 6 14 17c-3-5-7-8-14-8s-11 3-14 8z" fill="' + hair + '"/>';
      else if (hairSt === 3) fr = '<path d="M17.500 31c-1-11 5-18 14.500-18S47.500 20 46.500 31c-3-6-7-9-14.500-9s-11.500 3-14.500 9z" fill="' + hair + '"/><path d="M32 13v8" stroke="' + hairD + '" stroke-width="1"/>';
      else if (hairSt === 4) fr = '<path d="M18 28c0-8 5-12 14-12s14 4 14 12c-4-4-8-5-14-5s-10 1-14 5z" fill="' + hair + '"/>';
      else if (hairSt === 5) fr = '<path d="M17 32c-2-14 6-21 16-21 9 0 15 7 14 17-1-5-4-8-9-9-4 5-12 8-21 13z" fill="' + hair + '"/><path d="M26 15q8-3 15 2" stroke="' + hairL + '" stroke-width="1.200" fill="none"/>';
      else if (hairSt === 6) fr = '<path d="M18 29c0-3 1-6 2-8 1 3 1 6 0 9zM46 29c0-3-1-6-2-8-1 3-1 6 0 9z" fill="' + hair + '"/>';
    } else fr = '<path d="M17.500 31q.5-5 3-8c0 3 .5 6 1 8zM46.500 31q-.5-5-3-8c0 3-.5 6-1 8z" fill="' + hair + '"/>';
    // —— mặt
    var ey = 33, f = '', browC = shade(hair, -0.1);
    if (brow === 0) f += '<path d="M21.500 28.500q4-2.500 7.500-.5M35 28q3.500-2 7.500.5" stroke="' + browC + '" stroke-width="1.700" fill="none" stroke-linecap="round"/>';
    else if (brow === 1) f += '<path d="M21.500 29q4-1 7.500-1.500M35 27.500q3.500.5 7.500 1.500" stroke="' + browC + '" stroke-width="1.700" fill="none" stroke-linecap="round"/>';
    else f += '<path d="M21.500 27.800q4-1.500 7.500 0M35 27.800q3.500-1.500 7.500 0" stroke="' + browC + '" stroke-width="1.500" fill="none" stroke-linecap="round"/>';
    if (eyes === 1) f += '<path d="M22 33.500q3.500-3.500 7 0M35 33.500q3.500-3.500 7 0" fill="none" stroke="#2a1812" stroke-width="1.900" stroke-linecap="round"/>';
    else {
      var rv = eyes === 2 ? 2.7 : 2.2;
      f += '<ellipse cx="25.500" cy="' + ey + '" rx="3" ry="' + rv + '" fill="#fff"/><ellipse cx="38.500" cy="' + ey + '" rx="3" ry="' + rv + '" fill="#fff"/>' +
        '<circle cx="25.800" cy="' + ey + '" r="1.900" fill="' + iris + '"/><circle cx="38.200" cy="' + ey + '" r="1.900" fill="' + iris + '"/><circle cx="25.800" cy="' + ey + '" r="1" fill="#120a08"/><circle cx="38.200" cy="' + ey + '" r="1" fill="#120a08"/>' +
        '<circle cx="26.500" cy="' + (ey - .8) + '" r=".6" fill="#fff"/><circle cx="38.900" cy="' + (ey - .8) + '" r=".6" fill="#fff"/><path d="M22.500 ' + (ey - 1.8) + 'q3-1.600 6 0M35.500 ' + (ey - 1.8) + 'q3-1.600 6 0" stroke="#2a1812" stroke-width="1" fill="none"/>';
    }
    f += '<path d="M31 36.500q1 1.700 2.400.8" stroke="' + skinD + '" stroke-width="1.100" fill="none" stroke-linecap="round"/><ellipse cx="21.500" cy="38.500" rx="3" ry="1.900" fill="#e8776a" opacity=".3"/><ellipse cx="42.500" cy="38.500" rx="3" ry="1.900" fill="#e8776a" opacity=".3"/>';
    if (mouth === 0) f += '<path d="M27.500 41q4.500 4 9 0" fill="none" stroke="#8a2e32" stroke-width="1.700" stroke-linecap="round"/>';
    if (mouth === 1) f += '<path d="M28 40.600q4 4.200 8 0z" fill="#8a2e32"/><path d="M29.500 41.600q2.500 1 5 0" stroke="#f7d0c8" stroke-width=".8" fill="none"/>';
    if (mouth === 2) f += '<path d="M28.500 41.500q3.500 1.500 7 0" stroke="#8a2e32" stroke-width="1.600" fill="none" stroke-linecap="round"/>';
    if (extra === 0) f += '<path d="M25 39.500q7-2 14 0q-2 2-7 1.500q-5 .5-7-1.500z" fill="' + hairD + '"/>';
    if (extra === 1) f += '<path d="M19 36c0 10 5 14 13 14s13-4 13-14c-2 6-6 8-13 8s-11-2-13-8z" fill="' + hairD + '"/><path d="M27.500 41q4.500 3.500 9 0" stroke="#8a2e32" stroke-width="1.500" fill="none" stroke-linecap="round"/>';
    if (extra === 2) f += '<g fill="' + skinD + '"><circle cx="22" cy="37" r=".6"/><circle cx="24" cy="38.500" r=".6"/><circle cx="20.500" cy="39" r=".6"/><circle cx="42" cy="37" r=".6"/><circle cx="40" cy="38.500" r=".6"/><circle cx="43.500" cy="39" r=".6"/></g>';
    if (extra === 3) f += '<g fill="none" stroke="#3a2a1c" stroke-width="1"><circle cx="25.500" cy="' + ey + '" r="4.600"/><circle cx="38.500" cy="' + ey + '" r="4.600"/><path d="M30 ' + ey + 'q2-1.500 4 0"/></g>';
    if (extra === 4) f += '<path d="M40 24l3 11" stroke="#b5483a" stroke-width="1.100" stroke-linecap="round"/><path d="M39 29l3-1M40 32l3-1" stroke="#b5483a" stroke-width=".7"/>';
    // —— mũ
    var hw = '', hc = pk(CLOTH, 5);
    if (hat === 1) hw = '<ellipse cx="32" cy="20.500" rx="21.500" ry="5.200" fill="#cba556"/><path d="M19.500 20.500c0-10 5-14 12.500-14s12.500 4 12.500 14z" fill="#e8c778"/><path d="M19.800 18.200q12.200 3 24.400 0v3q-12.200 3-24.400 0z" fill="#8a4a2a"/><path d="M24 9q8-3 14 0" stroke="#fff" opacity=".3" stroke-width="1.200" fill="none"/>';
    if (hat === 2) hw = '<path d="M18 22c0-9 6-12.500 14-12.500S46 13 46 22z" fill="' + hc + '"/><path d="M17 22h30q-3 4-14 4.500T17 22z" fill="' + shade(hc, -0.3) + '"/><circle cx="32" cy="10" r="1.600" fill="' + shade(hc, 0.3) + '"/>';
    if (hat === 3) hw = '<path d="M18 23c0-11 5.500-15 14-15s14 4 14 15z" fill="' + hc + '"/><rect x="17" y="20.500" width="30" height="5" rx="2.500" fill="' + shade(hc, -0.28) + '"/><path d="M20 22.500h24" stroke="#fff" opacity=".2" stroke-dasharray="1.600 1.600"/><circle cx="32" cy="7" r="3.200" fill="' + shade(hc, 0.25) + '"/>';
    if (hat === 4) hw = '<path d="M16 24C16 14 22 7 32 7S48 14 48 24z" fill="#4a3a2a"/><ellipse cx="32" cy="23.500" rx="19.500" ry="4.500" fill="#3a2d20"/><path d="M40 12q10-7 14-2-6 0-11 8z" fill="#c8402f"/><path d="M40 14q8-4 11-.5" stroke="#f1a090" stroke-width=".7" fill="none"/><path d="M19 21q13 3 26 0v2.500q-13 3-26 0z" fill="#b8892f"/>';
    if (hat === 5) hw = '<path d="M17 27c-1.500-12 4-17 15-17s16.500 5 15 17c-3-6-8-9-15-9s-12 3-15 9z" fill="' + hc + '"/><path d="M45.500 24q6 1 6 7-4-4-8-4z" fill="' + shade(hc, -0.2) + '"/><circle cx="46" cy="25" r="2" fill="' + shade(hc, -0.4) + '"/><path d="M22 18q6-4 14-3" stroke="#fff" opacity=".25" stroke-width="1.100" fill="none"/>';
    if (hat === 6 && !hoodUp) hw = '<g>' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { var a = Math.PI * (1.08 + i * 0.14), x = 32 + 15 * Math.cos(a), y = 28 + 16 * Math.sin(a); return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (i % 2 ? 2.2 : 2.8) + '" fill="' + ['#f6a6c1', '#fff3c4', '#ffffff', '#f6c98a'][i % 4] + '"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1" fill="#e9b84a"/>'; }).join('') + '</g>';
    if (hoodUp) hw = '<path d="M14 42C12 22 20 8 32 8s20 14 18 34c-2-8-3-12-6-15-3-5-8-8-12-8s-9 3-12 8c-3 3-4 7-6 15z" fill="' + cloth + '"/><path d="M19 30c2-8 6-12 13-12s11 4 13 12c-3-4-7-7-13-7s-10 3-13 7z" fill="' + shade(cloth, -0.55) + '" opacity=".5"/><path d="M18 14q4-5 11-6" stroke="#fff" opacity=".22" stroke-width="1.200" fill="none"/>';
    var rim = '<path d="M50 20q8 14 3 30" stroke="#dbe9ff" stroke-width="2.400" opacity=".22" fill="none" stroke-linecap="round"/>';
    px = px || 40;
    return '<svg class="va' + (gray ? ' gray' : '') + '" viewBox="0 0 64 64" width="' + px + '" height="' + px + '" aria-hidden="true" focusable="false"><defs>' +
      '<clipPath id="' + id + 'c"><circle cx="32" cy="32" r="32"/></clipPath>' +
      '<radialGradient id="' + id + 'b" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="' + bgp[0] + '"/><stop offset="1" stop-color="' + bgp[1] + '"/></radialGradient>' +
      '<radialGradient id="' + id + 's" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="' + shade(skin, 0.12) + '"/><stop offset=".75" stop-color="' + skin + '"/><stop offset="1" stop-color="' + skinD + '"/></radialGradient>' +
      '<radialGradient id="' + id + 'v" cx=".5" cy=".5" r=".7"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient></defs>' +
      '<g clip-path="url(#' + id + 'c)"><rect width="64" height="64" fill="url(#' + id + 'b)"/><circle cx="50" cy="12" r="1" fill="#fff" opacity=".7"/><circle cx="12" cy="16" r=".7" fill="#fff" opacity=".6"/>' +
      back + body + head + fr + f + hw + rim + '<rect width="64" height="64" fill="url(#' + id + 'v)"/></g></svg>';
  }

  /* ------------------------------------------------------------ TRANH VAI (viewBox 200×150) – đêm trăng u tối */
  var aid = 0;
  function sky(c1, c2, mx, my, mc, mr) {
    var id = 'rs' + (++aid);
    var s = '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'm" cx=".4" cy=".35"><stop offset="0" stop-color="#fffbe9"/><stop offset="1" stop-color="#e3d9b0"/></radialGradient>' +
      '<radialGradient id="' + id + 'h"><stop offset="0" stop-color="' + mc + '" stop-opacity=".6"/><stop offset="1" stop-color="' + mc + '" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="200" height="150" fill="url(#' + id + ')"/><circle cx="' + mx + '" cy="' + my + '" r="' + (mr * 2.6) + '" fill="url(#' + id + 'h)"/><circle cx="' + mx + '" cy="' + my + '" r="' + mr + '" fill="url(#' + id + 'm)"/>' +
      '<g fill="#fff" opacity=".7"><circle cx="20" cy="18" r=".9"/><circle cx="46" cy="34" r=".7"/><circle cx="168" cy="22" r=".9"/><circle cx="184" cy="60" r=".7"/><circle cx="12" cy="70" r=".7"/><circle cx="84" cy="12" r=".7"/></g>';
    return s;
  }
  function tree(x, y, s, fill) { return '<path d="M' + x + ' ' + (y - s * 38) + 'L' + (x + s * 9) + ' ' + (y - s * 18) + 'L' + (x + s * 5) + ' ' + (y - s * 18) + 'L' + (x + s * 12) + ' ' + (y - s * 4) + 'L' + (x + s * 4) + ' ' + (y - s * 4) + 'V' + y + 'H' + (x - s * 4) + 'V' + (y - s * 4) + 'L' + (x - s * 12) + ' ' + (y - s * 4) + 'L' + (x - s * 5) + ' ' + (y - s * 18) + 'L' + (x - s * 9) + ' ' + (y - s * 18) + 'Z" fill="' + fill + '"/>'; }
  function forest(fill, y, k) { var o = ''; for (var x = -6; x < 210; x += 16 + ((x * 7) % 9)) o += tree(x, y + ((x * 13) % 8), k * (0.8 + ((x * 11) % 5) / 10), fill); return o; }
  var ART = {
    soi: function () {
      var d = 'ge' + (++aid);
      return sky('#3a0f2c', '#07040f', 152, 36, '#ff6a5a', 20) + forest('#0b0612', 150, 1.1) +
        '<defs><linearGradient id="' + d + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa0b6"/><stop offset="1" stop-color="#3d4259"/></linearGradient><radialGradient id="' + d + 'g"><stop offset="0" stop-color="#ffc24a" stop-opacity=".8"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient></defs>' +
        '<path d="M54 64L62 18L90 44Q100 40 110 44L138 18L146 64Q156 98 130 120Q114 142 100 144Q86 142 70 120Q44 98 54 64Z" fill="url(#' + d + ')" stroke="#171a28" stroke-width="2.500" stroke-linejoin="round"/>' +
        '<path d="M64 26L84 44L68 54zM136 26L116 44L132 54z" fill="#6a2a3e"/>' +
        '<path d="M54 80l-10 8l14 2zM58 98l-12 10l16-2zM146 80l10 8l-14 2zM142 98l12 10l-16-2z" fill="#6c7288"/>' +
        '<path d="M78 40q22 10 44 0M86 52l4 8M114 52l-4 8M100 46v14" stroke="#2b2f44" stroke-width="2.200" fill="none" stroke-linecap="round"/>' +
        '<path d="M80 98Q100 84 120 98Q128 120 100 134Q72 120 80 98Z" fill="#d3d7e0"/><path d="M80 98Q100 84 120 98" fill="none" stroke="#8e94a8" stroke-width="1.500"/>' +
        '<circle cx="78" cy="70" r="20" fill="url(#' + d + 'g)"/><circle cx="122" cy="70" r="20" fill="url(#' + d + 'g)"/>' +
        '<path d="M64 70Q78 56 94 72Q78 80 64 70Z" fill="#ffb52e" stroke="#2a1008" stroke-width="2"/><path d="M136 70Q122 56 106 72Q122 80 136 70Z" fill="#ffb52e" stroke="#2a1008" stroke-width="2"/>' +
        '<path d="M79 60v20M121 60v20" stroke="#1a0a08" stroke-width="3.500" stroke-linecap="round"/><circle cx="73" cy="66" r="1.600" fill="#fff6c8"/><circle cx="115" cy="66" r="1.600" fill="#fff6c8"/>' +
        '<path d="M91 96h18l-9 11z" fill="#0d0d16"/><path d="M95 98h10" stroke="#fff" opacity=".35" stroke-width="1.500"/>' +
        '<path d="M100 106v8M82 116Q100 128 118 116" fill="none" stroke="#1a0f16" stroke-width="3" stroke-linecap="round"/><path d="M88 119l3.500 11l4-10zM112 119l-3.500 11l-4-10z" fill="#fff" stroke="#1a0f16" stroke-width="1"/>';
    },
    tientri: function () {
      var d = 'ge' + (++aid);
      return sky('#161447', '#05061c', 40, 34, '#8ad8ff', 16) + forest('#07091f', 150, 1) +
        '<defs><radialGradient id="' + d + '" cx=".4" cy=".35"><stop offset="0" stop-color="#e8fbff"/><stop offset=".45" stop-color="#6fd2ff"/><stop offset="1" stop-color="#2a3a9a"/></radialGradient><radialGradient id="' + d + 'h"><stop offset="0" stop-color="#6fd2ff" stop-opacity=".7"/><stop offset="1" stop-color="#6fd2ff" stop-opacity="0"/></radialGradient><linearGradient id="' + d + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4cc0"/><stop offset="1" stop-color="#241c6a"/></linearGradient></defs>' +
        '<path d="M48 150Q50 98 100 84Q150 98 152 150Z" fill="url(#' + d + 'r)" stroke="#0c0a30" stroke-width="2"/><path d="M100 90v60" stroke="#0c0a30" stroke-width="2" opacity=".5"/>' +
        '<path d="M72 112q-12 16-8 38h20zM128 112q12 16 8 38h-20z" fill="#3a2f96" stroke="#0c0a30" stroke-width="1.600"/>' +
        '<path d="M70 82Q68 40 100 34Q132 40 130 82Q120 68 100 68Q80 68 70 82Z" fill="#4a3cb0" stroke="#0c0a30" stroke-width="2"/><ellipse cx="100" cy="70" rx="18" ry="17" fill="#0a0a22"/>' +
        '<ellipse cx="93" cy="68" rx="3.800" ry="2.600" fill="#9ae8ff"/><ellipse cx="107" cy="68" rx="3.800" ry="2.600" fill="#9ae8ff"/><circle cx="93" cy="68" r="8" fill="#6fd2ff" opacity=".25"/><circle cx="107" cy="68" r="8" fill="#6fd2ff" opacity=".25"/>' +
        '<path d="M76 46q24-12 48 0" stroke="#f2c96a" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="100" cy="34" r="3" fill="#f2c96a"/>' +
        '<circle cx="100" cy="124" r="36" fill="url(#' + d + 'h)"/><circle cx="100" cy="122" r="19" fill="url(#' + d + ')" stroke="#d9a94a" stroke-width="2"/><path d="M88 118q6-8 14-6" stroke="#fff" stroke-width="2" fill="none" opacity=".8" stroke-linecap="round"/>' +
        '<ellipse cx="82" cy="126" rx="7" ry="5" fill="#e8c9a8"/><ellipse cx="118" cy="126" rx="7" ry="5" fill="#e8c9a8"/><path d="M86 138h28l6 12H80z" fill="#d9a94a"/>' +
        '<path d="M150 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM42 80l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#bfe8ff"/>';
    },
    baove: function () {
      var d = 'ge' + (++aid);
      return sky('#10324a', '#050d18', 152, 32, '#9ad8ff', 16) + forest('#07121c', 150, 1) +
        '<defs><linearGradient id="' + d + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe9f2"/><stop offset=".5" stop-color="#8aa3b8"/><stop offset="1" stop-color="#46607a"/></linearGradient><linearGradient id="' + d + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe796"/><stop offset="1" stop-color="#c58a1f"/></linearGradient></defs>' +
        '<path d="M44 20L156 132" stroke="#0a1620" stroke-width="12" stroke-linecap="round"/><path d="M44 20L156 132" stroke="#c6d4e0" stroke-width="7" stroke-linecap="round"/><path d="M156 20L44 132" stroke="#0a1620" stroke-width="12" stroke-linecap="round"/><path d="M156 20L44 132" stroke="#c6d4e0" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M30 40l12-8 10 14zM170 40l-12-8-10 14z" fill="url(#' + d + 'g)"/>' +
        '<path d="M100 16L148 32V82Q148 120 100 142Q52 120 52 82V32Z" fill="url(#' + d + ')" stroke="#0a1620" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M100 24L140 37V82Q140 114 100 134Q60 114 60 82V37Z" fill="none" stroke="url(#' + d + 'g)" stroke-width="3.500"/>' +
        '<path d="M100 24V134" stroke="#0a162055" stroke-width="2"/><path d="M60 82H140" stroke="#0a162055" stroke-width="2"/>' +
        '<path d="M112 50A22 22 0 1 0 112 100A17 17 0 1 1 112 50Z" fill="url(#' + d + 'g)" stroke="#6a4208" stroke-width="1.500"/>' +
        '<g fill="url(#' + d + 'g)" stroke="#6a4208" stroke-width="1"><ellipse cx="104" cy="92" rx="6" ry="5"/><circle cx="96" cy="84" r="2.400"/><circle cx="104" cy="82" r="2.400"/><circle cx="111" cy="85" r="2.400"/></g>' +
        '<circle cx="100" cy="30" r="2.600" fill="#fff6c8"/>';
    },
    phuthuy: function () {
      var d = 'ge' + (++aid);
      return sky('#2a0f4a', '#07030f', 40, 34, '#b8ff9a', 15) + forest('#0a0614', 150, 1) +
        '<defs><radialGradient id="' + d + '" cx=".5" cy=".4"><stop offset="0" stop-color="#d4ff9a"/><stop offset="1" stop-color="#3aa04a"/></radialGradient><radialGradient id="' + d + 'h"><stop offset="0" stop-color="#8aff7a" stop-opacity=".6"/><stop offset="1" stop-color="#8aff7a" stop-opacity="0"/></radialGradient><linearGradient id="' + d + 'k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a3cc0"/><stop offset="1" stop-color="#2a1560"/></linearGradient></defs>' +
        '<path d="M70 70Q60 110 76 132L90 112Z" fill="#1c0f33"/><path d="M130 70Q140 110 124 132L110 112Z" fill="#1c0f33"/>' +
        '<ellipse cx="100" cy="82" rx="18" ry="20" fill="#e8cdb0"/><path d="M82 80Q100 74 118 80" stroke="#1c0f33" stroke-width="5" fill="none"/>' +
        '<ellipse cx="93" cy="84" rx="3.200" ry="2.400" fill="#8aff7a"/><ellipse cx="107" cy="84" rx="3.200" ry="2.400" fill="#8aff7a"/><circle cx="93" cy="84" r="1" fill="#0c2a10"/><circle cx="107" cy="84" r="1" fill="#0c2a10"/><path d="M86 79q5-3 10-1M104 78q5-2 10 1" stroke="#1c0f33" stroke-width="1.500" fill="none"/>' +
        '<path d="M92 94q8 6 16 0" stroke="#8a2e4a" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="100" cy="64" rx="46" ry="10" fill="url(#' + d + 'k)" stroke="#0e0620" stroke-width="2"/><path d="M76 62Q82 34 98 14Q104 8 120 4Q112 16 118 30Q124 46 126 62Z" fill="url(#' + d + 'k)" stroke="#0e0620" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M77 58Q100 66 125 58L126 52Q100 60 76 52Z" fill="#c8402f"/><rect x="94" y="52" width="12" height="10" rx="1.500" fill="none" stroke="#f2c96a" stroke-width="2"/>' +
        '<path d="M56 118Q56 150 100 150Q144 150 144 118Z" fill="#17151f" stroke="#050408" stroke-width="2"/><ellipse cx="100" cy="118" rx="44" ry="9" fill="#2a2634" stroke="#050408" stroke-width="2"/><ellipse cx="100" cy="118" rx="38" ry="6.500" fill="url(#' + d + ')"/>' +
        '<circle cx="100" cy="112" r="40" fill="url(#' + d + 'h)"/><circle cx="88" cy="112" r="3.500" fill="#d4ffb0" stroke="#3aa04a"/><circle cx="108" cy="108" r="5" fill="#d4ffb0" stroke="#3aa04a"/><circle cx="118" cy="115" r="2.500" fill="#d4ffb0"/>' +
        '<path d="M34 128h12l-1 8q3 4 0 10H35q-3-6 0-10z" fill="#f4a0c0" stroke="#0e0620" stroke-width="1.500"/><rect x="36" y="122" width="8" height="6" fill="#d9a94a"/><path d="M154 128h12l-1 8q3 4 0 10h-10q-3-6 0-10z" fill="#9a5af0" stroke="#0e0620" stroke-width="1.500"/><rect x="156" y="122" width="8" height="6" fill="#d9a94a"/>';
    },
    thosan: function () {
      var d = 'ge' + (++aid);
      return sky('#10302c', '#04100f', 154, 34, '#ffd98a', 16) + forest('#061412', 150, 1.15) +
        '<g fill="#ffc24a"><circle cx="30" cy="104" r="2"/><circle cx="40" cy="104" r="2"/><circle cx="168" cy="100" r="1.800"/><circle cx="177" cy="100" r="1.800"/></g>' +
        '<defs><linearGradient id="' + d + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6a3a"/><stop offset="1" stop-color="#4a2f18"/></linearGradient></defs>' +
        '<path d="M50 150Q52 104 100 94Q148 104 150 150Z" fill="url(#' + d + ')" stroke="#1c1008" stroke-width="2"/><path d="M62 150L128 98" stroke="#2a1a0c" stroke-width="7"/><g fill="#e0b050"><circle cx="76" cy="136" r="2.200"/><circle cx="90" cy="124" r="2.200"/><circle cx="104" cy="112" r="2.200"/></g>' +
        '<path d="M82 96l18 12 18-12-2-8H84z" fill="#2f6a4a" stroke="#0e2018" stroke-width="1.500"/>' +
        '<ellipse cx="100" cy="76" rx="17" ry="19" fill="#d9a87c"/><path d="M84 84Q100 106 116 84Q116 96 100 100Q84 96 84 84Z" fill="#3a2a1c" opacity=".6"/>' +
        '<ellipse cx="93" cy="76" rx="3" ry="2.400" fill="#fff"/><ellipse cx="107" cy="76" rx="3" ry="2.400" fill="#fff"/><circle cx="93.500" cy="76" r="1.600" fill="#2c5a3a"/><circle cx="107.500" cy="76" r="1.600" fill="#2c5a3a"/><path d="M87 70q6-3 11 0M102 70q6-3 11 0" stroke="#2a1a0c" stroke-width="1.800" fill="none"/><path d="M95 90q5 2 10 0" stroke="#6a2a2a" stroke-width="1.800" fill="none"/>' +
        '<path d="M62 66C60 42 76 26 100 26s40 16 38 40Z" fill="#4a3a2a" stroke="#14100a" stroke-width="2"/><ellipse cx="100" cy="64" rx="46" ry="9" fill="#3a2d20" stroke="#14100a" stroke-width="2"/><path d="M68 58Q100 70 132 58V63Q100 76 68 63Z" fill="#b8892f"/>' +
        '<path d="M120 36Q150 8 176 22Q150 20 132 54Z" fill="#c8402f" stroke="#5a1a12" stroke-width="1.500"/><path d="M128 40Q148 22 166 24" stroke="#f1a090" stroke-width="1" fill="none"/>' +
        '<path d="M30 138L170 96" stroke="#14100a" stroke-width="7" stroke-linecap="round"/><path d="M30 138L170 96" stroke="#7a5230" stroke-width="4" stroke-linecap="round"/><path d="M150 102l22-6" stroke="#c6d4e0" stroke-width="3" stroke-linecap="round"/><circle cx="168" cy="97" r="1.800" fill="#e03a2a"/>';
    },
    dan: function () {
      var d = 'ge' + (++aid);
      return sky('#27386e', '#d78a4a', 154, 38, '#ffe3a0', 14) + forest('#14202e', 150, 1) +
        '<defs><radialGradient id="' + d + '" cx=".5" cy=".5"><stop offset="0" stop-color="#ffd070" stop-opacity=".9"/><stop offset="1" stop-color="#ff9a2a" stop-opacity="0"/></radialGradient><linearGradient id="' + d + 'c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a8aa8"/><stop offset="1" stop-color="#34506a"/></linearGradient></defs>' +
        '<path d="M8 130V100l24-20 24 20v30z" fill="#2a1d1a"/><path d="M4 102L32 76l28 26z" fill="#6a2a2a"/><rect x="26" y="102" width="10" height="12" fill="#ffc760"/><rect x="26" y="102" width="10" height="12" fill="#ffd98a" opacity=".5"/>' +
        '<path d="M160 20V150" stroke="#14100a" stroke-width="5" stroke-linecap="round"/><path d="M160 20V150" stroke="#8a6a3a" stroke-width="2.800" stroke-linecap="round"/><path d="M150 14q0 16 10 18q10-2 10-18M160 8v26" stroke="#c6d4e0" stroke-width="2.600" fill="none" stroke-linecap="round"/>' +
        '<path d="M52 150Q54 102 100 94Q146 102 148 150Z" fill="url(#' + d + 'c)" stroke="#0a1620" stroke-width="2"/><path d="M80 112Q100 124 120 112L124 124Q100 138 76 124Z" fill="#efe3c6"/><path d="M86 150V128h28v22" fill="#a8764a"/><path d="M92 128v-10M108 128v-10" stroke="#a8764a" stroke-width="3"/>' +
        '<ellipse cx="100" cy="76" rx="17" ry="19" fill="#f0c49a"/><ellipse cx="93" cy="77" rx="3" ry="2.400" fill="#fff"/><ellipse cx="107" cy="77" rx="3" ry="2.400" fill="#fff"/><circle cx="93.500" cy="77" r="1.600" fill="#3a2a1c"/><circle cx="107.500" cy="77" r="1.600" fill="#3a2a1c"/><path d="M87 71q6-3 11 0M102 71q6-3 11 0" stroke="#5a3a1c" stroke-width="1.800" fill="none"/><path d="M93 88q7 6 14 0" stroke="#8a2e32" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="86" cy="84" rx="3.500" ry="2" fill="#e8776a" opacity=".4"/><ellipse cx="114" cy="84" rx="3.500" ry="2" fill="#e8776a" opacity=".4"/>' +
        '<ellipse cx="100" cy="62" rx="44" ry="9" fill="#cba556" stroke="#6a4a1a" stroke-width="1.500"/><path d="M68 62Q70 36 100 34Q130 36 132 62Z" fill="#e8c778" stroke="#6a4a1a" stroke-width="1.500"/><path d="M68 56Q100 66 132 56V62Q100 72 68 62Z" fill="#8a4a2a"/>' +
        '<circle cx="42" cy="118" r="30" fill="url(#' + d + ')"/><path d="M34 104h16v22H34z" fill="#3a2a18" stroke="#14100a" stroke-width="1.500"/><rect x="36" y="107" width="12" height="16" rx="2" fill="#ffd070"/><path d="M36 104q6-10 12 0" stroke="#14100a" stroke-width="2" fill="none"/><ellipse cx="48" cy="130" rx="6" ry="5" fill="#f0c49a"/>';
    },
  };
  function art(role) { var f = ART[role] || ART.dan; return '<svg class="vart" viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + f() + '</svg>'; }


  /* ------------------------------------------------------------ HUY HIỆU BẬC (48×56) */
  var BADGE_IC = ['dan', 'dan', 'dan', 'thosan', 'tientri', 'phuthuy', 'crown', 'soi', 'soi'];
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, f2 = function (c) { return Math.max(0, Math.min(255, Math.round(c + (k > 0 ? (255 - c) * k : c * k)))); }; return '#' + ((1 << 24) + (f2(r) << 16) + (f2(g) << 8) + f2(b)).toString(16).slice(1); }
  function badge(idx, px, col, div) {
    var id = 'bg' + (++uid), hi = shade(col, 0.4), lo = shade(col, -0.35), ic = P[BADGE_IC[idx]] || P.dan, pips = '';
    for (var i = 0; i < (div || 0); i++) pips += '<circle cx="' + (24 + (i - ((div - 1) / 2)) * 8) + '" cy="50" r="2.6" fill="#fff" stroke="' + lo + '" stroke-width="1"/>';
    var wings = idx >= 7 ? '<path d="M3 14l-3 10 7 2zM45 14l3 10-7 2z" fill="' + hi + '" stroke="' + lo + '" stroke-width="1.4"/>' : '';
    var crown = idx >= 8 ? '<path d="M14 6l3 5 4-7 3 7 3-7 4 7 3-5-1 9H15z" fill="#fff3a8" stroke="#b8860f" stroke-width="1.2" stroke-linejoin="round"/>' : '';
    return '<svg class="vb" viewBox="0 0 48 56" width="' + px + '" height="' + Math.round(px * 56 / 48) + '" aria-hidden="true" focusable="false"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hi + '"/><stop offset="1" stop-color="' + lo + '"/></linearGradient></defs>' + wings +
      '<path d="M24 3l19 6v16c0 12-8 22-19 26C13 47 5 37 5 25V9z" fill="url(#' + id + ')" stroke="' + shade(col, -0.55) + '" stroke-width="2" stroke-linejoin="round"/><path d="M24 8l14 4.500v12.500c0 9-6 16.500-14 20-8-3.500-14-11-14-20V12.500z" fill="#fff" opacity=".16"/>' +
      '<g transform="translate(13 12) scale(.92)" fill="#fff" style="--cut:' + lo + '">' + ic + '</g>' + crown + pips + '</svg>';
  }

  /* ------------------------------------------------------------ KHUNG AVATAR (phủ lên avatar tròn 64, vẽ tràn ra ngoài -8) */
  function frame(id) {
    var g = '', ring = function (c1, c2, w) { return '<circle cx="32" cy="32" r="' + (32 + w / 2 - 1) + '" fill="none" stroke="url(#fg' + uid + ')" stroke-width="' + w + '"/><defs><linearGradient id="fg' + uid + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>'; };
    uid++;
    if (id === 'f_go') { g = ring('#d9a066', '#8a5a33', 5); [[8, 10], [56, 10], [8, 54], [56, 54]].forEach(function (n) { g += '<circle cx="' + n[0] + '" cy="' + n[1] + '" r="2" fill="#e8e0d0" stroke="#5a3a1c" stroke-width=".8"/>'; }); }
    else if (id === 'f_la') { g = ring('#7bd88a', '#2f9a55', 4); for (var i = 0; i < 10; i++) { var a = i * 36 * Math.PI / 180, x = 32 + Math.cos(a) * 35, y = 32 + Math.sin(a) * 35; g += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="5" ry="2.6" transform="rotate(' + (i * 36 + 90) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="' + (i % 2 ? '#52b868' : '#7fd488') + '" stroke="#256a3e" stroke-width=".8"/>'; } }
    else if (id === 'f_long') { g = ring('#ff8a85', '#c0282c', 5) + '<rect x="26" y="62" width="12" height="3" rx="1" fill="#ffc247"/><ellipse cx="32" cy="70" rx="7" ry="6.500" fill="#ee4743" stroke="#8a1a18" stroke-width="1"/><rect x="26" y="74" width="12" height="2.500" rx="1" fill="#ffc247"/><path d="M32 76.500v4" stroke="#ffc247" stroke-width="1.500"/><circle cx="32" cy="70" r="2.600" fill="#ffe08a"/>'; }
    else if (id === 'f_nanh') { g = ring('#e6ebf5', '#8a93ab', 4.500); [[-2, 12, -8, 2, 6, 6], [66, 12, 72, 2, 58, 6], [-2, 52, -8, 62, 6, 58], [66, 52, 72, 62, 58, 58]].forEach(function (f2) { g += '<path d="M' + f2[0] + ' ' + f2[1] + 'L' + f2[2] + ' ' + f2[3] + 'L' + f2[4] + ' ' + f2[5] + 'Z" fill="#f4f6fb" stroke="#6a7390" stroke-width="1"/>'; }); }
    else if (id === 'f_trang') { g = ring('#9ab4ff', '#3a4aa8', 5) + '<path d="M50 -4a11 11 0 1 0 12 14a9 9 0 1 1-12-14z" fill="#fff3b8" stroke="#b8a04a" stroke-width="1"/><path d="M6 -2l1.500 3.500 3.500 1.500-3.500 1.500L6 9 4.500 5.500 1 4l3.500-1.500z" fill="#fff"/><path d="M-4 40l1 2.400 2.400 1-2.400 1L-4 47l-1-2.600-2.400-1 2.400-1z" fill="#fff"/>'; }
    else if (id === 'f_vuong') { g = ring('#ffe27a', '#d9921a', 6) + '<path d="M14 2l4-12 7 9 7-13 7 13 7-9 4 12z" fill="#ffd24a" stroke="#9a6a08" stroke-width="1.500" stroke-linejoin="round"/><circle cx="32" cy="-6" r="2.600" fill="#ff5d6c"/><circle cx="21" cy="-1" r="2" fill="#4fe0a8"/><circle cx="43" cy="-1" r="2" fill="#5aa9ff"/>'; }
    else return '';
    return '<svg class="vf" viewBox="-12 -16 88 100" aria-hidden="true" focusable="false">' + g + '</svg>';
  }

  root.MsVec = { badge: badge, frame: frame, icon: icon, avatar: avatar, art: art, names: Object.keys(P) };
})(typeof window !== 'undefined' ? window : globalThis);

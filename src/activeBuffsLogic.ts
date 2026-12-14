import {
  GUILD_PERKS,
  getGuildGoldTierSpec,
  getGuildLevelDef,
  type GuildActiveBuffs,
  type GuildPerkId,
} from './guildLogic';

export type BuffLang = 'vi' | 'en' | 'id';

export interface ActiveBuffEquipItem {
  id: string;
  name: string;
  emoji?: string;
  customersMult?: number;
  patienceMult?: number;
  prepSpeedMult?: number;
  reputationPerDay?: number;
  maxEmployeesBonus?: number;
  qualityAdd?: number;
  speedMult?: number;
  seats?: number;
  oneMoreChance?: number;
  coldStorage?: boolean;
}

export interface ActiveBuffGuildInput {
  buffs: GuildActiveBuffs;
  activePerks?: Array<{ id: GuildPerkId; tier: number }>;
  goldEndAt?: number;
  goldTier?: number;
  guildLevel?: number;
}

export interface ActiveBuffEquipInput {
  customersMult: number;
  patienceMult: number;
  prepSpeedMult: number;
  reputationPerDay: number;
  maxEmployeesBonus: number;
  qualityAdd: number;
  seats: number;
  oneMoreChance: number;
  coldStorage: boolean;
  items?: ActiveBuffEquipItem[];
}

export interface ActiveBuffPetInput {
  id: string;
  name: string;
  emoji?: string;
  tipChanceBonus: number;
  tipAmountMult: number;
}

export interface ActiveBuffModifierInput {
  kind?: string;
  mult: number;
  untilDay: number;
  label?: string;
  categories?: string[];
  channel?: string;
  place?: string;
  campaignId?: string;
}

export interface ActiveBuffsInput {
  lang: BuffLang;
  nowMs?: number;
  day: number;
  reputation: number;
  isLunarSpecialDay?: boolean;
  currentPlace?: string;
  guild?: ActiveBuffGuildInput | null;
  equipment?: ActiveBuffEquipInput | null;
  pet?: ActiveBuffPetInput | null;
  modifiers?: ActiveBuffModifierInput[];
}

export interface BuffEntry {
  id: string;
  label: string;
  valueText: string;
  isNegative?: boolean;
}

export type BuffGroupId = 'guild' | 'equipment' | 'pet' | 'day';

export interface BuffGroup {
  id: BuffGroupId;
  title: string;
  badgeText?: string;
  items: BuffEntry[];
}

export interface SummaryMetric {
  id: string;
  label: string;
  valueText: string;
  isNegative?: boolean;
}

export interface ActiveBuffsReport {
  totalCount: number;
  positiveCount: number;
  hasNegative: boolean;
  goldHourActive: boolean;
  goldRemainingMs: number;
  summaryMetrics: SummaryMetric[];
  groups: BuffGroup[];
}

function tr(lang: BuffLang, vi: string, en: string, id: string): string {
  return lang === 'en' ? en : lang === 'id' ? id : vi;
}

export function fmtPctDelta(mult: number): string {
  const pct = Math.round((mult - 1) * 100);
  if (pct > 0) return `+${pct}%`;
  if (pct < 0) return `${pct}%`;
  return '0%';
}

export function fmtCountdownMmSs(ms: number, lang: BuffLang): string {
  const clean = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(clean / 60);
  const secs = clean % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;
    return lang === 'en' ? `${hrs}h ${remM}m` : lang === 'id' ? `${hrs}j ${remM}m` : `${hrs}g ${remM}p`;
  }
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return `${mm}:${ss}`;
}

function getGuildPerkTitle(perkId: GuildPerkId, lang: BuffLang): string {
  const p = GUILD_PERKS.find((def) => def.id === perkId);
  if (!p) return perkId;
  if (lang === 'en') {
    const enMap: Record<GuildPerkId, string> = {
      cool: 'Free Iced Tea',
      fixed: 'Utility Contract',
      prep: 'Quick Hands Prep',
      supply: 'Wholesale Co-op',
      tax: 'Guild Accountant',
      customers: 'Street Crier Speaker',
      rev: 'Guild Golden Ledger',
      tip: 'Tip Jar',
      patience: 'Extra Order',
      quality: 'Craft Academy',
      reputation: 'Good Word Spreads',
      build: 'Guild Builders',
      gold: 'Guild Golden Hour',
      lixi: 'Guild Lucky Packet',
    };
    return enMap[perkId] || p.name;
  }
  if (lang === 'id') {
    const idMap: Record<GuildPerkId, string> = {
      cool: 'Es Teh Gratis',
      fixed: 'Kontrak Listrik & Air',
      prep: 'Dapur Cekatan',
      supply: 'Belanja Grosir',
      tax: 'Akuntan Grup',
      customers: 'Pengeras Suara',
      rev: 'Buku Emas Grup',
      tip: 'Toples Tip',
      patience: 'Pesan Tambahan',
      quality: 'Akademi Racik',
      reputation: 'Kabar Baik',
      build: 'Tukang Grup',
      gold: 'Jam Emas Grup',
      lixi: 'Angpao Grup',
    };
    return idMap[perkId] || p.name;
  }
  return p.name;
}

function formatGuildPerkValue(perkId: GuildPerkId, tier: number, lang: BuffLang): string {
  const def = GUILD_PERKS.find((x) => x.id === perkId);
  const maxTier = def ? def.maxTier : 10;
  const t = Math.max(1, Math.min(maxTier, Math.floor(tier)));
  const val = def ? def.values[t - 1] ?? 0 : 0;
  switch (perkId) {
    case 'customers':
      return `+${val}% ${tr(lang, 'khách', 'guests', 'tamu')}`;
    case 'cool':
      return `+${val}% ${tr(lang, 'kiên nhẫn', 'patience', 'sabar')}`;
    case 'patience':
      return `+${val}% ${tr(lang, 'gọi thêm món', 'extra order', 'pesan tambah')}`;
    case 'tip':
      return `+${val}% ${tr(lang, 'tỉ lệ tip', 'tip rate', 'peluang tip')} · +${Math.round(val * 1.5)}% ${tr(lang, 'tiền tip', 'tip amt', 'nominal tip')}`;
    case 'prep':
      return `+${val}% ${tr(lang, 'tốc độ', 'speed', 'cepat')}`;
    case 'reputation':
      return `+${val.toFixed(2).replace(/0$/, '')} ${tr(lang, 'uy tín/ngày', 'rep/day', 'rep/hari')}`;
    case 'fixed':
      return `−${val}% ${tr(lang, 'điện nước', 'upkeep', 'biaya')}`;
    case 'tax':
      return `−${val}% ${tr(lang, 'thuế', 'tax', 'pajak')}`;
    case 'rev':
      return `+${val}% ${tr(lang, 'doanh thu', 'revenue', 'omzet')}`;
    case 'quality':
      return `+${val}% ${tr(lang, 'chất lượng', 'quality', 'kualitas')}`;
    default:
      return '';
  }
}

function formatEquipEffects(item: ActiveBuffEquipItem, lang: BuffLang): string {
  const parts: string[] = [];
  if (item.customersMult && item.customersMult !== 1) {
    parts.push(`${fmtPctDelta(item.customersMult)} ${tr(lang, 'khách', 'guests', 'tamu')}`);
  }
  if (item.patienceMult && item.patienceMult !== 1) {
    parts.push(`${fmtPctDelta(item.patienceMult)} ${tr(lang, 'kiên nhẫn', 'patience', 'sabar')}`);
  }
  if (item.prepSpeedMult && item.prepSpeedMult !== 1) {
    parts.push(`${fmtPctDelta(item.prepSpeedMult)} ${tr(lang, 'làm món', 'prep', 'olah')}`);
  }
  if (item.speedMult && item.speedMult > 1) {
    parts.push(`${fmtPctDelta(item.speedMult)} ${tr(lang, 'tốc độ', 'speed', 'cepat')}`);
  }
  if (item.qualityAdd && item.qualityAdd > 0) {
    parts.push(`+${Math.round(item.qualityAdd * 100)}% ${tr(lang, 'chất lượng', 'quality', 'kualitas')}`);
  }
  if (item.reputationPerDay && item.reputationPerDay > 0) {
    parts.push(`+${item.reputationPerDay.toFixed(1).replace(/\.0$/, '')} ${tr(lang, 'uy tín/ngày', 'rep/day', 'rep/hari')}`);
  }
  if (item.seats && item.seats > 0) {
    parts.push(`+${Math.round(item.seats)} ${tr(lang, 'chỗ ngồi', 'seats', 'kursi')}`);
  }
  if (item.oneMoreChance && item.oneMoreChance > 0) {
    parts.push(`+${Math.round(item.oneMoreChance * 100)}% ${tr(lang, 'gọi thêm', 'reorder', 'pesan lagi')}`);
  }
  if (item.maxEmployeesBonus && item.maxEmployeesBonus > 0) {
    parts.push(`+${Math.round(item.maxEmployeesBonus)} ${tr(lang, 'chỗ NV', 'staff cap', 'slot staf')}`);
  }
  if (item.coldStorage) {
    parts.push(tr(lang, 'Giữ lạnh', 'Cold storage', 'Pendingin'));
  }
  return parts.join(' · ');
}

export function buildActiveBuffsReport(input: ActiveBuffsInput): ActiveBuffsReport {
  const lang = input.lang || 'vi';
  const nowMs = input.nowMs ?? Date.now();
  const day = Math.max(1, Math.floor(Number(input.day) || 1));
  const place = input.currentPlace || 'main';
  const groups: BuffGroup[] = [];

  let totalCustomersMult = 1;
  let totalPatienceMult = 1;
  let totalPrepSpeedMult = 1;
  let totalTipChanceBonus = 0;
  let totalTipAmountMult = 1;
  let totalRepPerDay = 0;
  let totalQualityAdd = 0;
  let totalSeats = 0;
  let totalOneMoreChance = 0;

  let positiveCount = 0;
  let hasNegative = false;

  // 1. HỘI NHÓM & GIỜ VÀNG
  const guildItems: BuffEntry[] = [];
  const gb = input.guild?.buffs;
  const goldEndAt = Number(input.guild?.goldEndAt) || 0;
  const goldTier = Math.max(1, Math.min(10, Math.floor(Number(input.guild?.goldTier || gb?.goldHourTier || 1))));
  const goldHourActive = Boolean(gb?.goldHourActive && goldEndAt > nowMs);
  const goldRemainingMs = goldHourActive ? Math.max(0, goldEndAt - nowMs) : 0;

  let totalFixedCostCutPct = 0;
  let totalTaxCutPct = 0;
  let totalRevenueBonusPct = 0;

  if (gb) {
    if (gb.buffsEligible === false) {
      guildItems.push({
        id: 'guild_paused',
        label: tr(lang, '⏸️ Buff Hội đang tạm dừng', '⏸️ Guild Buffs Paused', '⏸️ Buff Grup Dijeda'),
        valueText: tr(
          lang,
          'Tuần trước < 150đ · tích đủ 150đ tuần này để mở lại từ tuần sau',
          'Last wk < 150 pts · reach 150 pts this wk for next week',
          'Minggu lalu < 150 poin · capai 150 poin untuk minggu depan',
        ),
        isNegative: true,
      });
      hasNegative = true;
    } else {
      if (gb.customersMult > 1) totalCustomersMult *= gb.customersMult;
      if (gb.patienceMult > 1) totalPatienceMult *= gb.patienceMult;
      if (gb.prepSpeedMult > 1) totalPrepSpeedMult *= gb.prepSpeedMult;
      if (gb.tipChanceBonus > 0) totalTipChanceBonus += gb.tipChanceBonus;
      if (gb.tipAmountMult > 1) totalTipAmountMult *= gb.tipAmountMult;
      if (gb.reputationPerDay > 0) totalRepPerDay += gb.reputationPerDay;
      if (gb.fixedCostCutPct > 0) totalFixedCostCutPct += gb.fixedCostCutPct;
      if (gb.taxCutPct > 0) totalTaxCutPct += gb.taxCutPct;
      if (gb.revenueBonusPct > 0) totalRevenueBonusPct += gb.revenueBonusPct;
      if (gb.qualityAddBonus > 0) totalQualityAdd += gb.qualityAddBonus;
      if (gb.oneMoreChanceBonus > 0) totalOneMoreChance += gb.oneMoreChanceBonus;

      if (goldHourActive) {
        const gSpec = getGuildGoldTierSpec(goldTier);
        const tipAmtPct = Math.round(gSpec.tipPct * 1.5);
        guildItems.push({
          id: 'guild_gold',
          label: `${tr(lang, '✨ Giờ Vàng Hội', '✨ Guild Golden Hour', '✨ Jam Emas Grup')} (${tr(lang, 'Bậc ', 'T', 'T')}${goldTier})`,
          valueText: `+${gSpec.customersPct}% ${tr(lang, 'khách', 'guests', 'tamu')} · +${gSpec.tipPct}%/+${tipAmtPct}% ${tr(lang, 'tip', 'tip', 'tip')}`,
        });
        positiveCount++;
      }

      const guildLv = Math.floor(Number(input.guild?.guildLevel) || 0);
      if (guildLv >= 1) {
        const lvDef = getGuildLevelDef(guildLv);
        const lvParts: string[] = [];
        if (lvDef.passiveBuff.customersPct > 0) lvParts.push(`+${lvDef.passiveBuff.customersPct}% ${tr(lang, 'khách', 'guests', 'tamu')}`);
        if (lvDef.passiveBuff.patiencePct > 0) lvParts.push(`+${lvDef.passiveBuff.patiencePct}% ${tr(lang, 'kiên nhẫn', 'patience', 'sabar')}`);
        if (lvDef.passiveBuff.tipPct > 0) lvParts.push(`+${lvDef.passiveBuff.tipPct}% ${tr(lang, 'tip', 'tip', 'tip')}`);
        if (lvParts.length > 0) {
          guildItems.push({
            id: 'guild_level_passive',
            label: `${tr(lang, 'Cấp Hội', 'Guild Lv.', 'Level Grup')} ${lvDef.level}`,
            valueText: lvParts.join(' · '),
          });
          positiveCount++;
        }
      }

      const activePerks = Array.isArray(input.guild?.activePerks) ? input.guild!.activePerks : [];
      for (const ap of activePerks) {
        if (!ap || !(ap.tier > 0) || ap.id === 'gold') continue;
        guildItems.push({
          id: `guild_${ap.id}`,
          label: `${getGuildPerkTitle(ap.id, lang)} (${tr(lang, 'Cấp ', 'Lv.', 'Lv.')}${ap.tier})`,
          valueText: formatGuildPerkValue(ap.id, ap.tier, lang),
        });
        positiveCount++;
      }

      // Fallback when detailed perk array & guildLevel weren't provided but aggregated guild buffs are active
      if (activePerks.length === 0 && guildLv <= 0) {
        const gSpec = getGuildGoldTierSpec(goldTier);
        const baseCust = goldHourActive ? gb.customersMult / (1 + gSpec.customersPct / 100) : gb.customersMult;
        const baseTipChance = goldHourActive ? Math.max(0, gb.tipChanceBonus - gSpec.tipPct / 100) : gb.tipChanceBonus;
        if (baseCust > 1.001) {
          guildItems.push({
            id: 'guild_cust',
            label: getGuildPerkTitle('customers', lang),
            valueText: `${fmtPctDelta(baseCust)} ${tr(lang, 'khách', 'guests', 'tamu')}`,
          });
          positiveCount++;
        }
        if (gb.patienceMult > 1.001) {
          guildItems.push({
            id: 'guild_pat',
            label: getGuildPerkTitle('cool', lang),
            valueText: `${fmtPctDelta(gb.patienceMult)} ${tr(lang, 'kiên nhẫn', 'patience', 'sabar')}`,
          });
          positiveCount++;
        }
        if (gb.oneMoreChanceBonus > 0.001) {
          guildItems.push({
            id: 'guild_onemore',
            label: getGuildPerkTitle('patience', lang),
            valueText: `+${Math.round(gb.oneMoreChanceBonus * 1000) / 10}% ${tr(lang, 'gọi thêm món', 'extra order', 'pesan tambah')}`,
          });
          positiveCount++;
        }
        if (baseTipChance > 0.001 || gb.tipAmountMult > 1.001) {
          guildItems.push({
            id: 'guild_tip',
            label: getGuildPerkTitle('tip', lang),
            valueText: `+${Math.round(baseTipChance * 100)}% ${tr(lang, 'tỉ lệ', 'rate', 'peluang')} · ${fmtPctDelta(gb.tipAmountMult)} ${tr(lang, 'tip', 'tip', 'tip')}`,
          });
          positiveCount++;
        }
        if (gb.prepSpeedMult > 1.001) {
          guildItems.push({
            id: 'guild_prep',
            label: getGuildPerkTitle('prep', lang),
            valueText: `${fmtPctDelta(gb.prepSpeedMult)} ${tr(lang, 'tốc độ', 'speed', 'cepat')}`,
          });
          positiveCount++;
        }
        if (gb.reputationPerDay > 0.001) {
          guildItems.push({
            id: 'guild_rep',
            label: getGuildPerkTitle('reputation', lang),
            valueText: `+${gb.reputationPerDay.toFixed(1)} ${tr(lang, 'uy tín/ngày', 'rep/day', 'rep/hari')}`,
          });
          positiveCount++;
        }
        if (gb.fixedCostCutPct > 0.001) {
          guildItems.push({
            id: 'guild_fixed',
            label: getGuildPerkTitle('fixed', lang),
            valueText: `−${gb.fixedCostCutPct}% ${tr(lang, 'điện nước', 'upkeep', 'biaya')}`,
          });
          positiveCount++;
        }
        if (gb.taxCutPct > 0.001) {
          guildItems.push({
            id: 'guild_tax',
            label: getGuildPerkTitle('tax', lang),
            valueText: `−${gb.taxCutPct}% ${tr(lang, 'thuế', 'tax', 'pajak')}`,
          });
          positiveCount++;
        }
        if (gb.revenueBonusPct > 0.001) {
          guildItems.push({
            id: 'guild_rev',
            label: getGuildPerkTitle('rev', lang),
            valueText: `+${gb.revenueBonusPct}% ${tr(lang, 'doanh thu', 'revenue', 'omzet')}`,
          });
          positiveCount++;
        }
        if (gb.qualityAddBonus > 0.001) {
          guildItems.push({
            id: 'guild_quality',
            label: getGuildPerkTitle('quality', lang),
            valueText: `+${Math.round(gb.qualityAddBonus * 100)}% ${tr(lang, 'chất lượng', 'quality', 'kualitas')}`,
          });
          positiveCount++;
        }
      }
    }
  }

  if (guildItems.length > 0) {
    groups.push({
      id: 'guild',
      title: tr(lang, 'Hội Nhóm Cộng Đồng', 'Community Guild', 'Grup Komunitas'),
      badgeText: goldHourActive ? fmtCountdownMmSs(goldRemainingMs, lang) : undefined,
      items: guildItems,
    });
  }

  // 2. THIẾT BỊ & TRANG BỊ TIỆM
  const equip = input.equipment;
  const equipItems: BuffEntry[] = [];
  if (equip) {
    if (equip.customersMult > 1) totalCustomersMult *= equip.customersMult;
    if (equip.patienceMult > 1) totalPatienceMult *= equip.patienceMult;
    if (equip.prepSpeedMult > 1) totalPrepSpeedMult *= equip.prepSpeedMult;
    if (equip.reputationPerDay > 0) totalRepPerDay += equip.reputationPerDay;
    if (equip.qualityAdd > 0) totalQualityAdd += equip.qualityAdd;
    if (equip.seats > 0) totalSeats += Math.round(equip.seats);
    if (equip.oneMoreChance > 0) totalOneMoreChance += equip.oneMoreChance;

    const rawItems = Array.isArray(equip.items) ? equip.items : [];
    for (const item of rawItems) {
      const txt = formatEquipEffects(item, lang);
      if (!txt) continue;
      equipItems.push({
        id: `eq_${item.id}`,
        label: item.emoji ? `${item.emoji} ${item.name}` : item.name,
        valueText: txt,
      });
      positiveCount++;
    }

    if (rawItems.length === 0) {
      if (equip.customersMult > 1.001) {
        equipItems.push({
          id: 'eq_cust',
          label: tr(lang, 'Thu hút khách', 'Customer draw', 'Tarik pelanggan'),
          valueText: fmtPctDelta(equip.customersMult),
        });
        positiveCount++;
      }
      if (equip.patienceMult > 1.001) {
        equipItems.push({
          id: 'eq_pat',
          label: tr(lang, 'Kiên nhẫn khách', 'Guest patience', 'Kesabaran tamu'),
          valueText: fmtPctDelta(equip.patienceMult),
        });
        positiveCount++;
      }
      if (equip.prepSpeedMult > 1.001) {
        equipItems.push({
          id: 'eq_prep',
          label: tr(lang, 'Tốc độ chuẩn bị', 'Prep speed', 'Kecepatan olah'),
          valueText: fmtPctDelta(equip.prepSpeedMult),
        });
        positiveCount++;
      }
      if (equip.qualityAdd > 0.001) {
        equipItems.push({
          id: 'eq_qual',
          label: tr(lang, 'Chất lượng món', 'Dish quality', 'Kualitas menu'),
          valueText: `+${Math.round(equip.qualityAdd * 100)}%`,
        });
        positiveCount++;
      }
      if (equip.seats > 0) {
        equipItems.push({
          id: 'eq_seats',
          label: tr(lang, 'Chỗ ngồi ăn tại quán', 'Dine-in seats', 'Kursi makan'),
          valueText: `+${Math.round(equip.seats)}`,
        });
        positiveCount++;
      }
      if (equip.oneMoreChance > 0.001) {
        equipItems.push({
          id: 'eq_onemore',
          label: tr(lang, 'Gọi thêm món', 'Reorder chance', 'Pesan lagi'),
          valueText: `+${Math.round(equip.oneMoreChance * 100)}%`,
        });
        positiveCount++;
      }
      if (equip.reputationPerDay > 0.001) {
        equipItems.push({
          id: 'eq_rep',
          label: tr(lang, 'Uy tín mỗi ngày', 'Daily reputation', 'Reputasi harian'),
          valueText: `+${equip.reputationPerDay.toFixed(1).replace(/\.0$/, '')}`,
        });
        positiveCount++;
      }
      if (equip.coldStorage) {
        equipItems.push({
          id: 'eq_cold',
          label: tr(lang, 'Bảo quản lạnh', 'Cold storage', 'Pendingin'),
          valueText: tr(lang, 'Đang chạy', 'Active', 'Aktif'),
        });
        positiveCount++;
      }
    }
  }

  if (equipItems.length > 0) {
    groups.push({
      id: 'equipment',
      title: tr(lang, 'Thiết bị & Tiệm', 'Shop Equipment', 'Peralatan Toko'),
      badgeText: `${equipItems.length}`,
      items: equipItems,
    });
  }

  // 3. THÚ CƯNG
  const petItems: BuffEntry[] = [];
  if (input.pet) {
    if (input.pet.tipChanceBonus > 0) totalTipChanceBonus += input.pet.tipChanceBonus;
    if (input.pet.tipAmountMult > 1) totalTipAmountMult *= input.pet.tipAmountMult;
    const tipParts: string[] = [];
    if (input.pet.tipChanceBonus > 0) {
      tipParts.push(`+${Math.round(input.pet.tipChanceBonus * 100)}% ${tr(lang, 'tỉ lệ', 'rate', 'peluang')}`);
    }
    if (input.pet.tipAmountMult > 1) {
      tipParts.push(`×${input.pet.tipAmountMult.toFixed(2).replace(/\.?0+$/, '')} ${tr(lang, 'tiền tip', 'tip', 'tip')}`);
    }
    petItems.push({
      id: `pet_${input.pet.id}`,
      label: input.pet.emoji ? `${input.pet.emoji} ${input.pet.name}` : input.pet.name,
      valueText: tipParts.join(' · '),
    });
    positiveCount++;
  }

  if (petItems.length > 0) {
    groups.push({
      id: 'pet',
      title: tr(lang, 'Thú cưng', 'Shop Pet', 'Hewan Toko'),
      items: petItems,
    });
  }

  // 4. HÔM NAY, SỰ KIỆN & UY TÍN
  const dayItems: BuffEntry[] = [];
  if (input.isLunarSpecialDay) {
    totalCustomersMult *= 1.2;
    dayItems.push({
      id: 'day_lunar',
      label: tr(lang, '🏮 Ngày Rằm / Mùng 1', '🏮 1st / 15th Lunar Day', '🏮 Hari Purnama / Bulan Baru'),
      valueText: `+20% ${tr(lang, 'khách', 'guests', 'tamu')}`,
    });
    positiveCount++;
  }

  const mods = Array.isArray(input.modifiers) ? input.modifiers : [];
  mods.forEach((mod, idx) => {
    if (!mod || Number(mod.untilDay) < day) return;
    if (mod.place && mod.place !== place) return;
    const mult = Number(mod.mult);
    if (!Number.isFinite(mult) || Math.abs(mult - 1) < 0.005) return;
    const isNeg = mult < 1;
    // Matches Ude() in game.js: category-scoped modifiers apply at 50% weight to overall traffic, while category menu demand sees full mult
    if (mod.channel !== 'app' && (!mod.kind || mod.kind === 'demand')) {
      const effectiveTrafficMult = mod.categories && mod.categories.length > 0 ? 1 + (mult - 1) * 0.5 : mult;
      totalCustomersMult *= effectiveTrafficMult;
    }
    const rawLabel = (mod.label || '').trim() || tr(lang, 'Biến động trong ngày', 'Daily modifier', 'Efek harian');
    const cleanLabel = rawLabel.replace(/\s*\([+-]?\d+%\s*[^)]*\)\s*$/u, '').trim() || rawLabel;
    const scopeSuffix =
      mod.categories && mod.categories.length > 0
        ? tr(lang, 'nhóm món', 'select items', 'menu tertentu')
        : tr(lang, 'khách', 'demand', 'pelanggan');
    dayItems.push({
      id: `mod_${idx}`,
      label: cleanLabel,
      valueText: `${fmtPctDelta(mult)} ${scopeSuffix}`,
      isNegative: isNeg,
    });
    if (isNeg) hasNegative = true;
    else positiveCount++;
  });

  // Reputation multiplier: Wde(rep) = 0.6 + (rep/100)*1.0 (baseline 1.00x at rep 40)
  const cleanRep = Math.max(0, Math.min(100, Number(input.reputation) || 0));
  const repCustMult = 0.6 + (cleanRep / 100) * 1.0;
  const repPatMult = 0.88 + (cleanRep / 100) * 0.4;
  if (cleanRep > 40) {
    totalCustomersMult *= repCustMult;
    totalPatienceMult *= repPatMult;
    dayItems.push({
      id: 'day_rep',
      label: `${tr(lang, '⭐ Uy tín tiệm', '⭐ Reputation', '⭐ Reputasi')} (${Math.round(cleanRep)}/100)`,
      valueText: `${fmtPctDelta(repCustMult)} ${tr(lang, 'khách', 'guests', 'tamu')} · ${fmtPctDelta(repPatMult)} ${tr(lang, 'kiên nhẫn', 'patience', 'sabar')}`,
    });
    positiveCount++;
  } else if (cleanRep < 40) {
    totalCustomersMult *= repCustMult;
    totalPatienceMult *= repPatMult;
    dayItems.push({
      id: 'day_rep_low',
      label: `${tr(lang, 'Uy tín tiệm', 'Reputation', 'Reputasi')} (${Math.round(cleanRep)}/100)`,
      valueText: `${fmtPctDelta(repCustMult)} ${tr(lang, 'khách', 'guests', 'tamu')}`,
      isNegative: true,
    });
    hasNegative = true;
  }

  if (dayItems.length > 0) {
    groups.push({
      id: 'day',
      title: tr(lang, 'Hôm nay & Uy tín', 'Today & Reputation', 'Hari Ini & Reputasi'),
      items: dayItems,
    });
  }

  // Build Summary Metrics (only non-neutral aggregated stats)
  const summaryMetrics: SummaryMetric[] = [];
  if (Math.abs(totalCustomersMult - 1) >= 0.005) {
    summaryMetrics.push({
      id: 'sum_cust',
      label: tr(lang, 'Khách ghé', 'Customer Flow', 'Pengunjung'),
      valueText: `${fmtPctDelta(totalCustomersMult)} (×${totalCustomersMult.toFixed(2)})`,
      isNegative: totalCustomersMult < 1,
    });
  }
  if (Math.abs(totalPatienceMult - 1) >= 0.005) {
    summaryMetrics.push({
      id: 'sum_pat',
      label: tr(lang, 'Kiên nhẫn', 'Patience', 'Kesabaran'),
      valueText: `${fmtPctDelta(totalPatienceMult)} (×${totalPatienceMult.toFixed(2)})`,
      isNegative: totalPatienceMult < 1,
    });
  }
  if (totalPrepSpeedMult > 1.005) {
    summaryMetrics.push({
      id: 'sum_prep',
      label: tr(lang, 'Tốc độ làm', 'Prep Speed', 'Kecepatan'),
      valueText: fmtPctDelta(totalPrepSpeedMult),
    });
  }
  if (totalTipChanceBonus > 0.001 || totalTipAmountMult > 1.005) {
    const tParts: string[] = [];
    if (totalTipChanceBonus > 0.001) tParts.push(`+${Math.round(totalTipChanceBonus * 100)}%`);
    if (totalTipAmountMult > 1.005) tParts.push(`×${totalTipAmountMult.toFixed(2).replace(/\.?0+$/, '')}`);
    summaryMetrics.push({
      id: 'sum_tip',
      label: tr(lang, 'Tiền Tip', 'Tips', 'Tip Tamu'),
      valueText: tParts.join(' · '),
    });
  }
  if (totalRepPerDay > 0.01) {
    summaryMetrics.push({
      id: 'sum_rep',
      label: tr(lang, 'Uy tín/ngày', 'Rep / day', 'Rep / hari'),
      valueText: `+${totalRepPerDay.toFixed(1).replace(/\.0$/, '')}`,
    });
  }
  if (totalQualityAdd > 0.005) {
    summaryMetrics.push({
      id: 'sum_qual',
      label: tr(lang, 'Chất lượng', 'Quality', 'Kualitas'),
      valueText: `+${Math.round(totalQualityAdd * 100)}%`,
    });
  }
  if (totalSeats > 0) {
    summaryMetrics.push({
      id: 'sum_seats',
      label: tr(lang, 'Chỗ ngồi', 'Seats', 'Kursi'),
      valueText: `+${totalSeats}`,
    });
  }
  if (totalOneMoreChance > 0.005) {
    summaryMetrics.push({
      id: 'sum_reorder',
      label: tr(lang, 'Gọi thêm', 'Reorder', 'Pesan lagi'),
      valueText: `+${Math.round(totalOneMoreChance * 100)}%`,
    });
  }
  if (totalFixedCostCutPct > 0.05) {
    summaryMetrics.push({
      id: 'sum_fixed_cut',
      label: tr(lang, 'Điện nước', 'Upkeep', 'Biaya tetap'),
      valueText: `−${totalFixedCostCutPct}%`,
    });
  }
  if (totalTaxCutPct > 0.05) {
    summaryMetrics.push({
      id: 'sum_tax_cut',
      label: tr(lang, 'Thuế', 'Tax', 'Pajak'),
      valueText: `−${totalTaxCutPct}%`,
    });
  }
  if (totalRevenueBonusPct > 0.05) {
    summaryMetrics.push({
      id: 'sum_rev_bonus',
      label: tr(lang, 'Thưởng doanh thu', 'Rev Bonus', 'Bonus Omzet'),
      valueText: `+${totalRevenueBonusPct}%`,
    });
  }

  const totalCount = positiveCount;
  return {
    totalCount,
    positiveCount,
    hasNegative,
    goldHourActive,
    goldRemainingMs,
    summaryMetrics,
    groups,
  };
}

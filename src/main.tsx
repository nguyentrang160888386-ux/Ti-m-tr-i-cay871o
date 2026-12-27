import './antiCheat';
import './overlayLifecycle';
import './index.css';
import './firebaseCloud';
// Tạm tắt 2 minigame buổi tối hàng ngày (Đuổi Hình Bắt Chữ 22:00 & Đua Thú 20:00):
// import './drawEventEngine';
// import './raceEventEngine';
// Tạm ngắt kết nối Phố game: import './arcadeEngine';
import './templeEngine';
import './translations_id';
import './coupleUI';
import './friendsUI';
import './wardrobeUI';
import './homeUI';
import './visitUI';
import './guildUI';
import './guildTutorial';
import './gameplayTutorial';
import './activeBuffsUI';
import './xmasEventUI';
import './blockPuzzlePromoUI';
import './adminInspectUI';
import * as taxEnforcementLogic from './taxEnforcementLogic';
if (typeof window !== 'undefined') {
  (window as any).__TTC_TAX_ENFORCE = taxEnforcementLogic;
}
import './comboAAddon.js';
import './game.js';

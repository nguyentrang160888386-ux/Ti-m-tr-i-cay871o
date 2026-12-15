import './antiCheat';
import './overlayLifecycle';
import './index.css';
import './firebaseCloud';
import './drawEventEngine';
import './raceEventEngine';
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
import './adminInspectUI';
import * as taxEnforcementLogic from './taxEnforcementLogic';
if (typeof window !== 'undefined') {
  (window as any).__TTC_TAX_ENFORCE = taxEnforcementLogic;
}
import './comboAAddon.js';
import './game.js';

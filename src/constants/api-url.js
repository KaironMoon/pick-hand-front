const API_URL = "";

const AUTH_API = {
  LOGIN: "/api/v1/auth/login",
  ME: "/api/v1/auth/me",
  STOP_IMPERSONATING: "/api/v1/auth/impersonate/stop",
};

const USERS_API = {
  BASE: "/api/v1/users",
  PROFILE: "/api/v1/users/profile",
  DETAIL: (id) => `/api/v1/users/${id}`,
  IMPERSONATE: (id) => `/api/v1/users/${id}/impersonate`,
  EMERGENCY_STOP: (id) => `/api/v1/users/${id}/emergency-stop`,
  ROULETTE_KEEPER_STOP: (id) => `/api/v1/users/${id}/roulette-keeper/stop`,
};

const SETTINGS_API = {
  BASE: "/api/v1/settings",
  GAME_START: "/api/v1/settings/game/start",
  GAME_END: "/api/v1/settings/game/end",
  GAME_PAUSE: "/api/v1/settings/game/pause",
  GAME_RESUME: "/api/v1/settings/game/resume",
  GAME_STATUS: "/api/v1/settings/game/status",
};

const HB_SETTINGS_API = {
  BASE: "/api/v1/hb/settings",
  GAME_PAUSE: "/api/v1/hb/settings/game/pause",
  GAME_RESUME: "/api/v1/hb/settings/game/resume",
  GAME_STATUS: "/api/v1/hb/settings/game/status",
};

const HB_GAMES_API = {
  START: "/api/v1/hb/games/start",
  ROUND: "/api/v1/hb/games/round",
  ENDING: "/api/v1/hb/games/ending",
  END: "/api/v1/hb/games/end",
  NEXT: "/api/v1/hb/games/next",
  LAST_ACTIVE: "/api/v1/hb/games/last-active",
  LAST_ROUND: (id) => `/api/v1/hb/games/${id}/last-round`,
  STATE: (id) => `/api/v1/hb/games/${id}/state`,
  NICKNAMES: "/api/v1/hb/games/nicknames",
};

const GH_SETTINGS_API = {
  BASE: "/api/v1/gh/settings",
  GAME_PAUSE: "/api/v1/gh/settings/game/pause",
  GAME_RESUME: "/api/v1/gh/settings/game/resume",
  GAME_STATUS: "/api/v1/gh/settings/game/status",
};

const GH_GAMES_API = {
  START: "/api/v1/gh/games/start",
  ROUND: "/api/v1/gh/games/round",
  END: "/api/v1/gh/games/end",
  SLOTS: "/api/v1/gh/games/slots",
  GROUP_SETTINGS: (board) => `/api/v1/gh/games/group-settings/${board}`,
  HZ_SETTINGS: "/api/v1/gh/games/hz-settings",
  GEUMGANG_SETTINGS: "/api/v1/gh/games/geumgang-settings",
  SLOT_PICK_SOURCE: (slotNo) => `/api/v1/gh/games/slots/${slotNo}/pick-source`,
  AUTO_TOTAL_RESET: "/api/v1/gh/games/auto-total/reset",
  MANUAL_STRATEGY: (id) => `/api/v1/gh/games/${id}/manual-strategy`,
  BET_PAUSE: (id) => `/api/v1/gh/games/${id}/bet-pause`,
  BET_PAUSE_SETTINGS: (id) => `/api/v1/gh/games/${id}/bet-pause/settings`,
  SLOT_CLOSE: (slotNo) => `/api/v1/gh/games/slots/${slotNo}/close`,
  NEXT: "/api/v1/gh/games/next",
  LAST_ACTIVE: "/api/v1/gh/games/last-active",
  PATTERN_STATS: "/api/v1/gh/games/pattern-stats",
  TN999_PATTERN: "/api/v1/gh/games/tn999-pattern",
  PATTERN_COMPARE: "/api/v1/gh/games/pattern-stats/compare",
  SHUFFLE_STATUS: (id) => `/api/v1/gh/games/${id}/shuffle-shoe`,
  SHUFFLE_SHOE: "/api/v1/gh/games/shuffle-shoe",
  SHOE_COPY_PROCESS: "/api/v1/gh/games/shoe-copy/process",
  SHOE_COPY_PROGRESS: (id) => `/api/v1/gh/games/${id}/shoe-copy-progress`,
  SHOE_COPY_PREVIEW: (id) => `/api/v1/gh/games/shoe-copy/${id}`,
  SHOE_SEARCH: "/api/v1/gh/games/shoe-search",
  REPLAY: (id) => `/api/v1/gh/games/replay/${id}`,
  ROUND_LABOUCHERE: (id, round) => `/api/v1/gh/games/${id}/rounds/${round}/labouchere`,
  LAST_ROUND: (id) => `/api/v1/gh/games/${id}/last-round`,
  STATE: (id) => `/api/v1/gh/games/${id}/state`,
  NC_REF_RANDOM: "/api/v1/gh/games/nc-ref/random",
  NC_REF: (id) => `/api/v1/gh/games/${id}/nc-ref`,
  CRUISE_RESET: (id) => `/api/v1/gh/games/${id}/cruise-reset`,
  CRUISE_PAUSE_TOGGLE: (id) => `/api/v1/gh/games/${id}/cruise-pause-toggle`,
  LABOUCHERE_RESET: (id) => `/api/v1/gh/games/${id}/labouchere-reset`,
  LABOUCHERE_PAUSE_TOGGLE: (id) => `/api/v1/gh/games/${id}/labouchere-pause-toggle`,
  LABOUCHERE_HIT: (id) => `/api/v1/gh/games/${id}/labouchere-hit`,
  LABOUCHERE_MISS: (id) => `/api/v1/gh/games/${id}/labouchere-miss`,
};

const USER_BET_SETTINGS_API = {
  MANUAL_SIGNALS: "/api/v1/gh/manual-pick-signals",
  ADMIN_MANUAL_SIGNALS: (userId) => `/api/v1/gh/manual-pick-signals/users/${userId}`,
  GET: (gameType) => `/api/v1/user-settings/${gameType}`,
  SAVE: (gameType) => `/api/v1/user-settings/${gameType}`,
  ADMIN_GET_GH: (userId) => `/api/v1/user-settings/admin/${userId}/gh`,
  ADMIN_SAVE_GH: (userId) => `/api/v1/user-settings/admin/${userId}/gh`,
  SAVE_GH_SETUP: "/api/v1/user-settings/gh/setup",
  GH_MARTIN_Z2: "/api/v1/user-settings/gh/martin-z2",
  GH_FRONT_BETTING: "/api/v1/user-settings/gh/front-betting",
  COPY_GH: "/api/v1/user-settings/gh/copy",
  GH_PICK_SETS: "/api/v1/user-settings/gh/pick-sets",
  GH_LABOUCHERE_SEQUENCE: "/api/v1/user-settings/gh/labouchere-sequence",
};

const NC_GAMES_API = {
  START: "/api/v1/nc/games/start",
  ROUND: "/api/v1/nc/games/round",
  ENDING: "/api/v1/nc/games/ending",
  END: "/api/v1/nc/games/end",
  NEXT: "/api/v1/nc/games/next",
  LAST_ACTIVE: "/api/v1/nc/games/last-active",
  LAST_ROUND: (id) => `/api/v1/nc/games/${id}/last-round`,
  STATE: (id) => `/api/v1/nc/games/${id}/state`,
};

const NC2_GAMES_API = {
  START: "/api/v1/nc2/games/start",
  ROUND: "/api/v1/nc2/games/round",
  SLOTS: "/api/v1/nc2/games/slots",
  SLOT_CLOSE: (slotNo) => `/api/v1/nc2/games/slots/${slotNo}/close`,
  LAST_ACTIVE: "/api/v1/nc2/games/last-active",
  LAST_ROUND: (id) => `/api/v1/nc2/games/${id}/last-round`,
  STATE: (id) => `/api/v1/nc2/games/${id}/state`,
  END: (id) => `/api/v1/nc2/games/${id}/end`,
  REPLAY: (id) => `/api/v1/nc2/games/${id}/replay`,
  SHOE_COPY_PROCESS: "/api/v1/nc2/games/shoe-copy/process",
  SHOE_COPY_PREVIEW: (id) => `/api/v1/nc2/games/shoe-copy/${id}`,
  REFERENCE_RANDOM: "/api/v1/nc2/games/reference-combinations/random",
  REFERENCE_VALIDATE: "/api/v1/nc2/games/reference-combinations/validate",
  REFERENCE_FROM_GAME: (id) => `/api/v1/nc2/games/reference-combinations/${id}`,
};

const NC_SETTINGS_API = {
  BASE: "/api/v1/nc/settings",
  GAME_PAUSE: "/api/v1/nc/settings/game/pause",
  GAME_RESUME: "/api/v1/nc/settings/game/resume",
  GAME_STATUS: "/api/v1/nc/settings/game/status",
};

const WH_GAMES_API = {
  START: "/api/v1/wh/games/start",
  ROUND: "/api/v1/wh/games/round",
  ENDING: "/api/v1/wh/games/ending",
  END: "/api/v1/wh/games/end",
  NEXT: "/api/v1/wh/games/next",
  LAST_ACTIVE: "/api/v1/wh/games/last-active",
  LAST_ROUND: (id) => `/api/v1/wh/games/${id}/last-round`,
  STATE: (id) => `/api/v1/wh/games/${id}/state`,
};

const WH_SETTINGS_API = {
  BASE: "/api/v1/wh/settings",
  GAME_PAUSE: "/api/v1/wh/settings/game/pause",
  GAME_RESUME: "/api/v1/wh/settings/game/resume",
  GAME_STATUS: "/api/v1/wh/settings/game/status",
};

const MH_GAMES_API = {
  START: "/api/v1/mh/games/start",
  ROUND: "/api/v1/mh/games/round",
  ENDING: "/api/v1/mh/games/ending",
  END: "/api/v1/mh/games/end",
  NEXT: "/api/v1/mh/games/next",
  LAST_ACTIVE: "/api/v1/mh/games/last-active",
  LAST_ROUND: (id) => `/api/v1/mh/games/${id}/last-round`,
  STATE: (id) => `/api/v1/mh/games/${id}/state`,
};

const MH_SETTINGS_API = {
  BASE: "/api/v1/mh/settings",
  GAME_PAUSE: "/api/v1/mh/settings/game/pause",
  GAME_RESUME: "/api/v1/mh/settings/game/resume",
  GAME_STATUS: "/api/v1/mh/settings/game/status",
};

const DH_GAMES_API = {
  START: "/api/v1/dh/games/start",
  ROUND: "/api/v1/dh/games/round",
  ENDING: "/api/v1/dh/games/ending",
  END: "/api/v1/dh/games/end",
  NEXT: "/api/v1/dh/games/next",
  LAST_ACTIVE: "/api/v1/dh/games/last-active",
  LAST_ROUND: (id) => `/api/v1/dh/games/${id}/last-round`,
  STATE: (id) => `/api/v1/dh/games/${id}/state`,
};

const DH_SETTINGS_API = {
  BASE: "/api/v1/dh/settings",
  GAME_PAUSE: "/api/v1/dh/settings/game/pause",
  GAME_RESUME: "/api/v1/dh/settings/game/resume",
  GAME_STATUS: "/api/v1/dh/settings/game/status",
};

const APP_SETTINGS_API = {
  BASE: "/api/v1/app-settings",
  BLOCKED_GAMES: "/api/v1/app-settings/blocked-games",
};

const MAINTENANCE_API = {
  STATUS: "/api/v1/maintenance/status",
  RUNNING_USERS: "/api/v1/maintenance/running-users",
  FORCE_STOP_USER: (userId) => `/api/v1/maintenance/running-users/${userId}/force-stop`,
};

// pick-aboo 통합 — mvp-aboo-integration.md §6.2
const ABOO_API = {
  SESSION_STATUS: "/api/v1/auth/session-status",
  SESSION_CAPTURE: "/api/v1/auth/session-capture",
  AUTO_START: "/api/v1/games/auto/start",
  AUTO_STOP: "/api/v1/games/auto/stop",
  AUTO_REPEAT_STOP: "/api/v1/games/auto/repeat/stop",
  AUTO_EMERGENCY_STOP: "/api/v1/games/auto/emergency-stop",
  AUTO_HISTORY: "/api/v1/games/auto/history",
  AUTO_HISTORY_HIDE: (sessionId) => `/api/v1/games/auto/history/${encodeURIComponent(sessionId)}/hide`,
  AUTO_STATUS: "/api/v1/games/auto/status",
  DISCOVER_TABLES: "/api/v1/games/auto/discover-tables",
};

export { API_URL, AUTH_API, USERS_API, SETTINGS_API, HB_SETTINGS_API, HB_GAMES_API, GH_SETTINGS_API, GH_GAMES_API, NC_GAMES_API, NC2_GAMES_API, NC_SETTINGS_API, WH_GAMES_API, WH_SETTINGS_API, MH_GAMES_API, MH_SETTINGS_API, DH_GAMES_API, DH_SETTINGS_API, USER_BET_SETTINGS_API, APP_SETTINGS_API, MAINTENANCE_API, ABOO_API };

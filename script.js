/**
 * F-Play+ (F-Play Plus)
 * Katalog film dari TMDB, pemutar multi-server, akun lewat Firebase Auth.
 * Semua data pribadi (favorit, riwayat, streak, ulasan) disimpan di
 * localStorage per akun. Tidak ada backend F-Play+ sendiri.
 */

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAzMwNykq9nZyFZHj1ORK9uPcKew_OB3nM",
  authDomain: "f-playplus.firebaseapp.com",
  projectId: "f-playplus",
  storageBucket: "f-playplus.firebasestorage.app",
  messagingSenderId: "971216094422",
  appId: "1:971216094422:web:8ead2427c68a35a76ff577",
  measurementId: "G-FEWXKQZS07",
  databaseURL: "https://f-playplus-default-rtdb.asia-southeast1.firebasedatabase.app"
};

const SDK = "https://www.gstatic.com/firebasejs/11.6.0";

const TMDB_KEY = "4e44d9029b1270a757cddc766a1bcb63";
const TMDB_API = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";

const GENRES = {
  28: "Action",
  12: "Petualangan",
  16: "Animasi",
  35: "Komedi",
  80: "Kriminal",
  99: "Dokumenter",
  18: "Drama",
  10751: "Keluarga",
  14: "Fantasi",
  36: "Sejarah",
  27: "Horor",
  10402: "Musik",
  9648: "Misteri",
  10749: "Romansa",
  878: "Sci-Fi",
  10770: "Film TV",
  53: "Thriller",
  10752: "Perang",
  37: "Western"
};

/**
 * Sumber putar. `auto` memakai BingeAPI: satu iframe berisi 12 sumber, dan
 * pemutarnya pindah sendiri kalau satu sumber gagal. Sisanya dipakai manual
 * untuk film yang tidak ada di salah satu layanan (banyak film Indonesia hanya
 * tersedia di Auto, NontonGo, atau 2Embed).
 */
const SERVERS = {
  auto: {
    label: "Auto",
    note: "12 sumber digabung, pindah sendiri kalau satu gagal",
    url: (movie) => `https://bingeapi.st/embed/movie/${movie.tmdbId}?autoplay=0&color=ff4433`
  },
  nontongo: {
    label: "NontonGo",
    note: "Katalog Asia dan film Indonesia paling lengkap",
    url: (movie) => `https://nontongo.win/embed/movie/${movie.tmdbId}`
  },
  twoembed: {
    label: "2Embed",
    note: "Banyak judul Indonesia dan Asia",
    url: (movie) => `https://www.2embed.cc/embed/${movie.tmdbId}`
  },
  vidlink: {
    label: "VidLink",
    note: "Cepat untuk film barat dan populer",
    url: (movie) => `https://vidlink.pro/movie/${movie.tmdbId}?primaryColor=ff4433&autoplay=false`
  },
  vidsrccc: {
    label: "VidSrc CC",
    note: "Cadangan populer",
    url: (movie) => `https://vidsrc.cc/v2/embed/movie/${movie.tmdbId}?autoPlay=false`
  },
  embedsu: {
    label: "Embed.su",
    note: "Cadangan dengan subtitle Indonesia",
    url: (movie) => `https://embed.su/embed/movie/${movie.tmdbId}`
  },
  vidsrcto: {
    label: "VidSrc TO",
    note: "Cadangan klasik",
    url: (movie) => `https://vidsrc.to/embed/movie/${movie.tmdbId}`
  },
  vidsrcxyz: {
    label: "VidSrc XYZ",
    note: "Cadangan klasik",
    url: (movie) => `https://vidsrc.xyz/embed/movie/${movie.tmdbId}`
  },
  vidprime: {
    label: "VidPrime",
    note: "Domain baru vidsrc.pm",
    url: (movie) => `https://vidsrc.pm/embed/movie/${movie.tmdbId}`
  },
  moviesapi: {
    label: "MoviesAPI",
    note: "Kualitas 4K untuk judul populer",
    url: (movie) => `https://moviesapi.to/movie/${movie.tmdbId}`
  },
  vidfast: {
    label: "VidFast",
    note: "Pemutar ringan, banyak pilihan server",
    url: (movie) => `https://vidfast.vc/movie/${movie.tmdbId}?autoPlay=false&theme=ff4433`
  },
  videasy: {
    label: "Videasy",
    note: "Subtitle lengkap, cocok untuk anime",
    url: (movie) => `https://player.videasy.to/movie/${movie.tmdbId}?color=ff4433`
  },
  multiembed: {
    label: "MultiEmbed",
    note: "Pilihan terakhir kalau yang lain kosong",
    url: (movie) => `https://multiembed.mov/?video_id=${movie.tmdbId}&tmdb=1`
  },
  vidrift: {
    label: "VidRift",
    note: "Player adaptif HLS, banyak judul Asia",
    url: (movie) => `https://embed.vidrift.net/embed/movie/${movie.tmdbId}`
  }
};

const SERVER_KEY = "fplay.server";

function rememberServer(name) {
  try {
    localStorage.setItem(SERVER_KEY, name);
  } catch (err) {
    /* mode privat bisa memblokir localStorage */
  }
}

function preferredServer() {
  try {
    const saved = localStorage.getItem(SERVER_KEY);
    if (saved && SERVERS[saved]) return saved;
  } catch (err) {
    /* abaikan */
  }
  return "auto";
}

const FALLBACK_POSTER =
  "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='342' height='513'%3E%3Crect width='342' height='513' fill='%23191922'/%3E%3Ctext x='171' y='250' fill='%23ff4433' font-family='sans-serif' font-size='22' font-weight='700' text-anchor='middle'%3EF-Play%2B%3C/text%3E%3Ctext x='171' y='280' fill='%237f7e8b' font-family='sans-serif' font-size='12' text-anchor='middle'%3EPoster tidak tersedia%3C/text%3E%3C/svg%3E";

const FALLBACK_CATALOG = [
  {
    id: 533535,
    tmdbId: "533535",
    title: "Deadpool & Wolverine",
    year: "2024",
    rating: "7.6",
    quality: "4K",
    genres: ["Action", "Komedi", "Sci-Fi"],
    poster: `${IMG}/w342/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg`,
    backdrop: `${IMG}/w780/by8z9Fe8y7p4jo2YlW2SZDnptyT.jpg`,
    synopsis:
      "Wade Wilson yang sudah pensiun ditarik TVA untuk menghadapi krisis yang mengancam semesta, dan ia butuh Wolverine untuk ikut serta."
  },
  {
    id: 693134,
    tmdbId: "693134",
    title: "Dune: Part Two",
    year: "2024",
    rating: "8.1",
    quality: "4K",
    genres: ["Sci-Fi", "Petualangan", "Drama"],
    poster: `${IMG}/w342/uOYAbN3F5n3ne8TzWjzVEvQ7XGX.jpg`,
    backdrop: `${IMG}/w780/eZ239CUp1d6OryZEBPnO2n87gMG.jpg`,
    synopsis:
      "Paul Atreides bersatu dengan Chani dan kaum Fremen untuk membalas para konspirator yang menghancurkan keluarganya."
  },
  {
    id: 155,
    tmdbId: "155",
    title: "The Dark Knight",
    year: "2008",
    rating: "8.5",
    quality: "HD",
    genres: ["Action", "Kriminal", "Drama"],
    poster: `${IMG}/w342/qJ2tW6WMUDux911r6m7haRef0WH.jpg`,
    backdrop: `${IMG}/w780/cfT29Im5VDvjE0RpyKOSdCKZal7.jpg`,
    synopsis:
      "Batman menghadapi Joker, kriminal yang ingin menyeret Gotham ke dalam kekacauan total."
  },
  {
    id: 278,
    tmdbId: "278",
    title: "The Shawshank Redemption",
    year: "1994",
    rating: "8.7",
    quality: "HD",
    genres: ["Drama", "Kriminal"],
    poster: `${IMG}/w342/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg`,
    backdrop: `${IMG}/w780/v8xVDqt8uCul3c3mgx4VpGCwxJC.jpg`,
    synopsis:
      "Andy Dufresne menjalani hukuman seumur hidup di Shawshank dan merawat harapan kebebasan selama bertahun-tahun."
  }
];

/* ------------------------------------------------------------------ helpers */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Pasang listener hanya bila elemennya ada, supaya skrip tetap jalan di DOM lama. */
function on(selector, event, handler, root = document) {
  const el = $(selector, root);
  if (el) el.addEventListener(event, handler);
  return el;
}

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function timeAgo(ts) {
  if (!ts) return "baru saja";
  const diff = Math.max(0, Date.now() - ts);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "baru saja";
  if (min < 60) return `${min} menit lalu`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "kemarin";
  if (days < 7) return `${days} hari lalu`;
  const d = new Date(ts);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function localDay(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/* -------------------------------------------------------------- app state */

const state = {
  user: null,
  uid: null,
  mode: "login",
  filter: { kind: "collection", value: "all" },
  query: "",
  featured: null,
  current: null,
  server: "auto",
  catalog: { now_playing: [], trending: [], classics: [], anime: [] },
  catalogLoaded: false,
  catalogPromise: null,
  reviewRating: 0,
  reviews: {},
  reviewLoadedFor: null,
  profile: { name: "", bio: "", avatar: "" },
  settings: { accent: "red", calm: false, lite: false },
  profileUid: null,
  scrollY: 0
};

const ADMIN_EMAIL = "fredapacitan@gmail.com";

const movieStore = new Map();
const genreCache = new Map();
const trailerCache = new Map();

let data = { fav: [], hist: [], streak: emptyStreak() };
let adminUsers = {};
let adminReviews = [];
let adminSelectedUid = null;
let adminCurrentTab = "overview";
let adminUserPage = 1;
const ADMIN_USER_PAGE_SIZE = 20;
let adminReviewPage = 1;
const ADMIN_REVIEW_PAGE_SIZE = 15;
let adminUserSelected = new Set();
let adminReviewSelected = new Set();

function emptyStreak() {
  return { current: 0, longest: 0, lastDay: null, total: 0, days: [] };
}

/* ---------------------------------------------------- profil & pengaturan */

const ACCENTS = {
  red: { accent: "#ff4433", strong: "#ff5a4a", ink: "#180706" },
  sky: { accent: "#3f8cff", strong: "#5a9cff", ink: "#04101f" },
  violet: { accent: "#9d6bff", strong: "#b089ff", ink: "#0d0618" },
  mint: { accent: "#12b886", strong: "#2aca9a", ink: "#03130d" },
  amber: { accent: "#f0a316", strong: "#ffb733", ink: "#1a1002" }
};

const DEFAULT_SETTINGS = { accent: "red", calm: false, lite: false };
const AVATAR_LIMIT = 40000;

/** Cache profil publik per uid, dipakai ulasan agar foto selalu sesuai setelan akun. */
const publicProfiles = new Map();
let publishedProfile = "";

function normalizeProfile(raw) {
  const value = raw && typeof raw === "object" ? raw : {};
  const avatar =
    typeof value.avatar === "string" && value.avatar.indexOf("data:image/") === 0 ? value.avatar : "";
  return {
    name: typeof value.name === "string" ? value.name.slice(0, 32) : "",
    bio: typeof value.bio === "string" ? value.bio.slice(0, 90) : "",
    avatar
  };
}

function normalizeSettings(raw) {
  const value = raw && typeof raw === "object" ? raw : {};
  return {
    accent: ACCENTS[value.accent] ? value.accent : DEFAULT_SETTINGS.accent,
    calm: value.calm === true,
    lite: value.lite === true
  };
}

function displayName(user = state.user) {
  if (state.profile.name) return state.profile.name;
  if (!user) return "Penonton";
  return user.displayName || (user.email ? user.email.split("@")[0] : "Penonton");
}

function displayPhoto(user = state.user) {
  if (state.profile.avatar) return state.profile.avatar;
  return (user && user.photoURL) || "";
}

function applySettings() {
  const root = document.documentElement;
  const accent = ACCENTS[state.settings.accent] || ACCENTS.red;
  root.style.setProperty("--accent", accent.accent);
  root.style.setProperty("--accent-strong", accent.strong);
  root.style.setProperty("--accent-ink", accent.ink);
  root.classList.toggle("is-calm", state.settings.calm);
  root.classList.toggle("is-lite", state.settings.lite);
}

function saveSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  applySettings();
  renderSettingsUI();
  if (!state.uid) return;
  writeUserData("settings", state.settings);
}

function posterSrc(poster) {
  if (!state.settings.lite || !poster) return poster;
  return poster.replace("/w342/", "/w185/").replace("/w780/", "/w500/");
}

function publishPublicProfile() {
  if (!state.uid || !dbApi || !state.user) return;
  const payload = {
    name: displayName().slice(0, 32),
    photo: displayPhoto().slice(0, AVATAR_LIMIT),
    bio: state.profile.bio.slice(0, 90),
    updatedAt: Date.now()
  };
  const signature = JSON.stringify([payload.name, payload.photo, payload.bio]);
  if (signature === publishedProfile) return;
  publishedProfile = signature;
  publicProfiles.set(state.uid, payload);
  dbApi.set(dbRef(`public/${state.uid}`), payload).catch((err) => {
    console.warn("RTDB public profile write error:", err);
  });
}

function hydratePublicProfiles() {
  if (!dbApi) return;
  const pending = Object.keys(state.reviews || {})
    .filter((uid) => !publicProfiles.has(uid))
    .slice(0, 30);
  pending.forEach((uid) => {
    dbApi
      .get(dbRef(`public/${uid}`))
      .then((snap) => {
        publicProfiles.set(uid, snap.val() || null);
        renderReviewList();
      })
      .catch(() => publicProfiles.set(uid, null));
  });
}

/* ------------------------------------------------- Realtime Database bridge */

let rtdb = null;
let dbApi = null;
let userUnsub = null;
let reviewUnsub = null;

function dbRef(path) {
  return dbApi.ref(rtdb, path);
}

function updateLastActive() {
  if (!dbApi || !rtdb || !state.uid) return;
  try {
    dbApi.set(dbApi.ref(rtdb, `users/${state.uid}/lastActive`), Date.now());
  } catch (e) {}
}

function trackUserSession(uid) {
  if (!dbApi || !rtdb || !uid) return;
  try {
    dbApi
      .get(dbApi.ref(rtdb, `users/${uid}`))
      .then((snap) => {
        const v = snap.val() || {};
        const updates = { lastActive: Date.now() };
        if (!v.createdAt) updates.createdAt = Date.now();
        updates.visits = (v.visits || 0) + 1;
        dbApi.update(dbApi.ref(rtdb, `users/${uid}`), updates).catch(() => {});
      })
      .catch(() => {});
  } catch (e) {}
}

/* ------------------------------------------------------------- presence */
let presenceTimer = null;
let presenceVisibilityHandler = null;

function startPresence(uid) {
  if (!dbApi || !rtdb || !uid) return;
  stopPresence();
  const onlineRef = dbApi.ref(rtdb, `users/${uid}/online`);
  const lastActiveRef = dbApi.ref(rtdb, `users/${uid}/lastActive`);
  const setOnline = () => {
    dbApi.set(onlineRef, true).catch(() => {});
    dbApi.set(lastActiveRef, Date.now()).catch(() => {});
  };
  setOnline();
  try {
    dbApi.onDisconnect(onlineRef).set(false);
    dbApi.onDisconnect(lastActiveRef).set(dbApi.serverTimestamp());
  } catch (e) {}
  presenceTimer = setInterval(() => {
    if (document.visibilityState !== "visible") return;
    dbApi.set(lastActiveRef, Date.now()).catch(() => {});
  }, 60000);
  presenceVisibilityHandler = () => {
    if (document.visibilityState === "visible") setOnline();
  };
  document.addEventListener("visibilitychange", presenceVisibilityHandler);
  window.addEventListener("beforeunload", stopPresence);
}

function stopPresence() {
  if (presenceTimer) { clearInterval(presenceTimer); presenceTimer = null; }
  if (presenceVisibilityHandler) {
    document.removeEventListener("visibilitychange", presenceVisibilityHandler);
    presenceVisibilityHandler = null;
  }
  window.removeEventListener("beforeunload", stopPresence);
  if (dbApi && rtdb && state.uid) {
    try {
      const onlineRef = dbApi.ref(rtdb, `users/${state.uid}/online`);
      dbApi.set(onlineRef, false).catch(() => {});
    } catch (e) {}
  }
}

function byTime(list, field) {
  return list.slice().sort((a, b) => (Number(b[field]) || 0) - (Number(a[field]) || 0));
}

function subscribeUserData(uid) {
  unsubscribeUserData();
  data = { fav: [], hist: [], streak: emptyStreak() };

  userUnsub = dbApi.onValue(
    dbRef(`users/${uid}`),
    (snapshot) => {
      const value = snapshot.val() || {};
      const favorites = value.favorites && typeof value.favorites === "object" ? Object.values(value.favorites) : [];
      const history = value.history && typeof value.history === "object" ? Object.values(value.history) : [];

      data.fav = byTime(favorites, "addedAt");
      data.hist = byTime(history, "watchedAt").slice(0, 40);
      data.streak = { ...emptyStreak(), ...(value.streak || {}) };
      if (!Array.isArray(data.streak.days)) data.streak.days = [];

      state.profile = normalizeProfile(value.profile);
      state.settings = normalizeSettings(value.settings);
      applySettings();
      applyUserProfile(state.user);
      publishPublicProfile();

      evaluateStreak();
      renderUserData();
    },
    (err) => {
      console.warn("RTDB read error:", err);
      toast("Data akun gagal dimuat dari server. Aturan database mungkin belum aktif.");
    }
  );
}

function unsubscribeUserData() {
  if (userUnsub) {
    userUnsub();
    userUnsub = null;
  }
}

function renderUserData() {
  refreshFavUI();
  renderFavList();
  renderHistList();
  renderStreak();
  renderCollectionCounts();
  renderContinue();
}

function writeUserData(path, value) {
  if (!state.uid || !dbApi) return Promise.resolve();
  return dbApi.set(dbRef(`users/${state.uid}/${path}`), value).catch((err) => {
    console.warn("RTDB write error:", err);
    toast("Gagal menyimpan ke server. Periksa koneksi internet.");
  });
}

function saveStreak() {
  writeUserData("streak", {
    current: data.streak.current,
    longest: data.streak.longest,
    lastDay: data.streak.lastDay,
    total: data.streak.total,
    days: data.streak.days
  });
  renderStreak();
}

/* ------------------------------------------------------------ TMDB fetches */

function formatMovie(item) {
  if (!item || !item.id) return null;

  const genreNames = Array.isArray(item.genres)
    ? item.genres.map((g) => g.name || g)
    : Array.isArray(item.genre_ids)
      ? item.genre_ids.map((id) => GENRES[id]).filter(Boolean)
      : [];

  const year = item.release_date ? item.release_date.slice(0, 4) : "Baru";
  const movie = {
    id: item.id,
    tmdbId: String(item.id),
    releaseDate: item.release_date || "",
    title: item.title || item.original_title || "Tanpa judul",
    year,
    rating: item.vote_average > 0 ? item.vote_average.toFixed(1) : "",
    quality: item.vote_average >= 8 ? "4K" : "HD",
    genres: genreNames.slice(0, 3).length ? genreNames.slice(0, 3) : ["Film"],
    poster: item.poster_path ? `${IMG}/w342${item.poster_path}` : FALLBACK_POSTER,
    backdrop: item.backdrop_path
      ? `${IMG}/w1280${item.backdrop_path}`
      : item.poster_path
        ? `${IMG}/w780${item.poster_path}`
        : "",
    synopsis: item.overview || "Belum ada sinopsis untuk judul ini.",
    duration: item.runtime ? `${Math.floor(item.runtime / 60)}j ${item.runtime % 60}m` : ""
  };

  movieStore.set(movie.tmdbId, movie);
  return movie;
}

async function tmdb(path, params = {}) {
  const url = new URL(`${TMDB_API}/${path}`);
  url.searchParams.set("api_key", TMDB_KEY);
  url.searchParams.set("language", "id-ID");
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  });
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return res.json();
}

async function tmdbList(path, params) {
  const payload = await tmdb(path, params);
  return (payload.results || []).map(formatMovie).filter(Boolean);
}

async function fetchDetails(id) {
  try {
    const movie = formatMovie(await tmdb(`movie/${id}`));
    return movie;
  } catch (err) {
    return null;
  }
}

async function trailerKey(id) {
  if (trailerCache.has(id)) return trailerCache.get(id);
  try {
    const payload = await tmdb(`movie/${id}/videos`);
    const list = payload.results || [];
    const pick =
      list.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
      list.find((v) => v.site === "YouTube");
    const key = pick ? pick.key : "";
    trailerCache.set(id, key);
    return key;
  } catch (err) {
    return "";
  }
}

/* ------------------------------------------------------------------- cards */

function cardHtml(movie) {
  const saved = isFav(movie.tmdbId);
  const genres = movie.genres.slice(0, 2).join(", ");
  return `
    <article class="card" data-card="${esc(movie.tmdbId)}">
      <button class="card-media" data-open="${esc(movie.tmdbId)}" aria-label="Tonton ${esc(movie.title)}">
        <img class="poster" src="${esc(posterSrc(movie.poster))}" alt="Poster ${esc(movie.title)}" loading="lazy" decoding="async" width="342" height="513" data-poster>
        ${movie.rating ? `<span class="card-rating">&#9733; ${esc(movie.rating)}</span>` : ""}
        <span class="card-play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
        </span>
      </button>
      <button class="card-fav${saved ? " is-saved" : ""}" data-fav="${esc(movie.tmdbId)}" aria-label="${saved ? "Hapus dari favorit" : "Simpan ke favorit"}" title="${saved ? "Hapus dari favorit" : "Simpan ke favorit"}">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20.2 4.9 13a4.6 4.6 0 0 1 6.5-6.5l.6.6.6-.6A4.6 4.6 0 0 1 19.1 13z"/></svg>
      </button>
      <div class="card-body">
        <h3 class="card-title">${esc(movie.title)}</h3>
        <p class="card-meta">${esc(movie.year)} &middot; ${esc(genres || "Film")}</p>
      </div>
    </article>`;
}

function renderGrid(grid, movies) {
  if (!grid) return;
  grid.innerHTML = movies.map(cardHtml).join("");
}

function renderSkeletons(grid, count = 10) {
  if (!grid) return;
  grid.innerHTML = Array.from({ length: count })
    .map(
      () =>
        `<div class="card skeleton"><div class="card-media"></div><div class="stem"></div><div class="stem short"></div></div>`
    )
    .join("");
}

/* -------------------------------------------------------------- favorites */

function isFav(id) {
  const key = String(id);
  return data.fav.some((m) => String(m.tmdbId) === key);
}

function toggleFav(movie) {
  const key = String(movie.tmdbId || movie.id);
  const index = data.fav.findIndex((m) => String(m.tmdbId) === key);
  let added = false;

  if (index >= 0) {
    data.fav.splice(index, 1);
  } else {
    data.fav.unshift({
      tmdbId: key,
      title: movie.title,
      year: movie.year || "",
      rating: movie.rating || "",
      poster: movie.poster || FALLBACK_POSTER,
      backdrop: movie.backdrop || "",
      genres: Array.isArray(movie.genres) ? movie.genres.slice(0, 3) : [],
      synopsis: movie.synopsis || "",
      quality: movie.quality || "HD",
      releaseDate: movie.releaseDate || "",
      addedAt: Date.now()
    });
    added = true;
  }

  writeUserData(`favorites/${key}`, added ? data.fav[0] : null);
  refreshFavUI();
  renderFavList();
  renderContinue();
  toast(added ? `"${movie.title}" masuk daftar favorit` : `"${movie.title}" dihapus dari favorit`);
}

function refreshFavUI() {
  $$("[data-fav]").forEach((btn) => {
    const saved = isFav(btn.dataset.fav);
    btn.classList.toggle("is-saved", saved);
    btn.setAttribute("aria-label", saved ? "Hapus dari favorit" : "Simpan ke favorit");
  });

  const counts = [$("#badge-count"), $("#tab-fav-count")];
  counts.forEach((el) => {
    if (el) el.textContent = String(data.fav.length);
  });

  const heroSaved = state.featured ? isFav(state.featured.tmdbId) : false;
  const heroLabel = $("#hero-save-label");
  const heroHeart = $("#btn-hero-save .ico-heart");
  if (heroLabel) heroLabel.textContent = heroSaved ? "Tersimpan" : "Simpan";
  if (heroHeart) heroHeart.classList.toggle("is-saved", heroSaved);

  const theaterSaved = state.current ? isFav(state.current.tmdbId) : false;
  const theaterLabel = $("#theater-save-label");
  const theaterHeart = $("#btn-theater-save .ico-heart");
  if (theaterLabel) theaterLabel.textContent = theaterSaved ? "Tersimpan" : "Simpan";
  if (theaterHeart) theaterHeart.classList.toggle("is-saved", theaterSaved);
}

/* ---------------------------------------------------------------- history */

function recordHistory(movie) {
  const key = String(movie.tmdbId);
  const entry = {
    tmdbId: key,
    title: movie.title,
    year: movie.year || "",
    rating: movie.rating || "",
    poster: movie.poster || FALLBACK_POSTER,
    backdrop: movie.backdrop || "",
    genres: Array.isArray(movie.genres) ? movie.genres.slice(0, 3) : [],
    synopsis: movie.synopsis || "",
    quality: movie.quality || "HD",
    releaseDate: movie.releaseDate || "",
    watchedAt: Date.now()
  };

  data.hist = data.hist.filter((m) => String(m.tmdbId) !== key);
  data.hist.unshift(entry);
  const overflow = data.hist.slice(40);
  data.hist = data.hist.slice(0, 40);

  if (state.uid && dbApi) {
    const updates = {};
    updates[`users/${state.uid}/history/${key}`] = entry;
    overflow.forEach((old) => {
      updates[`users/${state.uid}/history/${old.tmdbId}`] = null;
    });
    dbApi.update(dbRef("/"), updates).catch((err) => {
      console.warn("RTDB history write error:", err);
      toast("Riwayat gagal disimpan ke server.");
    });
  }

  renderCollectionCounts();
  renderContinue();
  recordStreak();
}

function removeHistory(id) {
  const key = String(id);
  data.hist = data.hist.filter((m) => String(m.tmdbId) !== key);
  writeUserData(`history/${key}`, null);
  renderHistList();
  renderContinue();
  toast("Riwayat film dihapus.");
}

function clearHistory() {
  data.hist = [];
  writeUserData("history", null);
  renderHistList();
  renderContinue();
  toast("Semua riwayat tontonan dihapus.");
}

function renderContinue() {
  const section = $("#section-continue");
  const grid = $("#grid-continue");
  if (!section || !grid) return;
  const items = data.hist.slice(0, 6);
  section.hidden = items.length === 0;
  renderGrid(grid, items);
}

/* ------------------------------------------------------------------ streak */

function evaluateStreak() {
  const s = data.streak;
  if (s.lastDay && s.lastDay !== localDay() && s.lastDay !== localDay(new Date(Date.now() - 86400000))) {
    if (s.current !== 0) {
      s.current = 0;
      saveStreak();
    }
  }
}

function recordStreak() {
  const s = data.streak;
  const today = localDay();
  const yesterday = localDay(new Date(Date.now() - 86400000));

  s.total += 1;
  if (!s.days.includes(today)) {
    s.days.push(today);
    s.days = s.days.slice(-60);
  }

  if (s.lastDay === today) {
    saveStreak();
    return;
  }

  s.current = s.lastDay === yesterday ? s.current + 1 : 1;
  s.lastDay = today;
  s.longest = Math.max(s.longest, s.current);
  saveStreak();

  if (s.current > 1) toast(`Streak naik: ${s.current} hari berturut-turut`);
}

function renderStreak() {
  const s = data.streak;
  const current = $("#streak-current");
  if (current) current.textContent = String(s.current);
  if ($("#streak-longest")) $("#streak-longest").textContent = `${s.longest} hari`;
  if ($("#streak-total")) $("#streak-total").textContent = `${s.total} film`;
  if ($("#streak-note")) {
    $("#streak-note").textContent =
      s.lastDay === localDay()
        ? "Hari ini sudah tercatat. Sampai jumpa besok."
        : "Tonton satu film hari ini untuk menjaga streak.";
  }

  const week = $("#streak-week");
  if (!week) return;
  const labels = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const today = localDay();
  week.innerHTML = Array.from({ length: 7 })
    .map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const key = localDay(d);
      const watched = s.days.includes(key);
      const isToday = key === today;
      return `<div class="week-day${watched ? " is-watched" : ""}${isToday ? " is-today" : ""}">
        <span>${labels[d.getDay()]}</span>
        <span class="pip"></span>
      </div>`;
    })
    .join("");
}

/* ---------------------------------------------------------------- catalog */

async function loadCollection(name) {
  const calls = {
    now_playing: () => tmdbList("movie/now_playing", { page: 1 }),
    trending: () => tmdbList("trending/movie/week"),
    classics: () => tmdbList("movie/top_rated", { page: 1 }),
    anime: () => tmdbList("discover/movie", { with_genres: "16", sort_by: "popularity.desc", page: 1 })
  };
  try {
    const items = await calls[name]();
    return items.length ? items : FALLBACK_CATALOG;
  } catch (err) {
    return FALLBACK_CATALOG;
  }
}

async function loadCatalog() {
  if (state.catalogPromise) return state.catalogPromise;
  state.catalogPromise = fetchCatalog();
  return state.catalogPromise;
}

async function fetchCatalog() {
  const grids = {
    now_playing: $("#grid-latest"),
    trending: $("#grid-trending"),
    classics: $("#grid-classics"),
    anime: $("#grid-anime")
  };
  Object.values(grids).forEach((g) => renderSkeletons(g, 8));

  const [nowPlaying, trending, classics, anime] = await Promise.all([
    loadCollection("now_playing"),
    loadCollection("trending"),
    loadCollection("classics"),
    loadCollection("anime")
  ]);

  state.catalog = { now_playing: nowPlaying, trending, classics, anime };
  state.catalogLoaded = true;

  renderGrid(grids.now_playing, nowPlaying);
  renderGrid(grids.trending, trending);
  renderGrid(grids.classics, classics);
  renderGrid(grids.anime, anime);

  setFeatured(trending.find((m) => m.backdrop) || trending[0] || nowPlaying[0] || FALLBACK_CATALOG[0]);
}

function setFeatured(movie) {
  if (!movie) return;
  state.featured = movie;

  const img = $("#hero-image");
  if (img) {
    if (movie.backdrop && !state.settings.lite) {
      img.src = movie.backdrop;
      img.alt = "";
    } else {
      img.removeAttribute("src");
    }
  }

  $("#hero-title").textContent = movie.title;
  $("#hero-kicker").textContent = "Sorotan hari ini";

  const meta = $("#hero-meta");
  if (meta) {
    const ratingText = movie.rating ? `&#9733; ${esc(movie.rating)}` : "Belum ada rating";
    meta.innerHTML = [
      `<span class="rating">${ratingText}</span>`,
      `<span class="dot"></span><span>${esc(movie.year)}</span>`,
      movie.duration ? `<span class="dot"></span><span>${esc(movie.duration)}</span>` : "",
      `<span class="dot"></span><span>${esc(movie.genres.join(", "))}</span>`
    ].join("");
  }

  const synopsis = $("#hero-synopsis");
  if (synopsis) synopsis.textContent = movie.synopsis;
  refreshFavUI();
}

async function loadGenre(id) {
  if (genreCache.has(id)) return genreCache.get(id);
  renderSkeletons($("#grid-results"), 10);
  try {
    const items = await tmdbList("discover/movie", {
      with_genres: String(id),
      sort_by: "popularity.desc",
      page: 1,
      "vote_count.gte": 20
    });
    genreCache.set(id, items);
    return items;
  } catch (err) {
    return [];
  }
}

function setFilter(kind, value) {
  state.filter = { kind, value };
  state.query = "";
  const search = $("#search-input");
  if (search) search.value = "";
  if ($("#search-clear")) $("#search-clear").hidden = true;

  $$("#chips .chip").forEach((chip) => {
    chip.classList.toggle("is-active", chip.dataset.kind === kind && chip.dataset.filter === value);
  });

  if (kind === "collection" && value === "all") {
    showHomeSections();
  } else if (kind === "collection") {
    applyCollectionFilter(value);
  } else {
    applyGenreFilter(value);
  }
}

function showHomeSections() {
  ["#section-latest", "#section-trending", "#section-classics", "#section-anime"].forEach((sel) => {
    const el = $(sel);
    if (el) el.hidden = false;
  });
  const results = $("#section-results");
  if (results) results.hidden = true;
  if ($("#status-bar")) $("#status-bar").hidden = true;
}

function showFiltered() {
  ["#section-latest", "#section-trending", "#section-classics", "#section-anime"].forEach((sel) => {
    const el = $(sel);
    if (el) el.hidden = true;
  });
  const results = $("#section-results");
  if (results) results.hidden = false;
  if ($("#results-empty")) $("#results-empty").hidden = true;
}

async function applyCollectionFilter(value) {
  showFiltered();
  const labels = {
    now_playing: ["Sedang tayang di bioskop", "Rilis terbaru dari TMDB"],
    trending: ["Trending minggu ini", "Judul yang paling banyak dicari"],
    classics: ["Klasik sepanjang masa", "Rating tertinggi sepanjang katalog"],
    anime: ["Anime & animasi", "Animasi populer dari seluruh dunia"]
  };
  const [title, note] = labels[value] || ["Katalog", ""];
  $("#results-title").textContent = title;

  if (!state.catalogLoaded) {
    renderSkeletons($("#grid-results"), 10);
    await loadCatalog();
  }

  const items = state.catalog[value] || [];
  renderGrid($("#grid-results"), items);
  $("#results-empty").hidden = items.length > 0;
  $("#results-note").textContent = items.length ? note : "Belum ada judul untuk bagian ini.";
  $("#status-text").textContent = `Filter aktif: ${title.toLowerCase()}`;
  $("#status-bar").hidden = false;
  $("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function applyGenreFilter(id) {
  showFiltered();
  const name = GENRES[id] || "Genre";
  $("#results-title").textContent = `Film ${name}`;
  $("#results-note").textContent = "Diurutkan dari popularitas";
  $("#status-text").textContent = `Filter aktif: genre ${name}`;
  $("#status-bar").hidden = false;

  renderSkeletons($("#grid-results"), 10);
  const items = await loadGenre(id);
  renderGrid($("#grid-results"), items);
  $("#results-note").textContent = `${items.length} judul ditemukan`;
  $("#results-empty").hidden = items.length > 0;
  $("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function searchMovies(query) {
  state.query = query;
  if (query.trim().length < 2) {
    if (state.filter.kind === "collection" && state.filter.value === "all") showHomeSections();
    else setFilter(state.filter.kind, state.filter.value);
    return;
  }

  showFiltered();
  $("#results-title").textContent = `Hasil untuk "${query.trim()}"`;
  $("#results-note").textContent = "Pencarian di database global TMDB";
  $("#status-text").textContent = `Pencarian: ${query.trim()}`;
  $("#status-bar").hidden = false;
  $("#results-empty").hidden = true;

  renderSkeletons($("#grid-results"), 10);

  try {
    const items = await tmdbList("search/movie", { query: query.trim(), include_adult: false });
    if (state.query !== query) return;
    renderGrid($("#grid-results"), items);
    $("#results-note").textContent = `${items.length} judul ditemukan`;
    $("#results-empty").hidden = items.length > 0;
  } catch (err) {
    renderGrid($("#grid-results"), []);
    $("#results-empty").hidden = false;
    $("#results-note").textContent = "Pencarian gagal dimuat. Periksa koneksi lalu coba lagi.";
  }
}

/* --------------------------------------------------------------- theater */

function metaHtml(movie) {
  const ratingText = movie.rating ? `&#9733; ${esc(movie.rating)}` : "Belum ada rating";
  return [
    `<span class="rating">${ratingText}</span>`,
    `<span class="dot"></span><span>${esc(movie.year)}</span>`,
    `<span class="dot"></span><span>${esc(movie.quality || "HD")}</span>`,
    movie.duration ? `<span class="dot"></span><span>${esc(movie.duration)}</span>` : ""
  ].join("");
}

async function openMovie(movie, { push = true, record = true } = {}) {
  if (!movie) return;

  if (push && location.hash !== `#watch-${movie.tmdbId}`) {
    history.pushState({ view: "theater" }, "", `#watch-${movie.tmdbId}`);
  }

  state.current = movie;

  if (record) recordHistory(movie);
  updateLastActive();

  const home = $("#home-view");
  const theater = $("#theater-view");
  if (theater.hidden) state.scrollY = window.scrollY;
  home.hidden = true;
  theater.hidden = false;
  const admin = $("#admin-view");
  if (admin) admin.hidden = true;
  const adminModal = $("#admin-user-modal");
  if (adminModal) adminModal.hidden = true;
  window.scrollTo({ top: 0, behavior: "auto" });
  document.title = `${movie.title} | F-Play+`;

  $("#theater-title").textContent = movie.title;
  $("#theater-crumb").textContent = movie.title;
  $("#theater-meta").innerHTML = metaHtml(movie);
  $("#theater-synopsis").textContent = movie.synopsis || "Belum ada sinopsis untuk judul ini.";
  $("#theater-genres").innerHTML = movie.genres
    .map((g) => `<span class="tag">${esc(g)}</span>`)
    .join("");

  refreshFavUI();
  renderServerList();
  setServer(SERVERS[state.server] ? state.server : "auto");
  renderPlayerHint();
  if (dbApi) subscribeReviews(movie);
  renderSkeletons($("#grid-recommend"), 6);

  if (!movie.backdrop || !movie.synopsis) {
    fetchDetails(movie.tmdbId).then((fresh) => {
      if (!fresh || !state.current || state.current.tmdbId !== fresh.tmdbId) return;
      state.current = { ...movie, ...fresh };
      $("#theater-synopsis").textContent = state.current.synopsis;
      $("#theater-meta").innerHTML = metaHtml(state.current);
      $("#theater-genres").innerHTML = state.current.genres
        .map((g) => `<span class="tag">${esc(g)}</span>`)
        .join("");
    });
  }

  loadRecommendations(movie.tmdbId);
}

function showHome({ push = false } = {}) {
  const home = $("#home-view");
  const theater = $("#theater-view");
  if (!home || !theater) return;

  theater.hidden = true;
  home.hidden = false;
  const admin = $("#admin-view");
  if (admin) admin.hidden = true;
  const adminModal = $("#admin-user-modal");
  if (adminModal) adminModal.hidden = true;
  state.current = null;
  unsubscribeReviews();
  state.reviews = {};
  $("#player").src = "about:blank";
  $("#player-frame").classList.remove("is-ready");
  document.title = "F-Play+ | Streaming Film & Anime, Satu Akun Satu Koleksi";

  if (push && location.hash !== "#home") history.pushState({ view: "home" }, "", "#home");
  window.scrollTo({ top: state.scrollY || 0, behavior: "auto" });
}

function goBackToCatalog() {
  if (history.state && history.state.view === "theater") {
    history.back();
  } else {
    showHome({ push: false });
    if (location.hash.startsWith("#watch-")) history.replaceState({ view: "home" }, "", "#home");
  }
}

async function loadRecommendations(id) {
  const grid = $("#grid-recommend");
  try {
    const items = await tmdbList(`movie/${id}/recommendations`);
    if (!state.current || state.current.tmdbId !== String(id)) return;
    renderGrid(grid, items.slice(0, 8));
    if (!items.length) grid.innerHTML = "";
  } catch (err) {
    if (grid) grid.innerHTML = "";
  }
}

function renderServerList() {
  const list = $("#server-list");
  if (!list) return;
  const buttons = Object.entries(SERVERS).map(
    ([id, server]) =>
      `<button class="server${id === state.server ? " is-active" : ""}" data-server="${id}" title="${esc(server.note)}">${esc(server.label)}</button>`
  );
  buttons.push(
    `<button class="server${state.server === "trailer" ? " is-active" : ""}" data-server="trailer" title="Trailer resmi dari YouTube">Trailer HD</button>`
  );
  list.innerHTML = buttons.join("");
}

function setServer(name) {
  if (!state.current) return;
  if (name !== "trailer" && !SERVERS[name]) return;
  state.server = name;
  if (name !== "trailer") rememberServer(name);

  $$("#server-list .server").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.server === name);
  });

  const frame = $("#player-frame");
  const player = $("#player");
  frame.classList.remove("is-ready");

  const id = state.current.tmdbId;

  if (name === "trailer") {
    trailerKey(id).then((key) => {
      if (state.server !== "trailer") return;
      player.src = key
        ? `https://www.youtube.com/embed/${key}?autoplay=1&rel=0`
        : "about:blank";
      if (!key) {
        frame.classList.add("is-ready");
        toast("Trailer resmi tidak tersedia untuk judul ini.");
      }
    });
    return;
  }

  player.src = SERVERS[name].url(state.current);
}

const SERVER_ORDER = Object.keys(SERVERS);

function cycleServer() {
  if (!state.current) return;
  const index = SERVER_ORDER.indexOf(state.server);
  const next = SERVER_ORDER[(index + 1) % SERVER_ORDER.length];
  setServer(next);
  toast(`Beralih ke ${SERVERS[next].label}`);
}

function openServerTab() {
  if (!state.current) return;
  if (state.server === "trailer") {
    trailerKey(state.current.tmdbId).then((key) => {
      if (key) window.open(`https://www.youtube.com/watch?v=${key}`, "_blank", "noopener");
      else toast("Trailer resmi tidak tersedia untuk judul ini.");
    });
    return;
  }
  window.open(SERVERS[state.server].url(state.current), "_blank", "noopener");
}

function daysSinceRelease(releaseDate) {
  const time = Date.parse(releaseDate || "");
  if (!time || Number.isNaN(time)) return null;
  return Math.floor((Date.now() - time) / 86400000);
}

/** Film bioskop yang baru rilis memang belum punya sumber embed; beri tahu, jangan biarkan frame mati tanpa penjelasan. */
function renderPlayerHint() {
  const hint = $("#player-hint");
  if (!hint) return;
  const days = state.current ? daysSinceRelease(state.current.releaseDate) : null;
  if (days === null || days > 45) {
    hint.hidden = true;
    hint.textContent = "";
    return;
  }
  hint.hidden = false;
  hint.textContent =
    days < 0
      ? "Film ini belum tayang. Sumber embed biasanya muncul setelah rilis digital."
      : `Film ini baru tayang ${days === 0 ? "hari ini" : `${days} hari lalu`}. Layanan embed biasanya baru punya sumber setelah masa tayang bioskop (sekitar 1\u20133 bulan), jadi server mana pun bisa kosong untuk sementara.`;
}

/* ---------------------------------------------------------------- reviews */

function starRow(rating) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  return "\u2605".repeat(value) + "\u2606".repeat(5 - value);
}

function avatarInner(name, photoUrl) {
  const initial = esc((name || "P").charAt(0).toUpperCase() || "P");
  if (!photoUrl) return initial;
  return `${initial}<img src="${esc(photoUrl)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()" />`;
}

function renderComposeAvatar() {
  const avatar = $("#review-avatar");
  if (!avatar) return;
  const name = state.user ? displayName() : "P";
  avatar.innerHTML = avatarInner(name, state.user ? displayPhoto() : "");
}

function hydrateReviewForm(movie) {
  const mine = state.reviews[state.uid] || null;
  state.reviewRating = mine ? Number(mine.rating) || 0 : 0;

  $$("#review-stars .star").forEach((btn) => {
    const on = Number(btn.dataset.star) <= state.reviewRating;
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", String(on));
  });

  const text = $("#review-text");
  if (text) text.value = mine ? mine.text || "" : "";
  if ($("#review-count")) $("#review-count").textContent = `${text ? text.value.length : 0} / 600`;
  if ($("#btn-review-save")) $("#btn-review-save").textContent = mine ? "Perbarui ulasan" : "Kirim ulasan";

  renderComposeAvatar();
}

function renderReviewList() {
  const list = $("#review-list");
  if (!list) return;

  const items = Object.entries(state.reviews || {})
    .map(([uid, review]) => ({ uid, ...review }))
    .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));

  if ($("#review-hint")) {
    $("#review-hint").textContent = items.length
      ? `${items.length} ulasan dari penonton`
      : "Belum ada ulasan. Jadilah yang pertama.";
  }
  if ($("#review-empty")) $("#review-empty").hidden = items.length > 0;

  list.innerHTML = items
    .map((item) => {
      const mine = item.uid === state.uid;
      const live = publicProfiles.get(item.uid) || null;
      const name = (live && live.name) || item.name || "Penonton";
      const photo = (live ? live.photo : item.photo) || "";
      return `<article class="review-item${mine ? " is-mine" : ""}">
        <div class="review-avatar">${avatarInner(name, photo)}</div>
        <div class="review-item-body">
          <div class="review-item-head">
            <strong>${esc(name)}${mine ? '<span class="review-you">kamu</span>' : ""}</strong>
            <span class="review-stars-mini" aria-label="${Number(item.rating) || 0} dari 5">${starRow(item.rating)}</span>
            <span class="review-time">${timeAgo(item.updatedAt)}</span>
            ${mine ? '<button class="review-delete" data-review-delete="1" title="Hapus ulasanmu" aria-label="Hapus ulasanmu">&times;</button>' : ""}
          </div>
          ${item.text ? `<p class="review-text">${esc(item.text)}</p>` : ""}
        </div>
      </article>`;
    })
    .join("");

  hydratePublicProfiles();
}

function subscribeReviews(movie) {
  unsubscribeReviews();
  state.reviews = {};
  state.reviewLoadedFor = null;
  hydrateReviewForm(movie);

  const list = $("#review-list");
  if (list) list.innerHTML = '<p class="review-loading">Memuat ulasan...</p>';
  if ($("#review-hint")) $("#review-hint").textContent = "Memuat ulasan...";
  if ($("#review-empty")) $("#review-empty").hidden = true;

  reviewUnsub = dbApi.onValue(
    dbRef(`reviews/${movie.tmdbId}`),
    (snapshot) => {
      state.reviews = snapshot.val() || {};
      renderReviewList();
      if (state.reviewLoadedFor !== movie.tmdbId) {
        state.reviewLoadedFor = movie.tmdbId;
        hydrateReviewForm(movie);
        renderReviewList();
      }
    },
    (err) => {
      console.warn("RTDB review read error:", err);
      if ($("#review-hint")) $("#review-hint").textContent = "Ulasan tidak bisa dimuat.";
    }
  );
}

function unsubscribeReviews() {
  if (reviewUnsub) {
    reviewUnsub();
    reviewUnsub = null;
  }
}

function saveReview() {
  if (!state.current || !state.uid) return;
  const text = $("#review-text").value.trim();
  const rating = state.reviewRating;
  const key = state.current.tmdbId;

  if (!rating && !text) {
    if (state.reviews[state.uid]) deleteReview();
    else toast("Pilih bintang atau tulis ulasan dulu.");
    return;
  }

  const name = displayName().slice(0, 40);
  const photo = displayPhoto();
  // Foto kustom berupa data URL terlalu besar untuk node ulasan, jadi hanya URL http yang disimpan.
  const storedPhoto = /^https?:\/\//.test(photo) ? photo.slice(0, 500) : null;

  dbApi
    .set(dbRef(`reviews/${key}/${state.uid}`), {
      uid: state.uid,
      name,
      photo: storedPhoto,
      rating: Number(rating) || 0,
      text: text.slice(0, 600),
      updatedAt: Date.now()
    })
    .then(() => {
      if ($("#btn-review-save")) $("#btn-review-save").textContent = "Perbarui ulasan";
      toast("Ulasan tersimpan dan tampil untuk penonton lain.");
    })
    .catch((err) => {
      console.warn("RTDB review write error:", err);
      toast("Gagal mengirim ulasan. Periksa koneksi internet.");
    });
}

function deleteReview() {
  if (!state.current || !state.uid) return;
  dbApi
    .remove(dbRef(`reviews/${state.current.tmdbId}/${state.uid}`))
    .then(() => {
      const text = $("#review-text");
      if (text) text.value = "";
      state.reviewRating = 0;
      hydrateReviewForm(state.current);
      renderReviewList();
      toast("Ulasanmu dihapus.");
    })
    .catch(() => toast("Gagal menghapus ulasan."));
}

/* -------------------------------------------------------------- collection */

function rowHtml(item, mode) {
  const meta =
    mode === "hist"
      ? `${esc(item.year)} &middot; ${timeAgo(item.watchedAt)}`
      : `${esc(item.year)} &middot; ${item.rating ? `${esc(item.rating)} rating` : "Belum ada rating"}`;
  return `
    <div class="row">
      <img class="row-poster" src="${esc(item.poster || FALLBACK_POSTER)}" alt="" width="46" height="69" loading="lazy">
      <button class="row-main" data-open="${esc(item.tmdbId)}">
        <span class="row-title">${esc(item.title)}</span>
        <span class="row-sub">${meta}</span>
      </button>
      <div class="row-actions">
        ${
          mode === "hist"
            ? `<button class="row-remove" data-remove-hist="${esc(item.tmdbId)}" title="Hapus dari riwayat" aria-label="Hapus ${esc(item.title)} dari riwayat">&times;</button>`
            : `<button class="row-remove" data-fav="${esc(item.tmdbId)}" title="Hapus dari favorit" aria-label="Hapus ${esc(item.title)} dari favorit">&times;</button>`
        }
      </div>
    </div>`;
}

function renderFavList() {
  const list = $("#list-fav");
  if (!list) return;
  list.innerHTML = data.fav.map((m) => rowHtml(m, "fav")).join("");
  $("#empty-fav").hidden = data.fav.length > 0;
  $("#tab-fav-count").textContent = String(data.fav.length);
  refreshFavUI();
}

function renderHistList() {
  const list = $("#list-hist");
  if (!list) return;
  list.innerHTML = data.hist.map((m) => rowHtml(m, "hist")).join("");
  $("#empty-hist").hidden = data.hist.length > 0;
  $("#btn-clear-history").hidden = data.hist.length === 0;
  $("#tab-hist-count").textContent = String(data.hist.length);
}

function renderCollectionCounts() {
  if ($("#badge-count")) $("#badge-count").textContent = String(data.fav.length);
  if ($("#tab-fav-count")) $("#tab-fav-count").textContent = String(data.fav.length);
  if ($("#tab-hist-count")) $("#tab-hist-count").textContent = String(data.hist.length);
}

function openDrawer(tab = "fav") {
  const drawer = $("#drawer");
  if (!drawer) return;
  renderFavList();
  renderHistList();
  renderStreak();
  switchDrawerTab(tab);
  drawer.hidden = false;
  document.body.style.overflow = "hidden";
  const first = drawer.querySelector(".drawer-tab.is-active");
  if (first) first.focus();
}

function closeDrawer() {
  const drawer = $("#drawer");
  if (!drawer || drawer.hidden) return;
  drawer.hidden = true;
  document.body.style.overflow = "";
}

function switchDrawerTab(tab) {
  $$(".drawer-tab").forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  ["fav", "hist", "streak"].forEach((name) => {
    const pane = $(`#pane-${name}`);
    if (pane) pane.hidden = name !== tab;
  });
}

/* ------------------------------------------------------------ random reel */

let reelTimers = [];
let reelClosed = false;

function clearReelTimers() {
  reelTimers.forEach((t) => clearTimeout(t));
  reelTimers = [];
}

function randomFrom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

async function randomPool() {
  let pool = Array.from(movieStore.values()).filter((m) => m.poster && m.poster !== FALLBACK_POSTER);
  if (pool.length < 8) {
    pool = pool.concat(FALLBACK_CATALOG);
  }
  if (!state.catalogLoaded) {
    await loadCatalog();
    pool = Array.from(movieStore.values()).filter((m) => m.poster);
  }
  return pool;
}

async function playRandom() {
  const overlay = $("#random-overlay");
  const panel = overlay.querySelector(".reel-panel");
  const pool = await randomPool();
  if (!pool.length) {
    toast("Belum ada judul untuk diacak. Coba muat ulang halaman.");
    return;
  }

  reelClosed = false;
  clearReelTimers();
  overlay.hidden = false;
  panel.classList.add("is-spinning");
  $("#reel-pool").textContent = String(pool.length);
  $("#reel-note").textContent = "Tunggu sebentar, roda sedang berputar.";

  const final = randomFrom(pool);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduce) {
    $("#reel-image").src = final.poster;
    $("#reel-title").textContent = final.title;
    reelTimers.push(
      setTimeout(() => {
        if (reelClosed) return;
        closeReel();
        openMovie(final);
      }, 500)
    );
    return;
  }

  let step = 0;
  const totalSteps = 9;
  const tick = () => {
    if (reelClosed) return;
    const pick = step >= totalSteps ? final : randomFrom(pool);
    $("#reel-image").src = pick.poster;
    $("#reel-image").alt = `Poster ${pick.title}`;
    $("#reel-title").textContent = pick.title;
    step += 1;

    if (step > totalSteps) {
      panel.classList.remove("is-spinning");
      $("#reel-note").textContent = "Ini pilihanmu. Membuka pemutar...";
      reelTimers.push(
        setTimeout(() => {
          if (reelClosed) return;
          closeReel();
          openMovie(final);
        }, 620)
      );
      return;
    }
    reelTimers.push(setTimeout(tick, step < totalSteps ? 90 : 320));
  };
  tick();
}

function closeReel() {
  reelClosed = true;
  clearReelTimers();
  const overlay = $("#random-overlay");
  if (overlay) overlay.hidden = true;
  const panel = overlay ? overlay.querySelector(".reel-panel") : null;
  if (panel) panel.classList.remove("is-spinning");
}

/* -------------------------------------------------------------------- auth */

let firebaseAuth = null;
let authApi = null;

function setAuthStatus(text) {
  const el = $("#auth-status");
  if (el) el.textContent = text;
}

function authMessage(text, info = false) {
  const el = $("#auth-msg");
  if (!el) return;
  if (!text) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.textContent = text;
  el.classList.toggle("is-info", info);
}

function mapAuthError(code) {
  const map = {
    "auth/invalid-email": "Format email belum benar. Contoh: nama@email.com.",
    "auth/missing-password": "Kata sandi belum diisi.",
    "auth/wrong-password": "Kata sandi salah. Coba lagi atau pakai lupa kata sandi.",
    "auth/invalid-credential": "Email atau kata sandi tidak cocok.",
    "auth/invalid-login-credentials": "Email atau kata sandi tidak cocok.",
    "auth/user-not-found": "Belum ada akun dengan email itu. Buat akun dulu.",
    "auth/email-already-in-use": "Email ini sudah terdaftar. Pilih tab Masuk.",
    "auth/weak-password": "Kata sandi terlalu lemah. Gunakan minimal 6 karakter.",
    "auth/too-many-requests": "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.",
    "auth/network-request-failed": "Tidak bisa menghubungi server. Periksa koneksi internet.",
    "auth/operation-not-allowed": "Metode masuk email belum diaktifkan di proyek Firebase ini.",
    "auth/configuration-not-found":
      "Autentikasi email belum diaktifkan untuk proyek Firebase ini. Buka Firebase Console, menu Authentication, aktifkan Email/Password, lalu muat ulang halaman.",
    "auth/unauthorized-domain":
      "Domain ini belum diizinkan di Firebase Authentication. Tambahkan domain hosting ke Authorized domains.",
    "auth/user-disabled": "Akun ini dinonaktifkan. Hubungi pemilik situs.",
    "auth/popup-closed-by-user": "Jendela Google ditutup sebelum selesai. Coba lagi.",
    "auth/cancelled-popup-request": "Proses masuk dibatalkan. Coba lagi.",
    "auth/redirect-cancelled-by-user": "Proses masuk dibatalkan. Coba lagi.",
    "auth/popup-blocked":
      "Browser memblokir jendela Google. Izinkan pop-up untuk situs ini, lalu coba lagi.",
    "auth/account-exists-with-different-credential":
      "Email Google ini sudah dipakai akun F-Play+ dengan kata sandi. Masuk pakai email dulu, lalu pilih Hubungkan akun Google di menu akun.",
    "auth/provider-already-linked": "Akun Google sudah terhubung ke akun ini.",
    "auth/credential-already-in-use":
      "Akun Google itu sudah terhubung ke akun F-Play+ lain. Pakai akun Google berbeda, atau masuk langsung dengan Google tersebut.",
    "auth/operation-not-supported-in-this-environment":
      "Browser ini tidak mendukung masuk lewat jendela Google. Coba di Chrome, Edge, atau Safari."
  };
  return map[code] || "Terjadi kendala saat memproses akun. Coba lagi sebentar.";
}

function switchAuthMode(mode) {
  state.mode = mode;
  const isSignup = mode === "signup";

  $("#tab-login").classList.toggle("is-active", !isSignup);
  $("#tab-signup").classList.toggle("is-active", isSignup);
  $("#tab-login").setAttribute("aria-selected", String(!isSignup));
  $("#tab-signup").setAttribute("aria-selected", String(isSignup));

  $("#field-name").hidden = !isSignup;
  $("#field-confirm").hidden = !isSignup;
  $("#row-terms").hidden = !isSignup;
  $("#btn-forgot").hidden = isSignup;
  $("#submit-label").textContent = isSignup ? "Buat akun" : "Masuk";
  $("#auth-title").textContent = isSignup ? "Buat akun F-Play+" : "Masuk untuk mulai nonton";
  $("#auth-sub").textContent = isSignup
    ? "Cukup email dan kata sandi. Favorit, riwayat, dan streak tersimpan di akunmu."
    : "Akun dipakai untuk menyimpan favorit, riwayat, dan streak harianmu.";

  $("#input-password").setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
  authMessage("");
}

function validateForm() {
  const email = $("#input-email").value.trim();
  const password = $("#input-password").value;
  const name = $("#input-name").value.trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    authMessage("Masukkan alamat email yang valid, misalnya nama@email.com.");
    $("#input-email").focus();
    return null;
  }

  if (state.mode === "signup") {
    if (name.length < 2) {
      authMessage("Nama tampilan minimal 2 karakter.");
      $("#input-name").focus();
      return null;
    }
    if (password.length < 6) {
      authMessage("Kata sandi minimal 6 karakter.");
      $("#input-password").focus();
      return null;
    }
    if (password !== $("#input-confirm").value) {
      authMessage("Kata sandi dan ulangannya belum sama.");
      $("#input-confirm").focus();
      return null;
    }
    if (!$("#input-terms").checked) {
      authMessage("Centang persetujuan penggunaan data akun dulu.");
      return null;
    }
  } else if (!password) {
    authMessage("Kata sandi belum diisi.");
    $("#input-password").focus();
    return null;
  }

  return { email, password, name };
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  if (!authApi || !firebaseAuth) {
    authMessage("Koneksi ke Firebase belum siap. Tunggu sebentar lalu coba lagi.");
    return;
  }

  const values = validateForm();
  if (!values) return;

  const submit = $("#btn-submit");
  const label = $("#submit-label").textContent;
  submit.disabled = true;
  $("#submit-label").textContent = "Memproses...";
  authMessage("");

  try {
    if (state.mode === "signup") {
      const cred = await authApi.createUserWithEmailAndPassword(firebaseAuth, values.email, values.password);
      if (cred.user && values.name) {
        await authApi.updateProfile(cred.user, { displayName: values.name });
        $("#user-name").textContent = values.name;
        applyAvatar(null, values.name);
      }
      toast(`Akun dibuat. Selamat menonton, ${values.name || "penonton"}.`);
    } else {
      await authApi.signInWithEmailAndPassword(firebaseAuth, values.email, values.password);
    }
  } catch (err) {
    authMessage(mapAuthError(err && err.code ? err.code : ""));
  } finally {
    submit.disabled = false;
    $("#submit-label").textContent = label;
  }
}

async function handleGoogle() {
  if (!authApi || !firebaseAuth) {
    authMessage("Koneksi ke Firebase belum siap. Tunggu sebentar lalu coba lagi.");
    return;
  }

  const btn = $("#btn-google");
  if (btn) btn.disabled = true;
  authMessage("");

  try {
    const provider = new authApi.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await authApi.signInWithPopup(firebaseAuth, provider);
    const name = (cred.user && cred.user.displayName) || "penonton";
    toast(
      cred.additionalUserInfo && cred.additionalUserInfo.isNewUser
        ? `Akun Google terhubung. Selamat menonton, ${name}.`
        : `Selamat datang lagi, ${name}.`
    );
  } catch (err) {
    const code = err && err.code ? err.code : "";
    if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      try {
        const provider = new authApi.GoogleAuthProvider();
        await authApi.signInWithRedirect(firebaseAuth, provider);
        return;
      } catch (redirectErr) {
        authMessage(mapAuthError(redirectErr && redirectErr.code ? redirectErr.code : ""));
      }
    } else {
      authMessage(mapAuthError(code));
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleLinkGoogle() {
  if (!authApi || !firebaseAuth) {
    toast("Koneksi ke Firebase belum siap. Tunggu sebentar lalu coba lagi.");
    return;
  }

  const user = firebaseAuth.currentUser;
  if (!user) {
    toast("Masuk dulu untuk menghubungkan akun Google.");
    return;
  }

  const providers = (user.providerData || []).map((item) => item.providerId);
  if (providers.includes("google.com")) {
    toast("Akun Google sudah terhubung ke akun ini.");
    return;
  }

  const provider = new authApi.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  try {
    const cred = await authApi.linkWithPopup(user, provider);
    const linked = cred.user || user;
    const googleData =
      (linked.providerData || []).find((item) => item.providerId === "google.com") || {};

    // Ambil foto/nama Google hanya bila profil akun ini belum punya.
    const patch = {};
    if (!linked.photoURL && googleData.photoURL) patch.photoURL = googleData.photoURL;
    if (!linked.displayName && googleData.displayName) patch.displayName = googleData.displayName;
    if (Object.keys(patch).length) {
      try {
        await authApi.updateProfile(linked, patch);
      } catch (profileErr) {
        console.warn("Profil Google gagal disalin:", profileErr);
      }
    }

    applyUserProfile(linked);
    toast("Akun Google terhubung. Favorit dan riwayatmu tetap di akun ini.");
  } catch (err) {
    const code = err && err.code ? err.code : "";
    if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
      try {
        const fallback = new authApi.GoogleAuthProvider();
        await authApi.linkWithRedirect(user, fallback);
        return;
      } catch (redirectErr) {
        toast(mapAuthError(redirectErr && redirectErr.code ? redirectErr.code : ""));
        return;
      }
    }
    if (code === "auth/account-exists-with-different-credential" || code === "auth/email-already-in-use") {
      toast("Email Google itu milik akun lain. Pakai akun Google yang berbeda.");
      return;
    }
    toast(mapAuthError(code));
  }
}

async function handleForgot() {
  if (!authApi || !firebaseAuth) return;
  const email = $("#input-email").value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    authMessage("Isi kolom email dulu, lalu tekan lupa kata sandi.");
    $("#input-email").focus();
    return;
  }
  try {
    await authApi.sendPasswordResetEmail(firebaseAuth, email);
    authMessage(`Tautan atur ulang kata sandi sudah dikirim ke ${email}.`, true);
  } catch (err) {
    authMessage(mapAuthError(err && err.code ? err.code : ""));
  }
}

/* ------------------------------------------------------- profil pengguna */

function renderProfileAvatarPreview() {
  const box = $("#pf-avatar");
  if (!box) return;
  const name = displayName();
  const photo = displayPhoto();
  const initial = `<span class="pf-initial">${esc(name.charAt(0).toUpperCase() || "F")}</span>`;
  box.innerHTML = photo
    ? `${initial}<img src="${esc(photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()" />`
    : initial;

  const google = $("#btn-pf-google");
  if (google) google.hidden = !(state.user && state.user.photoURL && state.profile.avatar);
  const clear = $("#btn-pf-clear");
  if (clear) clear.hidden = !state.profile.avatar;
}

function renderProfileFields() {
  if ($("#pf-name")) $("#pf-name").value = displayName();
  if ($("#pf-bio")) $("#pf-bio").value = state.profile.bio;
  if ($("#pf-bio-count")) $("#pf-bio-count").textContent = `${state.profile.bio.length} / 90`;
  renderProfileAvatarPreview();
}

function renderSettingsUI() {
  $$("#accent-swatches .swatch").forEach((btn) => {
    const on = btn.dataset.accent === state.settings.accent;
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-checked", String(on));
  });
  const calm = $("#set-calm");
  if (calm) {
    calm.classList.toggle("is-on", state.settings.calm);
    calm.setAttribute("aria-checked", String(state.settings.calm));
  }
  const lite = $("#set-lite");
  if (lite) {
    lite.classList.toggle("is-on", state.settings.lite);
    lite.setAttribute("aria-checked", String(state.settings.lite));
  }
}

function openProfileModal() {
  if (!state.user) return;
  const modal = $("#profile-modal");
  if (!modal) return;
  renderProfileFields();
  renderSettingsUI();
  modal.hidden = false;
}

function closeProfileModal() {
  const modal = $("#profile-modal");
  if (modal) modal.hidden = true;
}

function syncPublicProfileNow() {
  publicProfiles.set(state.uid, {
    name: displayName(),
    photo: displayPhoto(),
    bio: state.profile.bio
  });
  renderReviewList();
  renderProfileAvatarPreview();
  publishPublicProfile();
}

function saveAvatar(dataUrl) {
  if (!state.uid || !dbApi) return;
  state.profile = { ...state.profile, avatar: dataUrl };
  dbApi
    .set(dbRef(`users/${state.uid}/profile/avatar`), dataUrl)
    .then(() => {
      applyUserProfile(state.user);
      syncPublicProfileNow();
      toast("Foto profil diperbarui.");
    })
    .catch((err) => {
      console.warn("RTDB avatar write error:", err);
      toast("Foto gagal disimpan. Coba gambar lain.");
    });
}

function clearAvatar() {
  if (!state.uid || !dbApi) return;
  state.profile = { ...state.profile, avatar: "" };
  dbApi.remove(dbRef(`users/${state.uid}/profile/avatar`)).catch(() => {});
  applyUserProfile(state.user);
  syncPublicProfileNow();
  toast(
    state.user && state.user.photoURL
      ? "Foto profil kembali mengikuti foto akun Google."
      : "Foto profil dihapus, inisial nama dipakai."
  );
}

function handleAvatarFile(file) {
  if (!file) return;
  if (!/^image\//.test(file.type)) {
    toast("Pilih file gambar (JPG atau PNG).");
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    toast("Ukuran gambar maksimal 8 MB.");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const size = 176;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      const side = Math.min(img.width, img.height) || size;
      ctx.drawImage(
        img,
        (img.width - side) / 2,
        (img.height - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size
      );
      let dataUrl = canvas.toDataURL("image/jpeg", 0.72);
      if (dataUrl.length > AVATAR_LIMIT) dataUrl = canvas.toDataURL("image/jpeg", 0.5);
      if (dataUrl.length > AVATAR_LIMIT) {
        toast("Gambar masih terlalu besar. Coba foto lain.");
        return;
      }
      saveAvatar(dataUrl);
    };
    img.onerror = () => toast("Gambar tidak bisa dibaca.");
    img.src = String(reader.result || "");
  };
  reader.onerror = () => toast("Gambar tidak bisa dibaca.");
  reader.readAsDataURL(file);
}

async function saveProfile() {
  if (!state.uid || !dbApi) return;
  const name = ($("#pf-name").value || "").trim().slice(0, 32);
  const bio = ($("#pf-bio").value || "").trim().slice(0, 90);

  if (name.length < 2) {
    toast("Nama tampilan minimal 2 karakter.");
    $("#pf-name").focus();
    return;
  }

  state.profile = { ...state.profile, name, bio };
  try {
    await dbApi.update(dbRef(`users/${state.uid}/profile`), { name, bio });
  } catch (err) {
    console.warn("RTDB profile write error:", err);
    toast("Profil gagal disimpan. Coba lagi.");
    return;
  }

  if (authApi && firebaseAuth && state.user && state.user.displayName !== name) {
    authApi.updateProfile(state.user, { displayName: name }).catch(() => {});
  }

  applyUserProfile(state.user);
  syncPublicProfileNow();
  closeProfileModal();
  toast("Profil tersimpan.");
}

function updateLinkButton(user) {
  const btn = $("#btn-link-google");
  if (!btn) return;
  const providers = ((user && user.providerData) || []).map((item) => item.providerId);
  btn.hidden = !user || providers.includes("google.com") || !providers.includes("password");
}

function applyUserProfile(user) {
  if (!user) return;
  state.user = user;
  const name = displayName(user);
  if ($("#user-name")) $("#user-name").textContent = name;
  if ($("#user-email")) $("#user-email").textContent = user.email || "";
  applyAvatar(user, name);
  updateLinkButton(user);
  renderComposeAvatar();
  renderProfileAvatarPreview();
}

function applyAvatar(user, name) {
  const initial = $("#user-initial");
  const photo = $("#user-photo");
  const url = user ? displayPhoto(user) : "";

  if (initial) initial.textContent = (name || "F").charAt(0).toUpperCase() || "F";
  if (!photo) return;

  const fallback = () => {
    photo.hidden = true;
    photo.removeAttribute("src");
    if (initial) initial.hidden = false;
  };

  if (!url) {
    fallback();
    return;
  }

  photo.onerror = fallback;
  photo.hidden = false;
  if (initial) initial.hidden = true;
  photo.src = url;
}

function handleAuthChange(user) {
  if (user) {
    state.user = user;
    state.uid = user.uid;
    if (dbApi) subscribeUserData(user.uid);
    trackUserSession(user.uid);
    startPresence(user.uid);
    if (dbApi) {
      dbApi
        .get(dbApi.ref(rtdb, `users/${user.uid}/banned`))
        .then((snap) => {
          if (snap.val() === true && authApi && firebaseAuth) {
            authApi.signOut(firebaseAuth).catch(() => {});
            toast("Akun ini diblokir oleh admin.");
          }
        })
        .catch(() => {});
    }

    $("#auth-screen").hidden = true;
    $("#app").hidden = false;
    $("#auth-msg").hidden = true;

    if (state.profileUid !== user.uid) {
      state.profile = normalizeProfile(null);
      publishedProfile = "";
    }
    state.profileUid = user.uid;
    applyUserProfile(user);

    renderFavList();
    renderHistList();
    renderStreak();
    renderCollectionCounts();
    renderContinue();
    refreshFavUI();

    if (!state.catalogLoaded) {
      loadCatalog();
    }

    routeFromHash();
  } else {
    state.user = null;
    state.uid = null;
    data = { fav: [], hist: [], streak: emptyStreak() };
    state.reviews = {};
    state.profile = normalizeProfile(null);
    state.settings = normalizeSettings(null);
    state.profileUid = null;
    publishedProfile = "";
    publicProfiles.clear();
    applySettings();
    stopPresence();
    unsubscribeUserData();
    unsubscribeReviews();
    closeDrawer();
    closeReel();
    showHome({ push: false });
    $("#app").hidden = true;
    $("#auth-screen").hidden = false;
    $("#user-menu").hidden = true;
    $("#btn-user").setAttribute("aria-expanded", "false");
    applyAvatar(null, "F");
    updateLinkButton(null);
    setAuthStatus("Belum masuk.");
    authMessage("");
  }
}

async function initFirebase() {
  setAuthStatus("Menghubungkan ke Firebase...");
  try {
    const [{ initializeApp }, authMod] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-auth.js`)
    ]);
    const app = initializeApp(FIREBASE_CONFIG);
    authApi = authMod;
    firebaseAuth = authMod.getAuth(app);

    try {
      dbApi = await import(`${SDK}/firebase-database.js`);
      rtdb = dbApi.getDatabase(app);
    } catch (dbErr) {
      dbApi = null;
      console.warn("SDK Realtime Database gagal dimuat:", dbErr);
    }

    setAuthStatus("Siap.");

    authMod.onAuthStateChanged(
      firebaseAuth,
      handleAuthChange,
      (err) => {
        setAuthStatus("Sesi gagal dibaca.");
        authMessage(mapAuthError(err && err.code ? err.code : ""));
      }
    );

    // Menangkap error dari alur masuk Google yang memakai redirect penuh.
    authMod
      .getRedirectResult(firebaseAuth)
      .then((result) => {
        if (result && result.operationType === "link") {
          applyUserProfile(result.user);
          toast("Akun Google terhubung. Favorit dan riwayatmu tetap di akun ini.");
        }
      })
      .catch((err) => authMessage(mapAuthError(err && err.code ? err.code : "")));

    if (location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
      import(`${SDK}/firebase-analytics.js`)
        .then((analytics) => analytics.isSupported().then((ok) => ok && analytics.getAnalytics(app)))
        .catch(() => {});
    }
  } catch (err) {
    setAuthStatus("Gagal memuat SDK.");
    authMessage(
      "Tidak bisa memuat Firebase Authentication. Periksa koneksi internet, lalu muat ulang halaman."
    );
  }
}

/* ------------------------------------------------------------------ toast */

let toastTimer = null;

function toast(message) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-on"), 2800);
}

/* ---------------------------------------------------------------- routing */

async function openById(id, options) {
  let movie = movieStore.get(String(id));
  if (!movie) {
    const entry = data.fav.concat(data.hist).find((m) => String(m.tmdbId) === String(id));
    if (entry) movie = { ...entry, id: entry.tmdbId };
    if (!movie) movie = await fetchDetails(id);
  }
  if (movie) {
    closeDrawer();
    openMovie(movie, options);
  } else {
    toast("Detail film tidak bisa dimuat. Coba lagi.");
  }
}

function isAdmin() {
  return !!(state.user && state.user.email && state.user.email.toLowerCase() === ADMIN_EMAIL);
}

function showAdmin() {
  const home = $("#home-view");
  const theater = $("#theater-view");
  const admin = $("#admin-view");
  if (!home || !theater || !admin) return;
  home.hidden = true;
  theater.hidden = true;
  admin.hidden = false;
  $("#player").src = "about:blank";
  document.title = "Admin | F-Play+";
  if (isAdmin()) {
    const denied = $("#admin-denied");
    if (denied) denied.hidden = true;
    const tabs = document.querySelector(".admin-tabs");
    if (tabs) tabs.hidden = false;
    const actions = document.querySelector(".admin-head-actions");
    if (actions) actions.hidden = false;
    document.querySelectorAll(".admin-pane").forEach((p) => (p.hidden = true));
    const ov = $("#admin-pane-overview");
    if (ov) ov.hidden = false;
    document.querySelectorAll(".admin-tab").forEach((b) => b.classList.toggle("is-active", b.dataset.adminTab === "overview"));
    adminCurrentTab = "overview";
    loadAdminData();
  } else {
    $("#admin-status").textContent = `Akses ditolak. Masuk dengan akun pemilik. (Email saat ini: ${state.user && state.user.email ? state.user.email : "-"})`;
    const denied = $("#admin-denied");
    if (denied) denied.hidden = false;
    document.querySelectorAll(".admin-pane").forEach((p) => (p.hidden = true));
    const tabs = document.querySelector(".admin-tabs");
    if (tabs) tabs.hidden = true;
    const actions = document.querySelector(".admin-head-actions");
    if (actions) actions.hidden = true;
  }
}

async function loadAdminData() {
  if (!dbApi || !rtdb) {
    $("#admin-status").textContent = "Database tidak tersedia.";
    return;
  }
  $("#admin-status").textContent = "Memuat data...";
  try {
    const snap = await dbApi.get(dbApi.ref(rtdb, "users"));
    adminUsers = snap.val() || {};
    // Gabungkan profil publik (/public) agar nama akun lama yang belum punya profile tetap tampil.
    try {
      const pSnap = await dbApi.get(dbApi.ref(rtdb, "public"));
      const publicData = pSnap.val() || {};
      Object.keys(adminUsers).forEach((uid) => {
        if (publicData[uid]) adminUsers[uid].public = publicData[uid];
      });
      // Akun yang hanya ada di /public (sangat lama) tetap dimasukkan.
      Object.keys(publicData).forEach((uid) => {
        if (!adminUsers[uid]) adminUsers[uid] = { public: publicData[uid] };
      });
    } catch (e) { console.warn(e); }
    const rSnap = await dbApi.get(dbApi.ref(rtdb, "reviews"));
    const reviewsRaw = rSnap.val() || {};
    adminReviews = [];
    Object.entries(reviewsRaw).forEach(([tmdbId, byUser]) => {
      Object.entries(byUser || {}).forEach(([uid, r]) => {
        const row = { tmdbId, uid, ...(r || {}) };
        if (!row.uid) row.uid = uid;
        if (!row.name || !String(row.name).trim()) row.name = adminUserName(adminUsers[uid], uid);
        adminReviews.push(row);
      });
    });
    adminReviews.sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
    adminUserPage = 1;
    adminReviewPage = 1;
    adminUserSelected = new Set();
    adminReviewSelected = new Set();
    renderAdminAll();
    $("#admin-status").textContent = "Data terbaru.";
  } catch (err) {
    console.error(err);
    $("#admin-status").textContent = "Gagal memuat data. Pastikan akun ini admin.";
  }
}

function renderAdminAll() {
  renderOverview();
  renderUsers();
  renderMovies();
  renderReviews();
  renderActivity();
}

function adminUserName(u, uid) {
  if (!u) return uid ? String(uid).slice(0, 8) : "-";
  const candidate =
    (u.profile && u.profile.name) ||
    (u.public && u.public.name) ||
    u.name ||
    (u.public && u.public.displayName) ||
    "";
  const trimmed = String(candidate || "").trim();
  if (trimmed) return trimmed;
  return uid ? String(uid).slice(0, 8) : "-";
}

function adminDeriveLastActive(u, uid) {
  if (u && u.lastActive) return u.lastActive;
  let max = 0;
  if (u) {
    if (u.public && u.public.updatedAt) max = Math.max(max, Number(u.public.updatedAt) || 0);
    if (u.favorites) Object.values(u.favorites).forEach((f) => { if (f && f.addedAt) max = Math.max(max, Number(f.addedAt) || 0); });
    if (u.history) Object.values(u.history).forEach((h) => { if (h && h.watchedAt) max = Math.max(max, Number(h.watchedAt) || 0); });
  }
  (adminReviews || []).forEach((r) => { if (r.uid === uid && r.updatedAt) max = Math.max(max, Number(r.updatedAt) || 0); });
  return max || null;
}

function adminDeriveCreatedAt(u, uid) {
  if (u && u.createdAt) return u.createdAt;
  let min = Infinity;
  if (u) {
    if (u.public && u.public.updatedAt) min = Math.min(min, Number(u.public.updatedAt) || Infinity);
    if (u.favorites) Object.values(u.favorites).forEach((f) => { if (f && f.addedAt) min = Math.min(min, Number(f.addedAt) || Infinity); });
    if (u.history) Object.values(u.history).forEach((h) => { if (h && h.watchedAt) min = Math.min(min, Number(h.watchedAt) || Infinity); });
  }
  (adminReviews || []).forEach((r) => { if (r.uid === uid && r.updatedAt) min = Math.min(min, Number(r.updatedAt) || Infinity); });
  return min === Infinity ? null : min;
}

function adminUserRows() {
  const now = Date.now();
  return Object.entries(adminUsers || {}).map(([uid, u]) => {
    const name = adminUserName(u, uid);
    const fav = u && u.favorites ? Object.keys(u.favorites).length : 0;
    const hist = u && u.history ? Object.keys(u.history).length : 0;
    const streak = (u && u.streak && u.streak.current) || 0;
    const longest = (u && u.streak && u.streak.longest) || 0;
    const banned = !!(u && u.banned);
    const lastActive = adminDeriveLastActive(u, uid);
    const createdAt = adminDeriveCreatedAt(u, uid);
    const visits = (u && u.visits) || 0;
    const reviewsCount = adminReviews.filter((r) => r.uid === uid).length;
    const score = fav * 2 + hist + reviewsCount * 5 + streak * 3 + visits;
    const online = !banned && !!lastActive && now - lastActive < 5 * 60 * 1000;
    const status = banned ? "banned" : lastActive && now - lastActive < 30 * 86400000 ? "active" : "inactive";
    const isNew = !!(createdAt && now - createdAt < 7 * 86400000);
    return { uid, name, fav, hist, streak, longest, banned, lastActive, createdAt, visits, reviewsCount, score, status, isNew, online };
  });
}

function filteredUsers() {
  const q = ($("#admin-search") ? $("#admin-search").value : "").toLowerCase().trim();
  const statusFilter = $("#admin-user-filter-status") ? $("#admin-user-filter-status").value : "all";
  const now = Date.now();
  let rows = adminUserRows();
  if (q) rows = rows.filter((r) => r.name.toLowerCase().includes(q) || r.uid.toLowerCase().includes(q));
  if (statusFilter === "banned") rows = rows.filter((r) => r.banned);
  else if (statusFilter === "online") rows = rows.filter((r) => r.online);
  else if (statusFilter === "active") rows = rows.filter((r) => !r.banned && r.lastActive && now - r.lastActive < 30 * 86400000);
  else if (statusFilter === "inactive") rows = rows.filter((r) => !r.banned && (!r.lastActive || now - r.lastActive >= 30 * 86400000));
  else if (statusFilter === "new") rows = rows.filter((r) => r.isNew);
  const sort = $("#admin-user-sort") ? $("#admin-user-sort").value : "hist";
  const sortFn = {
    hist: (a, b) => b.hist - a.hist,
    fav: (a, b) => b.fav - a.fav,
    streak: (a, b) => b.streak - a.streak,
    active: (a, b) => (b.lastActive || 0) - (a.lastActive || 0),
    created: (a, b) => (b.createdAt || 0) - (a.createdAt || 0),
    name: (a, b) => a.name.localeCompare(b.name),
    visits: (a, b) => b.visits - a.visits
  }[sort] || ((a, b) => 0);
  rows.sort(sortFn);
  return rows;
}

function renderOverview() {
  const rows = adminUserRows();
  const totalUsers = rows.length;
  const now = Date.now();
  const active7 = rows.filter((r) => !r.banned && r.lastActive && now - r.lastActive < 7 * 86400000).length;
  const onlineNow = rows.filter((r) => r.online).length;
  const banned = rows.filter((r) => r.banned).length;
  const new7 = rows.filter((r) => r.isNew).length;
  const totalFav = rows.reduce((a, r) => a + r.fav, 0);
  const totalHist = rows.reduce((a, r) => a + r.hist, 0);
  const totalReviews = adminReviews.length;
  const topStreak = rows.reduce((a, r) => Math.max(a, r.streak), 0);
  const totalVisits = rows.reduce((a, r) => a + r.visits, 0);
  const avg = (n) => (totalUsers ? (n / totalUsers).toFixed(1) : "0");
  const avgRating = totalReviews ? (adminReviews.reduce((a, r) => a + (r.rating || 0), 0) / totalReviews).toFixed(1) : "0";

  const setText = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  setText("#admin-total-users", totalUsers);
  setText("#admin-new-users", `${new7} baru (7h)`);
  setText("#admin-active-7d", active7);
  setText("#admin-active-pct", `${totalUsers ? Math.round((active7 / totalUsers) * 100) : 0}% aktif`);
  setText("#admin-online-now", onlineNow);
  setText("#admin-online-pct", `${totalUsers ? Math.round((onlineNow / totalUsers) * 100) : 0}% dari total`);
  setText("#admin-total-banned", banned);
  setText("#admin-banned-pct", `${totalUsers ? Math.round((banned / totalUsers) * 100) : 0}% dari total`);
  setText("#admin-total-fav", totalFav);
  setText("#admin-avg-fav", `${avg(totalFav)} rata2`);
  setText("#admin-total-hist", totalHist);
  setText("#admin-avg-hist", `${avg(totalHist)} rata2`);
  setText("#admin-total-reviews", totalReviews);
  setText("#admin-avg-rating", `${avgRating}★ rata2`);
  setText("#admin-top-streak", topStreak);
  setText("#admin-avg-streak", `${avg(rows.reduce((a, r) => a + r.streak, 0))} rata2`);
  setText("#admin-total-visits", totalVisits);
  setText("#admin-avg-visits", `${avg(totalVisits)} rata2`);

  // charts: last 14 days
  const days = 14;
  const activeBuckets = [];
  const signupBuckets = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const dayEnd = dayStart + 86400000;
    const label = `${d.getDate()}/${d.getMonth() + 1}`;
    const activeCount = rows.filter((r) => r.lastActive && r.lastActive >= dayStart && r.lastActive < dayEnd).length;
    const signupCount = rows.filter((r) => r.createdAt && r.createdAt >= dayStart && r.createdAt < dayEnd).length;
    activeBuckets.push({ label, value: activeCount });
    signupBuckets.push({ label, value: signupCount });
  }
  renderBarChart($("#chart-active"), activeBuckets);
  renderBarChart($("#chart-signup"), signupBuckets);

  // top watched movies
  const stats = movieStats();
  const topWatched = stats.slice().sort((a, b) => b.watched - a.watched).slice(0, 8);
  const topFav = stats.slice().sort((a, b) => b.fav - a.fav).slice(0, 8);
  const renderRank = (container, list, key, suffix) => {
    if (!container) return;
    if (!list.length) { container.innerHTML = "<p class='empty'>Belum ada data.</p>"; return; }
    const max = Math.max(1, ...list.map((x) => x[key]));
    container.innerHTML = list
      .map((m, i) => {
        const w = Math.round((m[key] / max) * 100);
        return `<div class="rank-row"><span class="rank-idx">${i + 1}</span><span class="rank-title">${esc(m.title)}</span><div class="rank-bar"><div class="rank-bar-fill" style="width:${w}%"></div></div><span class="rank-val">${m[key]} ${suffix}</span></div>`;
      })
      .join("");
  };
  renderRank($("#admin-top-watched"), topWatched, "watched", "tonton");
  renderRank($("#admin-top-fav"), topFav, "fav", "favorit");
  setText("#admin-top-watched-note", `${topWatched.length} judul`);
  setText("#admin-top-fav-note", `${topFav.length} judul`);
}

function renderBarChart(container, buckets) {
  if (!container) return;
  const max = Math.max(1, ...buckets.map((b) => b.value));
  container.innerHTML = buckets
    .map((b) => {
      const h = Math.round((b.value / max) * 100);
      return `<div class="bar-col" title="${esc(b.label)}: ${b.value}"><div class="bar" style="height:${h}%"></div><span class="bar-label">${esc(b.label)}</span></div>`;
    })
    .join("");
}

function movieStats() {
  const watched = {};
  const fav = {};
  const reviewed = {};
  Object.values(adminUsers || {}).forEach((u) => {
    if (u && u.history) Object.values(u.history).forEach((h) => { const id = h && h.tmdbId; if (id) watched[id] = (watched[id] || 0) + 1; });
    if (u && u.favorites) Object.values(u.favorites).forEach((f) => { const id = f && f.tmdbId; if (id) fav[id] = (fav[id] || 0) + 1; });
  });
  adminReviews.forEach((r) => {
    if (!reviewed[r.tmdbId]) reviewed[r.tmdbId] = { count: 0, sum: 0 };
    reviewed[r.tmdbId].count++;
    reviewed[r.tmdbId].sum += r.rating || 0;
  });
  const titleOf = (id) => {
    const m = movieStore.get(String(id));
    if (m) return m.title;
    for (const u of Object.values(adminUsers || {})) {
      if (u && u.history) { const h = Object.values(u.history).find((x) => String(x && x.tmdbId) === String(id)); if (h) return h.title; }
      if (u && u.favorites) { const f = Object.values(u.favorites).find((x) => String(x && x.tmdbId) === String(id)); if (f) return f.title; }
    }
    return String(id);
  };
  const allIds = new Set([...Object.keys(watched), ...Object.keys(fav), ...Object.keys(reviewed)]);
  return [...allIds].map((id) => ({
    id,
    title: titleOf(id),
    watched: watched[id] || 0,
    fav: fav[id] || 0,
    reviewed: (reviewed[id] || {}).count || 0,
    avgRating: reviewed[id] ? reviewed[id].sum / reviewed[id].count : 0
  }));
}

function renderMovies() {
  const stats = movieStats();
  const watched = stats.slice().sort((a, b) => b.watched - a.watched);
  const fav = stats.slice().sort((a, b) => b.fav - a.fav);
  const rev = stats.slice().sort((a, b) => b.reviewed - a.reviewed);
  const renderRank = (container, list, key, suffix) => {
    if (!container) return;
    const top = list.slice(0, 10);
    if (!top.length) { container.innerHTML = "<p class='empty'>Belum ada data.</p>"; return; }
    const max = Math.max(1, ...top.map((x) => x[key]));
    container.innerHTML = top
      .map((m, i) => {
        const w = Math.round((m[key] / max) * 100);
        return `<div class="rank-row"><span class="rank-idx">${i + 1}</span><span class="rank-title">${esc(m.title)}</span><div class="rank-bar"><div class="rank-bar-fill" style="width:${w}%"></div></div><span class="rank-val">${m[key]} ${suffix}</span></div>`;
      })
      .join("");
  };
  renderRank($("#admin-movies-watched"), watched, "watched", "tonton");
  renderRank($("#admin-movies-fav"), fav, "fav", "favorit");
  renderRank($("#admin-movies-rev"), rev, "reviewed", "ulasan");
  const setText = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  setText("#admin-movies-watched-note", `${watched.length} judul`);
  setText("#admin-movies-fav-note", `${fav.length} judul`);
  setText("#admin-movies-rev-note", `${rev.length} judul`);
  setText("#admin-movies-all-note", `${stats.length} judul unik`);
  const body = $("#admin-movie-body");
  if (body) {
    body.innerHTML = stats
      .sort((a, b) => b.watched + b.fav + b.reviewed - (a.watched + a.fav + a.reviewed))
      .slice(0, 40)
      .map(
        (m) =>
          `<tr><td>${esc(m.title)}</td><td>${m.watched}</td><td>${m.fav}</td><td>${m.reviewed}</td><td>${m.avgRating ? m.avgRating.toFixed(1) + "★" : "-"}</td></tr>`
      )
      .join("");
  }
}

function renderUsers() {
  const rows = filteredUsers();
  const totalPages = Math.max(1, Math.ceil(rows.length / ADMIN_USER_PAGE_SIZE));
  if (adminUserPage > totalPages) adminUserPage = totalPages;
  const start = (adminUserPage - 1) * ADMIN_USER_PAGE_SIZE;
  const pageRows = rows.slice(start, start + ADMIN_USER_PAGE_SIZE);
  const body = $("#admin-user-body");
  if (body) {
    body.innerHTML = pageRows
      .map((r) => {
        const checked = adminUserSelected.has(r.uid) ? "checked" : "";
        const statusBadge = r.banned ? "<span class='badge badge-ban'>Blokir</span>" : r.online ? "<span class='badge badge-online'>Online</span>" : r.status === "active" ? "<span class='badge badge-ok'>Aktif</span>" : "<span class='badge badge-idle'>Nonaktif</span>";
        return `<tr data-uid="${esc(r.uid)}" class="${r.banned ? "is-banned" : ""}">
          <td><input type="checkbox" class="row-check" data-uid="${esc(r.uid)}" ${checked} /></td>
          <td>${esc(r.name)}</td>
          <td class="mono">${esc(r.uid.slice(0, 10))}…</td>
          <td>${statusBadge}</td>
          <td>${r.fav}</td>
          <td>${r.hist}</td>
          <td>${r.streak}</td>
          <td>${r.visits}</td>
          <td>${r.lastActive ? new Date(r.lastActive).toLocaleString("id-ID") : "-"}</td>
          <td>${r.score}</td>
        </tr>`;
      })
      .join("");
    body.querySelectorAll("tr").forEach((tr) => {
      tr.addEventListener("click", (e) => {
        if (e.target && e.target.classList && e.target.classList.contains("row-check")) return;
        openAdminUser(tr.dataset.uid);
      });
    });
    body.querySelectorAll(".row-check").forEach((cb) => {
      cb.addEventListener("change", () => {
        if (cb.checked) adminUserSelected.add(cb.dataset.uid);
        else adminUserSelected.delete(cb.dataset.uid);
        syncCheckAll();
      });
      cb.addEventListener("click", (e) => e.stopPropagation());
    });
  }
  const countEl = $("#admin-user-count");
  if (countEl) countEl.textContent = `${rows.length} pengguna (hal. ${adminUserPage}/${totalPages})`;
  renderPagination($("#admin-user-pagination"), adminUserPage, totalPages, (p) => { adminUserPage = p; renderUsers(); });
}

function syncCheckAll() {
  const head = $("#admin-user-check-head");
  if (!head) return;
  const visible = filteredUsers().slice((adminUserPage - 1) * ADMIN_USER_PAGE_SIZE, adminUserPage * ADMIN_USER_PAGE_SIZE);
  head.checked = visible.length > 0 && visible.every((r) => adminUserSelected.has(r.uid));
}

function renderReviews() {
  const q = ($("#admin-review-search") ? $("#admin-review-search").value : "").toLowerCase().trim();
  const ratingFilter = $("#admin-review-filter-rating") ? $("#admin-review-filter-rating").value : "all";
  const sort = $("#admin-review-sort") ? $("#admin-review-sort").value : "newest";
  let items = adminReviews.slice();
  if (q) items = items.filter((r) => (r.text || "").toLowerCase().includes(q) || (r.name || "").toLowerCase().includes(q) || String(r.tmdbId).includes(q));
  if (ratingFilter !== "all") items = items.filter((r) => String(r.rating) === ratingFilter);
  if (sort === "newest") items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  else if (sort === "oldest") items.sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0));
  else if (sort === "rating-high") items.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  else if (sort === "rating-low") items.sort((a, b) => (a.rating || 0) - (b.rating || 0));

  const totalPages = Math.max(1, Math.ceil(items.length / ADMIN_REVIEW_PAGE_SIZE));
  if (adminReviewPage > totalPages) adminReviewPage = totalPages;
  const start = (adminReviewPage - 1) * ADMIN_REVIEW_PAGE_SIZE;
  const pageItems = items.slice(start, start + ADMIN_REVIEW_PAGE_SIZE);
  const list = $("#admin-review-list");
  if (list) {
    list.innerHTML = pageItems
      .map((r) => {
        const checked = adminReviewSelected.has(`${r.tmdbId}|${r.uid}`) ? "checked" : "";
        return `<div class="admin-review-item">
          <div class="admin-review-head">
            <input type="checkbox" class="review-check" data-key="${esc(r.tmdbId)}|${esc(r.uid)}" ${checked} />
            <div class="meta">${esc(r.name || adminUserName(adminUsers[r.uid], r.uid) || r.uid)} · film ${esc(r.tmdbId)} · ${r.rating || 0}★ · ${r.updatedAt ? new Date(r.updatedAt).toLocaleString("id-ID") : ""}</div>
          </div>
          <div class="admin-review-text">${esc(r.text || "")}</div>
          <div class="admin-review-actions">
            <button class="btn btn-quiet btn-sm" data-del-review="${esc(r.tmdbId)}" data-uid="${esc(r.uid)}">Hapus</button>
          </div>
        </div>`;
      })
      .join("") || "<p class='empty'>Belum ada ulasan.</p>";
    list.querySelectorAll("[data-del-review]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await deleteAdminReview(btn.dataset.delReview, btn.dataset.uid);
        await loadAdminData();
      });
    });
    list.querySelectorAll(".review-check").forEach((cb) => {
      cb.addEventListener("change", () => {
        if (cb.checked) adminReviewSelected.add(cb.dataset.key);
        else adminReviewSelected.delete(cb.dataset.key);
      });
    });
  }
  const countEl = $("#admin-review-count2");
  if (countEl) countEl.textContent = `${items.length} ulasan (hal. ${adminReviewPage}/${totalPages})`;
  renderPagination($("#admin-review-pagination"), adminReviewPage, totalPages, (p) => { adminReviewPage = p; renderReviews(); });
}

function renderActivity() {
  const onlineRows = adminUserRows().filter((r) => r.online).sort((a, b) => (b.lastActive || 0) - (a.lastActive || 0));
  const onlineList = $("#admin-online-list");
  if (onlineList) {
    onlineList.innerHTML = onlineRows.length
      ? onlineRows.map((r) => `<div class="online-item"><span class="online-dot"></span><span class="online-name">${esc(r.name)}</span><span class="online-time">aktif ${timeAgo(r.lastActive)}</span></div>`).join("")
      : "<p class='empty'>Tidak ada pengguna online saat ini.</p>";
  }
  const onlineNote = $("#admin-online-note");
  if (onlineNote) onlineNote.textContent = `${onlineRows.length} pengguna sedang online`;

  const events = [];
  Object.entries(adminUsers || {}).forEach(([uid, u]) => {
    const name = adminUserName(u, uid);
    const created = adminDeriveCreatedAt(u, uid);
    if (created) events.push({ ts: created, type: "signup", text: `${name} bergabung` });
    if (u && u.favorites) Object.values(u.favorites).forEach((f) => { if (f && f.addedAt) events.push({ ts: f.addedAt, type: "fav", text: `${name} menambahkan favorit ${f.title || f.tmdbId}` }); });
    if (u && u.history) Object.values(u.history).forEach((h) => { if (h && h.watchedAt) events.push({ ts: h.watchedAt, type: "watch", text: `${name} menonton ${h.title || h.tmdbId}` }); });
  });
  adminReviews.forEach((r) => { if (r.updatedAt) events.push({ ts: r.updatedAt, type: "review", text: `${r.name || r.uid} mengulas film ${r.tmdbId} (${r.rating || 0}★)` }); });
  events.sort((a, b) => b.ts - a.ts);
  const top = events.slice(0, 60);
  const feed = $("#admin-activity-feed");
  if (feed) {
    feed.innerHTML = top
      .map((e) => `<div class="activity-item"><span class="activity-dot activity-${e.type}"></span><span class="activity-text">${esc(e.text)}</span><span class="activity-time">${timeAgo(e.ts)}</span></div>`)
      .join("") || "<p class='empty'>Belum ada aktivitas.</p>";
  }
  const note = $("#admin-activity-note");
  if (note) note.textContent = `${top.length} dari ${events.length} aktivitas`;
}

function renderPagination(container, page, totalPages, onPage) {
  if (!container) return;
  if (totalPages <= 1) { container.innerHTML = ""; return; }
  let html = `<button class="btn btn-quiet btn-sm" data-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>‹</button>`;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 2) {
      html += `<button class="btn btn-quiet btn-sm ${i === page ? "is-active" : ""}" data-page="${i}">${i}</button>`;
    } else if (i === 2 && page > 4) {
      html += `<span class="pag-ellipsis">…</span>`;
    } else if (i === totalPages - 1 && page < totalPages - 3) {
      html += `<span class="pag-ellipsis">…</span>`;
    }
  }
  html += `<button class="btn btn-quiet btn-sm" data-page="${page + 1}" ${page >= totalPages ? "disabled" : ""}>›</button>`;
  container.innerHTML = html;
  container.querySelectorAll("button[data-page]").forEach((b) => {
    b.addEventListener("click", () => {
      const p = Number(b.dataset.page);
      if (p >= 1 && p <= totalPages) onPage(p);
    });
  });
}

function switchAdminTab(name) {
  adminCurrentTab = name;
  document.querySelectorAll(".admin-tab").forEach((b) => b.classList.toggle("is-active", b.dataset.adminTab === name));
  document.querySelectorAll(".admin-pane").forEach((p) => (p.hidden = true));
  const pane = $("#admin-pane-" + name);
  if (pane) pane.hidden = false;
  if (name === "overview") renderOverview();
  if (name === "users") renderUsers();
  if (name === "movies") renderMovies();
  if (name === "reviews") renderReviews();
  if (name === "activity") renderActivity();
}

async function openAdminUser(uid) {
  if (!uid || !adminUsers[uid]) return;
  adminSelectedUid = uid;
  const u = adminUsers[uid];
  $("#admin-user-title").textContent = `Pengguna: ${adminUserName(u, uid)}`;
  $("#admin-edit-name").value = (u.profile && u.profile.name) || (u.public && u.public.name) || u.name || "";
  $("#admin-edit-bio").value = (u.profile && u.profile.bio) || (u.public && u.public.bio) || "";
  $("#admin-edit-banned").checked = !!u.banned;

  const favs = u.favorites ? Object.values(u.favorites) : [];
  $("#admin-fav-count").textContent = favs.length;
  $("#admin-fav-list").innerHTML = favs.map((m) => `<div class="list-item"><span>${esc(m.title || m.tmdbId)}</span></div>`).join("") || "<p class=\"empty\">Belum ada favorit.</p>";

  const hists = u.history ? Object.values(u.history) : [];
  $("#admin-hist-count").textContent = hists.length;
  $("#admin-hist-list").innerHTML = hists.slice(0, 30).map((m) => `<div class="list-item"><span>${esc(m.title || m.tmdbId)}</span><small>${m.watchedAt ? new Date(m.watchedAt).toLocaleDateString("id-ID") : ""}</small></div>`).join("") || "<p class=\"empty\">Belum ada riwayat.</p>";

  const userReviews = adminReviews.filter((r) => r.uid === uid);
  $("#admin-review-count").textContent = userReviews.length;
  $("#admin-user-reviews").innerHTML = userReviews.map((r) => `<div class="admin-review-item"><div class="meta">film ${esc(r.tmdbId)} · ${r.rating || 0}★</div><div>${esc(r.text || "")}</div><button class="btn btn-quiet btn-sm" data-del-review="${esc(r.tmdbId)}" data-uid="${esc(uid)}">Hapus ulasan</button></div>`).join("") || "<p class=\"empty\">Belum ada ulasan.</p>";
  $("#admin-user-reviews").querySelectorAll("[data-del-review]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await deleteAdminReview(btn.dataset.delReview, btn.dataset.uid);
      openAdminUser(uid);
    });
  });

  $("#admin-user-modal").hidden = false;
}

async function saveAdminUser() {
  if (!adminSelectedUid) return;
  const uid = adminSelectedUid;
  const name = $("#admin-edit-name").value.trim();
  const bio = $("#admin-edit-bio").value.trim();
  const banned = $("#admin-edit-banned").checked;
  try {
    await dbApi.update(dbApi.ref(rtdb, `users/${uid}/profile`), { name, bio });
    if (banned) await dbApi.set(dbApi.ref(rtdb, `users/${uid}/banned`), true);
    else await dbApi.remove(dbApi.ref(rtdb, `users/${uid}/banned`));
    await dbApi.update(dbApi.ref(rtdb, `public/${uid}`), { name, bio, updatedAt: Date.now() });
    toast("Perubahan disimpan.");
    if (adminUsers[uid]) {
      adminUsers[uid].profile = { ...(adminUsers[uid].profile || {}), name, bio };
      adminUsers[uid].banned = banned;
      if (adminUsers[uid].public) adminUsers[uid].public.name = name;
    }
    renderAdminAll();
    $("#admin-user-modal").hidden = true;
  } catch (err) {
    console.error(err);
    toast("Gagal menyimpan perubahan.");
  }
}

async function deleteAdminUser(uidOverride) {
  const uid = uidOverride || adminSelectedUid;
  if (!uid) return;
  if (!confirm("Hapus akun dan semua datanya? Tindakan ini tidak bisa dibatalkan.")) return;
  try {
    await dbApi.remove(dbApi.ref(rtdb, `users/${uid}`));
    await dbApi.remove(dbApi.ref(rtdb, `public/${uid}`));
    const rSnap = await dbApi.get(dbApi.ref(rtdb, "reviews"));
    const allReviews = rSnap.val() || {};
    for (const tmdbId of Object.keys(allReviews)) {
      if (allReviews[tmdbId] && allReviews[tmdbId][uid]) {
        await dbApi.remove(dbApi.ref(rtdb, `reviews/${tmdbId}/${uid}`));
      }
    }
    delete adminUsers[uid];
    adminUserSelected.delete(uid);
    toast("Akun dihapus.");
    renderAdminAll();
    const modal = $("#admin-user-modal");
    if (modal) modal.hidden = true;
  } catch (err) {
    console.error(err);
    toast("Gagal menghapus akun.");
  }
}

async function deleteAdminReview(tmdbId, uid) {
  try {
    await dbApi.remove(dbApi.ref(rtdb, `reviews/${tmdbId}/${uid}`));
    toast("Ulasan dihapus.");
  } catch (err) {
    console.error(err);
    toast("Gagal menghapus ulasan.");
  }
}

async function bulkBanUsers(ban) {
  const uids = [...adminUserSelected];
  if (!uids.length) { toast("Pilih pengguna dulu."); return; }
  if (ban && !confirm(`Blokir ${uids.length} pengguna?`)) return;
  for (const uid of uids) {
    try {
      if (ban) await dbApi.set(dbApi.ref(rtdb, `users/${uid}/banned`), true);
      else await dbApi.remove(dbApi.ref(rtdb, `users/${uid}/banned`));
      if (adminUsers[uid]) adminUsers[uid].banned = ban;
    } catch (e) { console.warn(e); }
  }
  toast(ban ? "Pengguna diblokir." : "Blokir dibuka.");
  renderAdminAll();
}

async function bulkDeleteUsers() {
  const uids = [...adminUserSelected];
  if (!uids.length) { toast("Pilih pengguna dulu."); return; }
  if (!confirm(`Hapus ${uids.length} pengguna dan datanya? Tindakan tidak bisa dibatalkan.`)) return;
  for (const uid of uids) {
    await deleteAdminUser(uid);
  }
  adminUserSelected.clear();
  renderAdminAll();
}

async function bulkDeleteReviews() {
  const keys = [...adminReviewSelected];
  if (!keys.length) { toast("Pilih ulasan dulu."); return; }
  if (!confirm(`Hapus ${keys.length} ulasan?`)) return;
  for (const key of keys) {
    const [tmdbId, uid] = key.split("|");
    await deleteAdminReview(tmdbId, uid);
  }
  adminReviewSelected.clear();
  await loadAdminData();
}

function exportAdminCsv(selectedOnly = false) {
  const source = selectedOnly ? [...adminUserSelected] : Object.keys(adminUsers || {});
  const rows = source.map((uid) => {
    const u = adminUsers[uid] || {};
    return {
      uid,
      name: (u.profile && u.profile.name) || (u.public && u.public.name) || "",
      visits: u.visits || 0,
      favorites: u.favorites ? Object.keys(u.favorites).length : 0,
      history: u.history ? Object.keys(u.history).length : 0,
      streak: (u.streak && u.streak.current) || 0,
      longest: (u.streak && u.streak.longest) || 0,
      banned: !!(u.banned),
      createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : "",
      lastActive: u.lastActive ? new Date(u.lastActive).toISOString() : ""
    };
  });
  const header = ["uid", "name", "visits", "favorites", "history", "streak", "longest", "banned", "createdAt", "lastActive"];
  const csv = [header.join(",")]
    .concat(rows.map((r) => header.map((h) => JSON.stringify(r[h] ?? "")).join(",")))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = selectedOnly ? "fplay-selected-users.csv" : "fplay-users.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function routeFromHash() {
  const match = location.hash.match(/^#watch-(\d+)/);
  if (match && state.user) {
    openById(match[1], { push: false, record: true });
    return;
  }
  if (location.hash === "#atmin" && state.user) {
    showAdmin();
    return;
  }
  if (state.user) showHome({ push: false });
}

/* ------------------------------------------------------------------- events */

function bindEvents() {
  // auth
  $("#tab-login").addEventListener("click", () => switchAuthMode("login"));
  $("#tab-signup").addEventListener("click", () => switchAuthMode("signup"));
  $("#auth-form").addEventListener("submit", handleAuthSubmit);
  $("#btn-google").addEventListener("click", handleGoogle);
  $("#btn-forgot").addEventListener("click", handleForgot);

  $("#btn-reveal-password").addEventListener("click", () => {
    const input = $("#input-password");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    $("#btn-reveal-password").textContent = show ? "Sembunyi" : "Lihat";
  });

  const bindPolicy = (btn) => {
    if (!btn) return;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      $("#policy-modal").hidden = false;
    });
  };
  bindPolicy($("#btn-policy"));

  // topbar
  $("#btn-user").addEventListener("click", (e) => {
    e.stopPropagation();
    const menu = $("#user-menu");
    const open = menu.hidden;
    menu.hidden = !open;
    $("#btn-user").setAttribute("aria-expanded", String(open));
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".user-wrap")) {
      const menu = $("#user-menu");
      if (menu && !menu.hidden) {
        menu.hidden = true;
        $("#btn-user").setAttribute("aria-expanded", "false");
      }
    }
  });

  $("#user-menu").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-menu]");
    if (!btn) return;
    const action = btn.dataset.menu;
    $("#user-menu").hidden = true;
    $("#btn-user").setAttribute("aria-expanded", "false");
    if (action === "collection") openDrawer("fav");
    if (action === "random") playRandom();
    if (action === "profile") openProfileModal();
    if (action === "link-google") handleLinkGoogle();
    if (action === "policy") $("#policy-modal").hidden = false;
  });

  $("#btn-signout").addEventListener("click", async () => {
    if (authApi && firebaseAuth) {
      try {
        await authApi.signOut(firebaseAuth);
        toast("Kamu sudah keluar dari akun.");
      } catch (err) {
        toast("Gagal keluar. Coba lagi.");
      }
    }
  });

  $("#btn-collection").addEventListener("click", () => openDrawer("fav"));
  $("#btn-random").addEventListener("click", playRandom);
  $("#btn-hero-random").addEventListener("click", playRandom);
  $("#btn-theater-random").addEventListener("click", playRandom);
  $("#btn-empty-random").addEventListener("click", playRandom);
  $("#btn-reel-cancel").addEventListener("click", closeReel);
  $("#random-overlay").addEventListener("click", (e) => {
    if (e.target === $("#random-overlay")) closeReel();
  });

  // search
  let searchTimer = null;
  const search = $("#search-input");
  search.addEventListener("input", () => {
    const value = search.value;
    $("#search-clear").hidden = value.length === 0;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => searchMovies(value), 350);
  });
  search.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      search.value = "";
      $("#search-clear").hidden = true;
      searchMovies("");
      search.blur();
    }
    if (e.key === "Enter") {
      clearTimeout(searchTimer);
      searchMovies(search.value);
    }
  });
  $("#search-clear").addEventListener("click", () => {
    search.value = "";
    $("#search-clear").hidden = true;
    searchMovies("");
    search.focus();
  });

  // chips
  $("#chips").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    const { kind, filter } = chip.dataset;
    state.filter = { kind, value: filter };
    $$("#chips .chip").forEach((c) => c.classList.toggle("is-active", c === chip));

    const searchInput = $("#search-input");
    searchInput.value = "";
    $("#search-clear").hidden = true;
    state.query = "";

    if (kind === "collection" && filter === "all") {
      showHomeSections();
      $("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (kind === "collection") {
      applyCollectionFilter(filter);
    } else {
      applyGenreFilter(filter);
    }
  });

  $("#btn-reset-filter").addEventListener("click", () => {
    setFilter("collection", "all");
    const chip = $('#chips .chip[data-filter="all"]');
    if (chip) {
      $$("#chips .chip").forEach((c) => c.classList.toggle("is-active", c === chip));
    }
    $("#catalog").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("#btn-open-history").addEventListener("click", () => openDrawer("hist"));

  const adminRefresh = $("#btn-admin-refresh");
  if (adminRefresh) adminRefresh.addEventListener("click", loadAdminData);
  const adminHome = $("#btn-admin-home");
  if (adminHome) adminHome.addEventListener("click", () => {
    history.replaceState({ view: "home" }, "", "#home");
    showHome({ push: false });
  });
  const adminSearch = $("#admin-search");
  if (adminSearch) adminSearch.addEventListener("input", () => renderUsers());
  const adminExport = $("#btn-admin-export");
  if (adminExport) adminExport.addEventListener("click", () => exportAdminCsv(false));
  const adminSave = $("#btn-admin-save-user");
  if (adminSave) adminSave.addEventListener("click", saveAdminUser);
  const adminDelete = $("#btn-admin-delete-user");
  if (adminDelete) adminDelete.addEventListener("click", () => deleteAdminUser());
  document.querySelectorAll("[data-close-admin-user]").forEach((el) => {
    el.addEventListener("click", () => {
      $("#admin-user-modal").hidden = true;
    });
  });

  // admin tabs
  document.querySelectorAll(".admin-tab").forEach((b) => {
    b.addEventListener("click", () => switchAdminTab(b.dataset.adminTab));
  });
  // users filters
  const uStatus = $("#admin-user-filter-status");
  if (uStatus) uStatus.addEventListener("change", () => { adminUserPage = 1; renderUsers(); });
  const uSort = $("#admin-user-sort");
  if (uSort) uSort.addEventListener("change", () => { adminUserPage = 1; renderUsers(); });
  const checkAll = $("#admin-user-check-all");
  if (checkAll) checkAll.addEventListener("change", () => {
    const visible = filteredUsers().slice((adminUserPage - 1) * ADMIN_USER_PAGE_SIZE, adminUserPage * ADMIN_USER_PAGE_SIZE);
    visible.forEach((r) => { if (checkAll.checked) adminUserSelected.add(r.uid); else adminUserSelected.delete(r.uid); });
    renderUsers();
  });
  const checkHead = $("#admin-user-check-head");
  if (checkHead) checkHead.addEventListener("change", () => {
    const visible = filteredUsers().slice((adminUserPage - 1) * ADMIN_USER_PAGE_SIZE, adminUserPage * ADMIN_USER_PAGE_SIZE);
    visible.forEach((r) => { if (checkHead.checked) adminUserSelected.add(r.uid); else adminUserSelected.delete(r.uid); });
    renderUsers();
  });
  const bulkBan = $("#btn-bulk-ban");
  if (bulkBan) bulkBan.addEventListener("click", () => bulkBanUsers(true));
  const bulkUnban = $("#btn-bulk-unban");
  if (bulkUnban) bulkUnban.addEventListener("click", () => bulkBanUsers(false));
  const bulkDel = $("#btn-bulk-delete");
  if (bulkDel) bulkDel.addEventListener("click", bulkDeleteUsers);
  const bulkExp = $("#btn-bulk-export");
  if (bulkExp) bulkExp.addEventListener("click", () => exportAdminCsv(true));
  // reviews filters
  const rSearch = $("#admin-review-search");
  if (rSearch) rSearch.addEventListener("input", () => { adminReviewPage = 1; renderReviews(); });
  const rRating = $("#admin-review-filter-rating");
  if (rRating) rRating.addEventListener("change", () => { adminReviewPage = 1; renderReviews(); });
  const rSort = $("#admin-review-sort");
  if (rSort) rSort.addEventListener("change", () => { adminReviewPage = 1; renderReviews(); });
  const bulkDelRev = $("#btn-bulk-delete-reviews");
  if (bulkDelRev) bulkDelRev.addEventListener("click", bulkDeleteReviews);

  // hero
  $("#btn-hero-play").addEventListener("click", () => {
    if (state.featured) openMovie(state.featured);
  });
  $("#btn-hero-save").addEventListener("click", () => {
    if (state.featured) toggleFav(state.featured);
  });

  // theater
  $("#btn-theater-back").addEventListener("click", goBackToCatalog);
  $("#btn-theater-save").addEventListener("click", () => {
    if (state.current) toggleFav(state.current);
  });
  $("#btn-theater-share").addEventListener("click", async () => {
    if (!state.current) return;
    const url = `${location.origin}${location.pathname}#watch-${state.current.tmdbId}`;
    const year = (state.current.releaseDate || "").slice(0, 4);
    const text = `${state.current.title}${year ? ` (${year})` : ""} di F-Play+`;
    try {
      if (navigator.share) {
        await navigator.share({ title: text, text, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast("Tautan film disalin.");
      }
    } catch (err) {
      toast("Tautan: " + url);
    }
  });
  async function lockLandscape() {
    // Di HP, layar penuh pada div (bukan <video>) tidak auto-rotasi.
    // Coba kunci orientasi ke landscape saat masuk fullscreen.
    try {
      if (screen.orientation && typeof screen.orientation.lock === "function") {
        await screen.orientation.lock("landscape");
      }
    } catch (e) {
      // Tidak semua browser/OS mengizinkan; abaikan.
    }
  }
  function unlockOrientation() {
    try {
      if (screen.orientation && typeof screen.orientation.unlock === "function") {
        screen.orientation.unlock();
      }
    } catch (e) {}
  }

  $("#btn-theater-fullscreen").addEventListener("click", async () => {
    const frame = $("#player-frame");
    if (document.fullscreenElement) {
      unlockOrientation();
      document.exitFullscreen().catch(() => {});
    } else if (frame.requestFullscreen) {
      try {
        await frame.requestFullscreen();
        await lockLandscape();
      } catch (e) {
        toast("Layar penuh tidak diizinkan browser.");
      }
    }
  });

  // Juga kunci orientasi saat elemen lain masuk fullscreen (mis. tombol fullscreen
  // bawaan iframe/player), dan buka kunci saat keluar.
  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) {
      lockLandscape();
    } else {
      unlockOrientation();
    }
  });

  $("#server-list").addEventListener("click", (e) => {
    const btn = e.target.closest(".server");
    if (!btn) return;
    setServer(btn.dataset.server);
  });

  on("#btn-next-server", "click", cycleServer);
  on("#btn-open-server", "click", openServerTab);

  const player = $("#player");
  player.addEventListener("load", () => {
    if (player.src && player.src !== "about:blank") {
      $("#player-frame").classList.add("is-ready");
    }
  });

  // reviews
  $("#review-stars").addEventListener("click", (e) => {
    const btn = e.target.closest(".star");
    if (!btn) return;
    const value = Number(btn.dataset.star);
    state.reviewRating = state.reviewRating === value ? 0 : value;
    $$("#review-stars .star").forEach((s) => {
      s.classList.toggle("is-on", Number(s.dataset.star) <= state.reviewRating);
    });
  });
  $("#review-text").addEventListener("input", (e) => {
    $("#review-count").textContent = `${e.target.value.length} / 600`;
  });
  $("#btn-review-save").addEventListener("click", saveReview);

  // drawer
  $$("[data-close-drawer]").forEach((el) => el.addEventListener("click", closeDrawer));
  $$(".drawer-tab").forEach((btn) =>
    btn.addEventListener("click", () => switchDrawerTab(btn.dataset.tab))
  );
  $("#btn-clear-history").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    if (btn.dataset.armed === "1") {
      btn.dataset.armed = "";
      btn.textContent = "Hapus semua riwayat";
      clearHistory();
      return;
    }
    btn.dataset.armed = "1";
    btn.textContent = "Tekan sekali lagi untuk hapus";
    setTimeout(() => {
      if (!btn.isConnected) return;
      btn.dataset.armed = "";
      btn.textContent = "Hapus semua riwayat";
    }, 4000);
  });

  // delegated card / row actions
  document.addEventListener("click", (e) => {
    const favBtn = e.target.closest("[data-fav]");
    if (favBtn) {
      e.preventDefault();
      e.stopPropagation();
      const id = favBtn.dataset.fav;
      const movie =
        movieStore.get(String(id)) ||
        data.fav.find((m) => String(m.tmdbId) === String(id)) ||
        data.hist.find((m) => String(m.tmdbId) === String(id)) ||
        (state.current && String(state.current.tmdbId) === String(id) ? state.current : null);
      if (movie) toggleFav(movie);
      renderFavList();
      return;
    }

    const removeHist = e.target.closest("[data-remove-hist]");
    if (removeHist) {
      removeHistory(removeHist.dataset.removeHist);
      return;
    }

    const reviewDel = e.target.closest("[data-review-delete]");
    if (reviewDel) {
      deleteReview();
      return;
    }

    const opener = e.target.closest("[data-open]");
    if (opener) {
      e.preventDefault();
      openById(opener.dataset.open);
    }
  });

  // policy modal
  $$("[data-close-policy]").forEach((el) =>
    el.addEventListener("click", () => {
      $("#policy-modal").hidden = true;
    })
  );
  $("#policy-modal").addEventListener("click", (e) => {
    if (e.target === $("#policy-modal")) $("#policy-modal").hidden = true;
  });

  // profile & settings modal
  $$("[data-close-profile]").forEach((el) => el.addEventListener("click", closeProfileModal));
  on("#profile-modal", "click", (e) => {
    if (e.target === $("#profile-modal")) closeProfileModal();
  });
  on("#btn-pf-upload", "click", () => $("#pf-file").click());
  on("#pf-file", "change", (e) => {
    const file = e.target.files && e.target.files[0];
    handleAvatarFile(file);
    e.target.value = "";
  });
  on("#btn-pf-google", "click", clearAvatar);
  on("#btn-pf-clear", "click", clearAvatar);
  on("#btn-pf-save", "click", saveProfile);
  on("#pf-bio", "input", (e) => {
    const counter = $("#pf-bio-count");
    if (counter) counter.textContent = `${e.target.value.length} / 90`;
  });
  on("#accent-swatches", "click", (e) => {
    const btn = e.target.closest(".swatch");
    if (btn) saveSettings({ accent: btn.dataset.accent });
  });
  on("#set-calm", "click", () => saveSettings({ calm: !state.settings.calm }));
  on("#set-lite", "click", () => saveSettings({ lite: !state.settings.lite }));

  // global keys
  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);

    if (e.key === "Escape") {
      if (!$("#profile-modal").hidden) {
        closeProfileModal();
        return;
      }
      if (!$("#policy-modal").hidden) {
        $("#policy-modal").hidden = true;
        return;
      }
      if (!$("#random-overlay").hidden) {
        closeReel();
        return;
      }
      if (!$("#drawer").hidden) {
        closeDrawer();
        return;
      }
      if (!$("#user-menu").hidden) {
        $("#user-menu").hidden = true;
        $("#btn-user").setAttribute("aria-expanded", "false");
        return;
      }
      if (!$("#theater-view").hidden && !typing) {
        goBackToCatalog();
      }
      return;
    }

    if (typing) return;
    if (
      (e.key === "r" || e.key === "R") &&
      state.user &&
      $("#drawer").hidden &&
      $("#random-overlay").hidden &&
      $("#policy-modal").hidden
    ) {
      playRandom();
    }
    if (e.key === "/" && !$("#app").hidden) {
      e.preventDefault();
      search.focus();
    }
  });

  // poster fallback
  document.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      if (img && img.matches && img.matches("[data-poster], .row-poster")) {
        if (img.dataset.fallback === "1") return;
        img.dataset.fallback = "1";
        img.src = FALLBACK_POSTER;
      }
    },
    true
  );

  window.addEventListener("popstate", routeFromHash);
  window.addEventListener("hashchange", () => {
    if (!state.user) return;
    if (location.hash === "#atmin") {
      showAdmin();
      return;
    }
    const match = location.hash.match(/^#watch-(\d+)/);
    if (!match && !$("#theater-view").hidden && !$("#admin-view").hidden) {
      // leaving admin view
    }
    if (!match && !$("#theater-view").hidden) showHome({ push: false });
    if (location.hash === "#home" && !$("#admin-view").hidden) showHome({ push: false });
  });
}

/* -------------------------------------------------------------------- init */

function init() {
  state.server = preferredServer();
  FALLBACK_CATALOG.forEach((movie) => movieStore.set(movie.tmdbId, movie));
  bindEvents();
  switchAuthMode("login");
  setAuthStatus("Menyiapkan sesi...");
  initFirebase();
}

init();

import {cleanStoryProgress} from './story-progress.mjs';
// State transitions have no storage or DOM dependencies. Callers own persistence.
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));
const validId = (id) => typeof id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(id)
  && !['__proto__', 'constructor', 'prototype'].includes(id);
const ids = (value) => Array.isArray(value) ? [...new Set(value.filter(validId))] : [];

function dateValue(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  return Number.isFinite(date.getTime()) ? date : new Date();
}

function localDay(now) {
  const date = dateValue(now);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function createInitialState(now) {
  return {
    version: 1,
    profile: { name: '小宝', level: 1 },
    settings: { dailyLimit: 20, autoplay: false, pinHash: null },
    favorites: [],
    progress: {},
    storyProgress: {},
    learnedWords: [],
    completedLessons: [],
    completedQuizzes: [],
    daily: { date: localDay(now), seconds: 0 },
  };
}

function cleanProgress(value) {
  if (!isRecord(value) || !isFiniteNumber(value.duration) || value.duration <= 0
      || !isFiniteNumber(value.position)) return null;
  const position = clamp(value.position, 0, value.duration);
  return {
    position,
    duration: value.duration,
    updatedAt: isFiniteNumber(value.updatedAt) && value.updatedAt >= 0 ? value.updatedAt : 0,
    completed: position / value.duration >= 0.9,
  };
}

function dailyFor(state, now) {
  const date = localDay(now);
  const seconds = state.daily?.date === date && isFiniteNumber(state.daily.seconds)
    ? clamp(state.daily.seconds, 0, Number.MAX_SAFE_INTEGER) : 0;
  return { date, seconds };
}

export function restoreState(serialized, now) {
  const initial = createInitialState(now);
  let source;
  try {
    source = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;
  } catch {
    return initial;
  }
  if (!isRecord(source) || source.version !== 1) return initial;
  const restored = setSettings(initial, {
    profile: isRecord(source.profile) ? source.profile : {},
    settings: isRecord(source.settings) ? source.settings : {},
  });
  const progress = {};
  if (isRecord(source.progress)) {
    for (const [id, value] of Object.entries(source.progress)) {
      const entry = validId(id) ? cleanProgress(value) : null;
      if (entry) progress[id] = entry;
    }
  }
  return {
    ...restored,
    favorites: ids(source.favorites),
    progress,
    storyProgress: cleanStoryProgress(source.storyProgress),
    learnedWords: ids(source.learnedWords),
    completedLessons: ids(source.completedLessons),
    completedQuizzes: ids(source.completedQuizzes),
    daily: dailyFor(source, now),
  };
}

export function toggleFavorite(state, id) {
  if (!validId(id)) return state;
  const favorites = state.favorites.includes(id)
    ? state.favorites.filter((favorite) => favorite !== id) : [...state.favorites, id];
  return { ...state, favorites };
}

// The optional clock makes deterministic replay/tests possible. The UI supplies playback positions.
export function recordProgress(state, id, position, duration, now = new Date()) {
  if (!validId(id)) return state;
  const entry = cleanProgress({ position, duration, updatedAt: dateValue(now).getTime() });
  if (!entry) return state;
  return { ...state, progress: { ...state.progress, [id]: entry } };
}

export function addUsage(state, seconds, now) {
  const daily = dailyFor(state, now);
  if (isFiniteNumber(seconds) && seconds > 0) {
    daily.seconds = Math.min(Number.MAX_SAFE_INTEGER, daily.seconds + Math.min(seconds, 60));
  }
  return { ...state, daily };
}

export function remainingSeconds(state, now) {
  const minutes = isFiniteNumber(state.settings?.dailyLimit)
    ? clamp(Math.trunc(state.settings.dailyLimit), 5, 120) : 20;
  return Math.max(0, minutes * 60 - dailyFor(state, now).seconds);
}

function mark(state, field, id) {
  if (!validId(id) || state[field].includes(id)) return state;
  return { ...state, [field]: [...state[field], id] };
}

export const markWord = (state, id) => mark(state, 'learnedWords', id);
export const markLesson = (state, id) => mark(state, 'completedLessons', id);
export const markQuiz = (state, id) => mark(state, 'completedQuizzes', id);

// Both flat form patches and nested persisted profile/settings patches are supported.
export function setSettings(state, patch) {
  if (!isRecord(patch)) return state;
  const profileValues = { ...(isRecord(patch.profile) ? patch.profile : {}), ...patch };
  const settingsValues = { ...(isRecord(patch.settings) ? patch.settings : {}), ...patch };
  const profile = { ...state.profile };
  const settings = { ...state.settings };
  if (typeof profileValues.name === 'string' && profileValues.name.trim()) {
    profile.name = Array.from(profileValues.name.trim()).slice(0, 24).join('');
  }
  if (isFiniteNumber(profileValues.level)) profile.level = clamp(Math.trunc(profileValues.level), 1, 5);
  if (isFiniteNumber(settingsValues.dailyLimit)) settings.dailyLimit = clamp(Math.trunc(settingsValues.dailyLimit), 5, 120);
  if (typeof settingsValues.autoplay === 'boolean') settings.autoplay = settingsValues.autoplay;
  if (settingsValues.pinHash === null) settings.pinHash = null;
  else if (typeof settingsValues.pinHash === 'string' && settingsValues.pinHash.trim() && settingsValues.pinHash.length <= 512) {
    settings.pinHash = settingsValues.pinHash.trim();
  }
  return { ...state, profile, settings };
}

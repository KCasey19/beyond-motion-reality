export const site = new URL('./', location.href)
export const beta = site.pathname.endsWith('/beta/')
const prefix = 'bro.' + (beta ? 'beta.' : '')
export function read(key: string, fallback: string) {
  try {
    return localStorage.getItem(prefix + key) ?? fallback
  } catch {
    return fallback
  }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem(prefix + key, value)
  } catch {}
}
export let english = read('lang', 'zh') === 'en'
document.documentElement.lang = english ? 'en' : 'zh-HK'
export function tr(zh: string, en: string) {
  return english ? en : zh
}
export function setLanguage(value: 'zh' | 'en') {
  english = value === 'en'
  document.documentElement.lang = english ? 'en' : 'zh-HK'
  save('lang', value)
}
export function language() {
  save('lang', english ? 'zh' : 'en')
  location.reload()
}
export const version = import.meta.env.VITE_REVISION || '0.2.0'

<script setup>
import { computed } from 'vue'
import { Lock, User, SwitchButton } from '@element-plus/icons-vue'
import { readDemoAccount, leaveDemoSession } from '../../../domain/auth/demoSession.js'
import { version } from '../../../../package.json'

defineEmits(['change-password'])
const accountName = readDemoAccount()
let hasLogin = false
try { hasLogin = Boolean(window.sessionStorage.getItem('faucon-demo-login-account')) } catch { /* 无存储时显示演示账户。 */ }
const initials = computed(() => {
  const words = accountName.trim().split(/\s+/)
  return (words.length > 1 ? words.map(word => Array.from(word)[0]).slice(0, 2).join('') : Array.from(accountName).slice(0, 2).join('')).toUpperCase()
})
const loginUrl = new URL(window.location.href)
loginUrl.searchParams.set('view', 'login')
</script>

<template>
  <section class="profile-page mobile-profile-page" aria-labelledby="profile-title">
    <h1 id="profile-title">我的</h1>

    <div class="profile-identity">
      <span class="profile-avatar" aria-hidden="true">{{ initials }}</span>
      <div class="profile-account">
        <p class="profile-eyebrow">{{ hasLogin ? '当前账户' : '演示账户' }}</p>
        <h2 :title="accountName">{{ accountName }}</h2>
      </div>
    </div>

    <section class="profile-security" aria-labelledby="profile-security-title">
      <h2 id="profile-security-title">账户安全</h2>
      <div class="profile-settings-list">
        <button type="button" class="profile-setting" @click="$emit('change-password')">
          <Lock class="profile-setting-icon" aria-hidden="true" />
          <span class="profile-setting-copy"><b>修改密码</b><span>更新账户登录密码</span></span>
          <span class="app-chevron" aria-hidden="true"></span>
        </button>
        <a class="profile-setting" :href="loginUrl.href">
          <User class="profile-setting-icon" aria-hidden="true" />
          <span class="profile-setting-copy"><b>{{ hasLogin ? '切换账户' : '登录账户' }}</b><span>{{ hasLogin ? '使用其他账户登录' : '输入用户名和密码登录' }}</span></span>
          <span class="app-chevron" aria-hidden="true"></span>
        </a>
      </div>
    </section>

    <footer class="profile-footer">
      <van-button class="mobile-profile-logout" block round @click="leaveDemoSession()">
        <SwitchButton aria-hidden="true" />退出登录
      </van-button>
      <p class="profile-version">FAUCON TRADE <span>v{{ version }}</span></p>
    </footer>
  </section>
</template>

<style scoped>
.mobile-profile-page { display: flex; height: 100%; min-height: 0; flex-direction: column; overflow-y: auto; padding: 16px 20px calc(var(--mobile-bottom-nav-height, 0px) + 24px); }
.mobile-profile-page h1 { margin: 0 0 32px; font-size: 20px; font-weight: 600; line-height: 28px; }
.profile-identity { display: flex; align-items: center; gap: 16px; padding-bottom: 28px; border-bottom: 1px solid var(--app-color-border); }
.profile-avatar { display: grid; width: 56px; height: 56px; flex: 0 0 56px; place-items: center; border-radius: 50%; background: var(--app-color-accent-soft); color: var(--app-color-accent); font-size: 20px; font-weight: 600; }
.profile-account { min-width: 0; }
.profile-eyebrow { margin: 0 0 4px; color: var(--app-color-text-secondary); font-size: 12px; line-height: 18px; }
.profile-account h2 { display: -webkit-box; overflow: hidden; margin: 0; overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font-size: 24px; font-weight: 600; line-height: 32px; }
.profile-security { margin-top: 28px; }
.profile-security > h2 { margin: 0 0 12px; color: var(--app-color-text-secondary); font-size: 13px; font-weight: 400; line-height: 20px; }
.profile-settings-list { display: grid; gap: 12px; }
.profile-setting { display: flex; width: 100%; min-height: 64px; align-items: center; gap: 12px; padding: 12px 14px; border: 0; border-radius: 14px; background: var(--app-color-card); color: var(--app-color-text); font: inherit; text-align: left; text-decoration: none; cursor: pointer; }
.profile-setting-icon { width: 18px; height: 18px; flex: 0 0 18px; color: var(--app-color-text-secondary); }
.profile-setting > .app-chevron { --app-chevron-size: 10px; transform: rotate(-90deg); }
.profile-setting-copy { display: grid; min-width: 0; flex: 1; gap: 4px; }
.profile-setting-copy b { font-size: 14px; font-weight: 500; line-height: 20px; }
.profile-setting-copy > span { color: var(--app-color-text-secondary); font-size: 11px; line-height: 16px; }
.profile-setting:active { background: var(--app-color-control); }
.profile-setting:focus-visible { outline: 2px solid var(--app-color-accent); outline-offset: -3px; }
.profile-footer { margin-top: auto; padding-top: 40px; }
.mobile-profile-logout { --van-button-default-background: transparent; --van-button-default-border-color: var(--app-color-frame); --van-button-default-color: var(--app-color-rise); height: 48px; font-size: 15px; }
.mobile-profile-logout :deep(.van-button__text) { display: flex; align-items: center; justify-content: center; gap: 8px; }
.mobile-profile-logout svg { width: 18px; height: 18px; }
.profile-version { display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; margin: 18px 0 0; color: var(--app-color-text-secondary); font-size: 11px; line-height: 16px; letter-spacing: .04em; }
.profile-version span { letter-spacing: 0; }
</style>

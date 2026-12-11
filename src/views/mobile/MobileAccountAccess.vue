<script setup>
import { nextTick, ref } from 'vue'
import { View, Hide } from '@element-plus/icons-vue'
import MobileLoginFalcon from './components/MobileLoginFalcon.vue'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/button/style/css'
import PasswordChangeForm from '../../components/auth/PasswordChangeForm.vue'
import { enterDemoSession, readLastRememberedDemoLogin, readRememberPassword } from '../../domain/auth/demoSession.js'
import { showAppMessage } from '../../plugins/message.js'

const props = defineProps({ changePassword: Boolean })
const emit = defineEmits(['close'])
const rememberPassword = ref(!props.changePassword && readRememberPassword())
const lastLogin = rememberPassword.value ? readLastRememberedDemoLogin() : { username: '', password: '' }
const username = ref(lastLogin.username)
const password = ref(lastLogin.password)
const passwordVisible = ref(false)
const recovery = ref(false)
const passwordForm = ref(null)
const title = ref(null)
const recoveryTrigger = ref(null)
const submitting = ref(false)
const usernameInvalid = ref(false)
const passwordInvalid = ref(false)
const loginError = ref('')

// 演示账户的绑定邮箱。发码及重置正由公共表单模拟。
const demoEmail = 'demo@example.test'

async function switchRecovery(active) {
  recovery.value = active
  await nextTick()
  const target = active ? title : recoveryTrigger
  target.value?.focus()
}

function finishPasswordUpdate() {
  if (props.changePassword) {
    emit('close')
    showAppMessage('演示密码修改成功。')
  } else {
    password.value = ''
    passwordVisible.value = false
    switchRecovery(false)
    showAppMessage('演示密码重置成功。')
  }
}

async function submitLogin() {
  if (submitting.value) return
  usernameInvalid.value = !username.value.trim()
  passwordInvalid.value = !password.value
  if (usernameInvalid.value || passwordInvalid.value) return
  submitting.value = true
  loginError.value = ''
  try {
    await enterDemoSession({ username: username.value, password: password.value, rememberPassword: rememberPassword.value })
    const workspace = new URL(window.location.href)
    workspace.searchParams.set('view', 'app')
    window.location.replace(workspace.href)
  } catch {
    loginError.value = '暂时无法登录，请重试。'
    submitting.value = false
  }
}
</script>

<template>
  <section class="mobile-account-access" :class="{ 'mobile-account-access--login': !recovery && !changePassword }" aria-labelledby="mobile-account-title">
    <MobileLoginFalcon v-if="!recovery && !changePassword" />
    <div :class="{ 'mobile-login-panel': !recovery && !changePassword }">
      <header class="mobile-account-heading">
        <h1 id="mobile-account-title" ref="title" tabindex="-1">{{ changePassword ? '修改密码' : recovery ? '忘记密码' : '欢迎登录' }}</h1>
        <p v-if="!recovery && !changePassword">登录猎盈交易端，继续把握每一个交易机会。</p>
      </header>

      <template v-if="changePassword || recovery">
        <PasswordChangeForm ref="passwordForm" class="mobile-password-form" :recovery="recovery" :email="demoEmail" @success="finishPasswordUpdate" />
        <van-button class="mobile-account-confirm" type="primary" block @click="passwordForm?.submit()">{{ changePassword ? '确认修改' : '确认重置' }}</van-button>
        <button class="mobile-account-back" type="button" @click="changePassword ? $emit('close') : switchRecovery(false)">{{ changePassword ? '返回设置' : '返回登录' }}</button>
      </template>

      <form v-else class="mobile-login-form" novalidate @submit.prevent="submitLogin">
        <div class="mobile-login-field">
          <label class="app-form-label" for="mobile-login-username">用户名</label>
          <input id="mobile-login-username" v-model="username" name="username" :aria-invalid="usernameInvalid" :aria-describedby="usernameInvalid ? 'mobile-login-username-error' : undefined" autocomplete="username" spellcheck="false" autocapitalize="none" maxlength="128" placeholder="请输入用户名" @input="usernameInvalid = false; password = ''; passwordInvalid = false" />
          <p v-if="usernameInvalid" id="mobile-login-username-error" class="mobile-login-error" role="alert">请输入用户名</p>
        </div>
        <div class="mobile-login-field">
          <label class="app-form-label" for="mobile-login-password">密码</label>
          <div class="mobile-login-password">
            <input id="mobile-login-password" v-model="password" name="password" :type="passwordVisible ? 'text' : 'password'" :aria-invalid="passwordInvalid" :aria-describedby="passwordInvalid ? 'mobile-login-password-error' : undefined" :autocomplete="rememberPassword ? 'current-password' : 'off'" maxlength="256" placeholder="请输入密码" @input="passwordInvalid = false" />
            <button type="button" class="mobile-password-toggle" :aria-label="passwordVisible ? '隐藏密码' : '显示密码'" :aria-pressed="passwordVisible" :disabled="submitting" @click="passwordVisible = !passwordVisible"><Hide v-if="passwordVisible" aria-hidden="true" /><View v-else aria-hidden="true" /></button>
          </div>
          <p v-if="passwordInvalid" id="mobile-login-password-error" class="mobile-login-error" role="alert">请输入密码</p>
        </div>
        <div class="mobile-login-options">
          <van-checkbox v-model="rememberPassword" shape="square" icon-size="14px">记住密码</van-checkbox>
          <button ref="recoveryTrigger" type="button" class="mobile-account-link" :disabled="submitting" @click="switchRecovery(true)">忘记密码？</button>
        </div>
        <p v-if="loginError" class="mobile-login-error" role="alert">{{ loginError }}</p>
        <van-button class="mobile-account-confirm" type="primary" native-type="submit" block :loading="submitting">登录</van-button>
        <p class="mobile-login-note">demo环境，随意输入用户名与密码即可登录</p>
      </form>
    </div>
  </section>
</template>

<style scoped>
.mobile-account-access {
  flex: 1;
  min-height: 0;
  height: 100%;
  overflow-y: auto;
  padding: max(32px, env(safe-area-inset-top)) 28px 24px;
  --el-border-radius-base: 999px;
  --el-text-color-regular: var(--app-color-text);
  --el-text-color-placeholder: var(--app-color-text-secondary);
  --el-color-primary: var(--app-color-accent);
  --van-button-primary-background: var(--app-color-accent);
  --van-button-primary-border-color: var(--app-color-accent);
}
.mobile-account-heading { margin-bottom: 14px; }
.mobile-account-access--login { padding-top: 0; }
/* 背景、标题和表单作为同一面板上移，避免文字压在水面上。 */
.mobile-login-panel { position: relative; margin: -120px -28px 0; padding: 24px 28px 0; border-radius: 24px 24px 0 0; background: var(--app-color-background); }
.mobile-account-heading h1 { margin: 0; font-size: 26px; font-weight: 600; line-height: 1.4; }
.mobile-account-heading p, .mobile-login-note { margin: 6px 0 0; color: var(--app-color-text-secondary); font-size: 12px; line-height: 18px; }
.mobile-login-form, .mobile-login-field { display: grid; gap: 12px; }
.mobile-login-field { gap: 7px; }
.mobile-login-field input {
  width: 100%;
  min-width: 0;
  height: 44px;
  padding: 0 16px;
  border: 1px solid var(--app-color-frame);
  border-radius: 999px;
  background: var(--app-color-control);
  color: var(--app-color-text);
  font: inherit;
  font-size: 14px;
}
.mobile-login-field input:focus { outline: 1px solid var(--app-color-accent); }
.mobile-login-field input[aria-invalid="true"] { border-color: var(--app-color-rise); }
.mobile-login-password { position: relative; }
.mobile-login-password input { padding-inline-end: 44px; }
.mobile-password-toggle { position: absolute; inset: 0 8px 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 36px; padding: 0; border: 0; background: transparent; color: var(--app-color-text-secondary); cursor: pointer; }
.mobile-password-toggle svg { width: 16px; height: 16px; }
.mobile-password-toggle:hover { color: var(--app-color-text); }
.mobile-password-toggle:focus-visible { outline: 1px solid var(--app-color-accent); outline-offset: -4px; }
.mobile-login-options { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; }
.mobile-account-link, .mobile-account-back { padding: 0; border: 0; background: transparent; color: var(--app-color-accent); font-size: 12px; cursor: pointer; }
.mobile-account-confirm { margin-top: 12px; min-height: 44px; font-size: 14px; font-weight: 600; }
.mobile-account-back { display: block; min-height: 28px; margin: 12px auto 0; }
.mobile-login-note { text-align: center; }
.mobile-login-error { margin: 0; color: var(--app-color-rise); font-size: 12px; }
.mobile-account-access .mobile-password-form { max-width: none; }
.mobile-password-form :deep(.password-field > label) { font-size: var(--app-font-size-form-label); }
.mobile-account-access .mobile-password-form :deep(:is(.el-input__wrapper, .password-code-action)) { height: 40px; }
</style>

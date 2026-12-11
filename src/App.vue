<script setup>
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue'
import ExceptionState from './components/ExceptionState.vue'
import { normalizeException } from './components/exceptionStates'
import CustomerMobileApp from './views/mobile/CustomerMobileApp.vue'
import MobileStatusBar from './views/mobile/components/MobileStatusBar.vue'
import OrderLayoutReview from './views/mobile/OrderLayoutReview.vue'
import EquityAppReview from './views/mobile/EquityAppReview.vue'

const pageName = location.pathname.split('/').pop()
const previewParams = new URLSearchParams(location.search)
const orderLayout = previewParams.get('orderLayout') === 'stacked' ? 'stacked' : 'split'
const MobileAccountAccess = defineAsyncComponent(() => import('./views/mobile/MobileAccountAccess.vue'))
const isOrderReview = previewParams.get('orderReview') === '1'
const isAppReview = previewParams.get('appReview') === '1'
// 发布入口默认进入登录页；本地与显式评审入口保留现有预览方式。
const isLogin = previewParams.get('view') === 'login' || (import.meta.env.PROD && !previewParams.get('view') && !isOrderReview && !isAppReview)
const appDesign = ['baseline', 'focus', 'c'].includes(previewParams.get('appDesign')) ? previewParams.get('appDesign') : 'baseline'
const initialException = pageName && pageName !== 'index.html' ? 'not-found' : normalizeException(new URLSearchParams(location.search).get('exception'))
const raisedException = ref(null)
const isOnline = ref(navigator.onLine)
const activeException = computed(() => !isOnline.value ? 'network' : raisedException.value || initialException)
function updateConnection() { isOnline.value = navigator.onLine }
function handleException(event) { raisedException.value = normalizeException(event.detail?.type) }
function handleAction() {
  if (activeException.value === 'not-found') location.assign(new URL('./', location.href))
  else location.reload()
}
onMounted(() => {
  window.addEventListener('online', updateConnection)
  window.addEventListener('offline', updateConnection)
  window.addEventListener('faucon:exception', handleException)
})
onBeforeUnmount(() => {
  window.removeEventListener('online', updateConnection)
  window.removeEventListener('offline', updateConnection)
  window.removeEventListener('faucon:exception', handleException)
})
</script>

<template>
  <van-config-provider theme="dark">
    <div v-if="activeException" class="mobile-stage"><main class="mobile-app" aria-label="猎盈 Customer App"><ExceptionState :type="activeException" mobile @action="handleAction" /></main></div>
    <div v-else-if="isLogin" class="mobile-stage">
      <main class="mobile-app mobile-app--login" aria-label="猎盈 Customer App 登录"><MobileStatusBar /><MobileAccountAccess /></main>
    </div>
    <EquityAppReview v-else-if="isAppReview" :initial-design="previewParams.has('appDesign') ? appDesign : 'focus'" />
    <OrderLayoutReview v-else-if="isOrderReview" :initial-layout="orderLayout" />
    <CustomerMobileApp v-else :order-layout="orderLayout" :design="appDesign" />
  </van-config-provider>
</template>

<style scoped>
.mobile-app--login:has(.mobile-login-falcon) > :deep(.status-bar) {
  position: absolute;
  inset: 0 0 auto;
  z-index: 2;
}
</style>

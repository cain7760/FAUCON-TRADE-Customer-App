<script setup>
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import dataIcon from '../../assets/mobile-nav/data.svg?no-inline'
import messagesIcon from '../../assets/mobile-nav/messages.svg?no-inline'
import optionsIcon from '../../assets/mobile-nav/options.svg?no-inline'
import profileIcon from '../../assets/mobile-nav/profile.svg?no-inline'
import headerGoldArcs from '../../assets/brand/header-gold-arcs.svg'
import EquityTrading from './equity/EquityTrading.vue'
import DataPage from './equity/EquityHistoricalData.vue'
import MessagesPage from '../messages/MessagesPage.vue'
import MobileStatusBar from './components/MobileStatusBar.vue'
import { createMessageCenter } from '../../store/messageCenter.js'
import { leaveDemoSession } from '../../domain/auth/demoSession.js'
import { showAppMessage } from '../../plugins/message.js'
import './equity/focus-design.css'
import './equity/concept-c.css'

defineProps({ orderLayout: { type: String, default: 'split' }, orderReview: Boolean, design: { type: String, default: 'baseline' }, appReview: Boolean })

const MobileAccountAccess = defineAsyncComponent(() => import('./MobileAccountAccess.vue'))
const changingPassword = ref(false)
const loginUrl = new URL(window.location.href)
loginUrl.searchParams.set('view', 'login')

const activeTab = ref('equity')
watch(activeTab, () => { changingPassword.value = false })
const equityTrading = ref(null)
let messageStorage
try { messageStorage = globalThis.localStorage } catch { /* 受限环境保留会话内已读状态。 */ }
const messageCenter = createMessageCenter(messageStorage)
const { messages, unread: unreadMessages } = messageCenter
watch(() => equityTrading.value?.readMessageSource() || [], rows => messageCenter.syncOrders(rows), { deep: true, immediate: true })
function openMessageOrder(id, event) {
  if (equityTrading.value?.openMessageOrder(id, event)) activeTab.value = 'equity'
  else showAppMessage('该订单已不存在', 'warning')
}
const readHistorySource = () => equityTrading.value?.readHistorySource() || { orders: [], trades: [] }
const isEquityHome = ref(true)
const isEquityOverlayOpen = ref(false)
const isMessageDetail = ref(false)
const isBottomNavVisible = computed(() => activeTab.value !== 'messages' || !isMessageDetail.value)
const assetUrl = name => `${import.meta.env.BASE_URL}original-icons/${name}`

const tabs = [
  {
    id: 'equity',
    label: '权益',
    icon: [
      ['u76.svg', 0, 0, 14, 9],
      ['u77.svg', 0, 4, 14, 10],
    ],
  },
  { id: 'options', label: '期权', icon: optionsIcon, iconSize: 16, sourceIcon: [['u83.svg', 0, 0, 13, 14], ['u84.svg', 6, 7, 6, 6]] },
  { id: 'data', label: '数据', icon: dataIcon, iconSize: 16 },
  { id: 'messages', label: '消息', icon: messagesIcon },
  { id: 'profile', label: '我的', icon: profileIcon },
]
</script>

<template>
  <div class="mobile-stage">
    <main class="mobile-app" :class="{ 'mobile-app--baseline': design === 'baseline', 'mobile-app--focus': design === 'focus', 'mobile-app--concept-c': design === 'c', 'mobile-app--equity': activeTab === 'equity', 'mobile-app--equity-home': activeTab === 'equity' && isEquityHome }" aria-label="猎盈 Customer App">
      <MobileStatusBar :class="{ 'status-bar--equity': activeTab === 'equity' && isEquityHome }" :inert="isEquityOverlayOpen ? true : undefined">
        <span v-if="design === 'baseline' && activeTab === 'equity' && isEquityHome" class="mobile-equity-brand-mark" aria-hidden="true"><img :src="assetUrl('logo-faucon-trade.png')" alt=""></span>
        <img v-if="design === 'baseline' && activeTab === 'equity' && isEquityHome" class="mobile-equity-brand-wave" :src="headerGoldArcs" alt="" aria-hidden="true">
      </MobileStatusBar>

      <section class="mobile-content" aria-label="页面内容">
        <EquityTrading ref="equityTrading" v-show="activeTab === 'equity'" :order-layout="orderLayout" :order-review="orderReview" :design="design" :app-review="appReview" @overlay-change="isEquityOverlayOpen = $event" @home-change="isEquityHome = $event" />
        <KeepAlive><DataPage v-if="activeTab === 'data'" :design="design" :read-history-source="readHistorySource" @overlay-change="isEquityOverlayOpen = $event" /></KeepAlive>
        <KeepAlive><MessagesPage v-if="activeTab === 'messages'" :messages="messages" @read="messageCenter.markRead($event)" @read-all="messageCenter.markRead()" @open-order="openMessageOrder" @detail-change="isMessageDetail = $event" /></KeepAlive>
        <MobileAccountAccess v-if="activeTab === 'profile' && changingPassword" change-password @close="changingPassword = false" />
        <section v-else-if="activeTab === 'profile'" class="profile-page mobile-profile-page" aria-label="我的">
          <h1>我的</h1>
          <section class="mobile-profile-settings" aria-labelledby="mobile-account-settings-title">
            <h2 id="mobile-account-settings-title">系统设置</h2>
            <button type="button" class="mobile-profile-action" @click="changingPassword = true">修改密码</button>
            <a class="mobile-profile-action" :href="loginUrl.href">登录</a>
          </section>
          <section class="profile-demo-settings" aria-labelledby="demo-time-title">
            <h2 id="demo-time-title">演示交易时间</h2>
            <div class="equity-demo-time-controls" role="group" aria-labelledby="demo-time-title">
              <button type="button" :aria-pressed="equityTrading?.tradingTimeMode === 'trading'" @click="equityTrading?.setTradingTimeMode('trading')">交易时间</button>
              <button type="button" :aria-pressed="equityTrading?.tradingTimeMode === 'non-trading'" @click="equityTrading?.setTradingTimeMode('non-trading')">非交易时间</button>
            </div>
          </section>
          <van-button class="mobile-profile-logout" round @click="leaveDemoSession()">退出登录</van-button>
        </section>
      </section>

      <nav v-if="isBottomNavVisible" class="bottom-nav" aria-label="主导航" :inert="isEquityOverlayOpen ? true : undefined">
        <van-tabbar
          v-model="activeTab"
          class="mobile-tabbar"
          :fixed="false"
          :border="false"
          :safe-area-inset-bottom="false"
          aria-label="主菜单"
        >
          <van-tabbar-item
            v-for="tab in tabs"
            :key="tab.id"
            :name="tab.id"
            :badge="tab.id === 'messages' && unreadMessages ? unreadMessages : undefined"
            :badge-props="{ max: 99 }"
            class="nav-item"
            :class="{ 'nav-item--equity': tab.id === 'equity' }"
            @keydown.enter.prevent="activeTab = tab.id"
            @keydown.space.prevent="activeTab = tab.id"
          >
            <template #icon="{ active }">
              <span v-if="Array.isArray(tab.icon) || (design === 'baseline' && tab.sourceIcon)" class="source-composite" :class="{ 'bottom-equity-icon': tab.id === 'equity', 'bottom-options-icon': tab.id === 'options', active }" aria-hidden="true">
                <img
                  v-for="layer in tab.sourceIcon || tab.icon"
                  :key="layer[0]"
                  :src="assetUrl(layer[0])"
                  :style="{
                    left: `${layer[1] * 1.25}px`,
                    top: `${layer[2] * 1.25}px`,
                    width: `${layer[3] * 1.25}px`,
                    height: `${layer[4] * 1.25}px`,
                  }"
                  alt=""
                />
              </span>
              <svg v-else-if="design === 'baseline'" class="bottom-nav-filled-icon" viewBox="0 0 24 24" aria-hidden="true">
                <template v-if="tab.id === 'data'">
                  <path d="M3 8c2.1 1.6 5.4 2.3 9 2.3s6.9-.7 9-2.3v11c0 2.2-4 4-9 4s-9-1.8-9-4V8Z"/>
                  <ellipse class="nav-icon-highlight" cx="12" cy="5" rx="9" ry="4"/>
                </template>
                <template v-else-if="tab.id === 'messages'">
                  <path d="M6 9a6 6 0 0 1 12 0v6l2 3v1H4v-1l2-3V9Zm3 12h6a3 3 0 0 1-6 0Z"/>
                  <path class="nav-icon-highlight" d="M10 2a2 2 0 0 1 4 0v2h-4V2ZM6 9a6 6 0 0 1 12 0H6Z"/>
                </template>
                <template v-else-if="tab.id === 'profile'">
                  <circle class="nav-icon-highlight" cx="12" cy="6" r="5"/>
                  <path d="M3 22v-3a9 7 0 0 1 18 0v3H3Z"/>
                </template>
              </svg>
              <span
                v-else
                class="bottom-nav-icon"
                :style="{
                  '--bottom-nav-icon': `url(${tab.icon})`,
                  '--bottom-nav-item-icon-size': tab.iconSize ? `${tab.iconSize}px` : undefined,
                }"
                aria-hidden="true"
              ></span>
            </template>
            {{ tab.label }}
          </van-tabbar-item>
        </van-tabbar>
      </nav>
    </main>
  </div>
</template>

<style scoped>
.profile-page { padding: 16px 12px; }
.profile-page h1 { margin: 0 0 24px; font-size: 20px; }
.profile-demo-settings { padding: 16px; border-radius: 8px; background: var(--app-color-surface); }
.profile-demo-settings h2 { margin: 0 0 12px; font-size: 14px; font-weight: 400; }
.equity-demo-time-controls { display: flex; align-items: center; gap: 12px; }
.equity-demo-time-controls button { min-height: 28px; padding: 0 6px; border: 0; border-radius: 3px; background: transparent; color: var(--app-color-text-secondary); font-size: 12px; }
.equity-demo-time-controls button[aria-pressed="true"] { color: var(--app-color-accent); }
</style>

<style scoped>
.mobile-profile-page { height: 100%; overflow-y: auto; padding: 16px 12px; }
.mobile-profile-page h1 { margin: 0 0 24px; font-size: 20px; }
.mobile-profile-settings { margin-bottom: 12px; padding: 16px; border-radius: 8px; background: var(--app-color-card); }
.mobile-profile-settings h2 { margin: 0; font-size: 14px; font-weight: 500; }
.mobile-profile-action { display: flex; align-items: center; width: 100%; min-height: 44px; padding: 0; border: 0; border-bottom: 1px solid var(--app-color-border); background: transparent; color: var(--app-color-text); text-decoration: none; font-size: 14px; }
.mobile-profile-action:last-child { border-bottom: 0; }
.mobile-profile-action:focus-visible { outline: 2px solid var(--app-color-accent); }
.mobile-profile-logout { display: block; width: calc(100% - 48px); margin: 48px auto 0; --van-button-default-background: var(--app-color-card); --van-button-default-border-color: var(--app-color-frame); --van-button-default-color: var(--app-color-text); }
</style>

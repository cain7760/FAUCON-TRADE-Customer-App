<script setup>
import { ref } from 'vue'
import { executionShortcut } from '../../../domain/orders/executionSchedule.js'
import { marketClock, orderMarket } from '../../../domain/orders/marketSession.js'
const props = defineProps({ modelValue: Array, symbol: Object })
const emit = defineEmits(['update:modelValue'])
const pickerOpen = ref(false), endpoint = ref(0), selection = ref(['00', '00']), trigger = ref(null), shortcutError = ref('')
const columns = [24, 60].map(count => Array.from({ length: count }, (_, n) => ({ text: String(n).padStart(2, '0'), value: String(n).padStart(2, '0') })))
function open(index) {
  endpoint.value = index
  const fallback = marketClock(new Date(), orderMarket(props.symbol || {}) || 'A').time
  selection.value = (props.modelValue?.[index] || fallback).slice(0, 5).split(':')
  pickerOpen.value = true
}
function update(index, value) { const next = [...(props.modelValue || ['', ''])]; next[index] = value; shortcutError.value = ''; emit('update:modelValue', next) }
function confirm({ selectedValues }) { update(endpoint.value, selectedValues.join(':')); pickerOpen.value = false }
function shortcut(value) {
  const range = executionShortcut(props.symbol, value, new Date(), 3, true, true)
  if (range) { shortcutError.value = ''; emit('update:modelValue', range) }
  else shortcutError.value = value === 'morning' ? '当前无可用的上午交易时段，请选择其他时间' : '当前无可用交易时段'
}
</script>
<template>
  <section class="execution-time-range" aria-label="执行时间">
    <p class="app-form-label">选择时间</p>
    <div ref="trigger" class="execution-time-endpoints">
      <div v-for="(label, index) in ['开始时间', '结束时间']" :key="label" class="execution-time-endpoint">
        <button type="button" :aria-label="`${label}：${modelValue?.[index] || '未设置'}`" @click="open(index)">{{ modelValue?.[index]?.slice(0, 5) || label }}</button>
        <button v-if="modelValue?.[index]" type="button" class="execution-time-clear" :aria-label="`清空${label}`" @click="update(index, '')">×</button>
      </div>
    </div>
    <p class="execution-time-note">开始留空为系统提交时间，结束留空为标的收盘时间</p>
    <div class="execution-time-shortcuts"><button v-for="[value, label] in [[10, '10m'], [20, '20m'], [60, '1h'], ['morning', '到中午收盘'], ['close', '到下午收盘']]" :key="value" type="button" @click="shortcut(value)">{{ label }}</button></div>
    <p v-if="shortcutError" class="ticket-error" role="alert">{{ shortcutError }}</p>
    <van-popup v-model:show="pickerOpen" round position="bottom" class="app-control-sheet" aria-label="选择执行时间" :teleport="trigger?.closest('.mobile-app')" :style="{ position: 'absolute' }" :overlay-style="{ position: 'absolute' }" @keydown.esc.stop.prevent="pickerOpen = false">
      <van-picker v-if="pickerOpen" v-model="selection" :title="endpoint === 0 ? '开始时间' : '结束时间'" :columns="columns" confirm-button-text="确认" cancel-button-text="取消" @confirm="confirm" @cancel="pickerOpen = false" />
    </van-popup>
  </section>
</template>
<style scoped>
.execution-time-range { min-width: 0; }
.execution-time-range > p { margin: 0 0 8px; }
.execution-time-endpoints { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.execution-time-endpoint { display: flex; min-width: 0; border: 1px solid var(--app-color-frame); border-radius: 8px; background: var(--app-color-background); }
.execution-time-endpoint > button { min-width: 0; min-height: 40px; flex: 1; padding: 0 8px; border: 0; background: transparent; color: var(--app-color-text); font: inherit; font-size: 14px; }
.execution-time-endpoint > .execution-time-clear { flex: 0 0 28px; padding: 0; color: var(--app-color-text-secondary); }
.execution-time-range > .execution-time-note { margin-top: 8px; color: var(--app-color-text-secondary); font-size: 11px; line-height: 1.5; }
.execution-time-shortcuts { display: flex; flex-wrap: wrap; gap: 6px; }
.execution-time-shortcuts button { min-height: 32px; padding: 0 8px; border: 1px solid var(--app-color-frame); border-radius: 4px; background: transparent; color: var(--app-color-text-secondary); font: inherit; font-size: 12px; }
button:focus-visible { outline: 2px solid var(--app-color-accent); outline-offset: -2px; }
</style>

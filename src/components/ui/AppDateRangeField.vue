<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ modelValue: { type: Array, default: () => ['', ''] }, max: { type: String, required: true }, label: { type: String, default: '日期范围' } })
const emit = defineEmits(['update:modelValue'])
const show = ref(false), trigger = ref(null)
const container = computed(() => trigger.value?.closest('.mobile-app'))
// 使用本地年月日，避免 ISO 字符串按 UTC 解析导致日期偏移。
function parse(value) { const [year, month, day] = value.split('-').map(Number); return new Date(year, month - 1, day) }
const maxDate = computed(() => parse(props.max))
const minDate = new Date(1970, 0, 1)
const dates = computed(() => props.modelValue.every(Boolean) ? props.modelValue.map(parse) : null)
const value = computed(() => props.modelValue.some(Boolean) ? `${props.modelValue[0] || '开始日期'} 至 ${props.modelValue[1] || '结束日期'}` : '请选择日期')
function confirm(range) {
  emit('update:modelValue', range.map(date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`))
  show.value = false
}
</script>

<template>
  <button ref="trigger" type="button" class="app-date-range-field" :class="{ 'is-empty': !modelValue.some(Boolean) }" :aria-label="`${label}：${value}`" aria-haspopup="dialog" :aria-expanded="show" @click="show = true">
    <span>{{ value }}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>
  </button>
  <van-popup v-model:show="show" class="app-control-sheet app-calendar-sheet" position="bottom" round closeable :aria-label="label" :teleport="container" :style="{ position: 'absolute' }" :overlay-style="{ position: 'absolute' }" @keydown.esc="show = false" @closed="trigger?.focus()">
    <van-calendar v-if="show" class="app-control-calendar" :poppable="false" type="range" switch-mode="year-month" :title="label" :min-date="minDate" :max-date="maxDate" :default-date="dates" allow-same-day confirm-text="确认日期" @confirm="confirm" />
  </van-popup>
</template>

<script setup>
import { ref } from 'vue'
import EquitySheetClose from './EquitySheetClose.vue'
import { confirmationColumns } from '../../data/confirmationModel.js'

const props = defineProps({ document: Object, teleport: [String, Object], downloading: Boolean })
const emit = defineEmits(['close', 'closed', 'download'])
const closeButton = ref(null)
const eventFields = confirmationColumns.filter(field => !['documentNo', 'template'].includes(field.key))
function handleKeyboard(event) {
  if (event.key === 'Escape') emit('close')
  if (event.key !== 'Tab') return
  const controls = [...event.currentTarget.querySelectorAll('button:not(:disabled), summary')].filter(el => el.getClientRects().length)
  const target = event.shiftKey && document.activeElement === controls[0] ? controls.at(-1) : !event.shiftKey && document.activeElement === controls.at(-1) ? controls[0] : null
  if (target) { event.preventDefault(); target.focus() }
}
</script>

<template>
  <van-popup :show="!!document" :teleport="teleport" position="bottom" round class="equity-filter-sheet confirmation-detail-sheet" overlay-class="equity-sheet-overlay" aria-label="交易确认书详情" aria-modal="true" @update:show="!$event && emit('close')" @opened="closeButton?.focus()" @closed="emit('closed')" @keydown="handleKeyboard">
    <div class="sheet-handle" aria-hidden="true"></div>
    <header class="sheet-heading"><h2>交易确认书</h2><EquitySheetClose ref="closeButton" aria-label="关闭确认书详情" @click="emit('close')" /></header>
    <div v-if="document" class="confirmation-detail-scroll" :key="document.documentNo">
      <h3 class="confirmation-detail-number">{{ document.documentNo }}</h3>
      <dl class="confirmation-document-meta">
        <div><dt>事件日期</dt><dd>{{ document.children[0].eventDate }}</dd></div>
        <div><dt>交易对手</dt><dd>{{ document.children[0].counterparty }}</dd></div>
        <div><dt>交易确认书模板</dt><dd>{{ document.template }}</dd></div>
      </dl>
      <h3 class="confirmation-events-title">交易事件 <small>{{ document.children.length }}</small></h3>
      <details v-for="event in document.children" :key="event.id" class="confirmation-event">
        <summary><span><b>{{ event.eventType }}</b><small>{{ event.contractNo }}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></summary>
        <dl class="confirmation-event-fields"><div v-for="field in eventFields" :key="field.key"><dt>{{ field.label }}</dt><dd>{{ event[field.key] || '--' }}</dd></div></dl>
      </details>
    </div>
    <footer class="sheet-actions confirmation-detail-actions"><van-button type="primary" block :loading="downloading" :disabled="!document" @click="emit('download', props.document.documentNo)">生成本份确认书</van-button></footer>
  </van-popup>
</template>

<style scoped>
.confirmation-detail-sheet { display: flex; flex-direction: column; height: 88%; }
.confirmation-detail-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 0 16px 20px; overscroll-behavior: contain; }
.confirmation-detail-number { margin: 8px 0 16px; font-size: 18px; line-height: 1.5; overflow-wrap: anywhere; }
.confirmation-document-meta, .confirmation-event-fields { margin: 0; font-size: 12px; }
.confirmation-document-meta > div, .confirmation-event-fields > div { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--app-color-border); }
.confirmation-document-meta dt, .confirmation-event-fields dt { color: var(--app-color-text-secondary); flex: none; }
.confirmation-document-meta dd, .confirmation-event-fields dd { margin: 0; text-align: right; overflow-wrap: anywhere; min-width: 0; }
.confirmation-events-title { display: flex; align-items: center; gap: 8px; margin: 24px 0 8px; font-size: 16px; }
.confirmation-events-title small { font-size: 12px; font-weight: 400; color: var(--app-color-text-secondary); }
.confirmation-event { border-bottom: 1px solid var(--app-color-border); }
.confirmation-event summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 64px; cursor: pointer; list-style: none; }
.confirmation-event summary::-webkit-details-marker { display: none; }
.confirmation-event summary span { min-width: 0; }
.confirmation-event summary b { font-size: 14px; font-weight: 500; }
.confirmation-event summary small { display: block; margin-top: 4px; font-size: 11px; color: var(--app-color-text-secondary); overflow-wrap: anywhere; }
.confirmation-event summary svg { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.5; }
.confirmation-event[open] summary svg { transform: rotate(90deg); }
.confirmation-event-fields { padding-bottom: 12px; }
.confirmation-detail-actions { flex: none; padding: 12px 16px; }
.confirmation-event summary:focus-visible { outline: 2px solid var(--app-color-accent); outline-offset: -2px; }
</style>

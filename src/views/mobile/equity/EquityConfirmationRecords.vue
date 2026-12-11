<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { showToast } from 'vant'
import EquityConfirmationDetail from './EquityConfirmationDetail.vue'
import EquityFilters from './EquityFilters.vue'
import AppDateRangeField from '../../../components/ui/AppDateRangeField.vue'
import { confirmationFilterFields, defaultConfirmationFilters } from '../../data/confirmationModel.js'
import { useConfirmationRecords } from '../../data/useConfirmationRecords.js'
import { prepareConfirmationDownload, saveConfirmationDownload } from '../../data/confirmationDownload.js'

defineProps({ design: { type: String, default: 'baseline' } })
const emit = defineEmits(['overlay-change'])
const { today, draft, error, documents, query, reset, selected, toggleSelection } = useConfirmationRecords()
const choosing = ref(false), activeDocument = ref(null), filtersVisible = ref(false), moreFiltersVisible = ref(false), downloading = ref(false), panel = ref(null)
const popupContainer = computed(() => panel.value?.closest('.equity-page'))
const defaults = computed(() => defaultConfirmationFilters(today.value))
watch([filtersVisible, activeDocument], ([filters, document]) => emit('overlay-change', filters || !!document))
onBeforeUnmount(() => emit('overlay-change', false))
const allSelected = computed(() => documents.value.length > 0 && documents.value.every(group => selected.value.includes(group.documentNo)))
function toggleAll() { const clear = allSelected.value; for (const group of documents.value) { if (clear || !selected.value.includes(group.documentNo)) toggleSelection(group.documentNo) } }
function finishSelection() { choosing.value = false; selected.value = [] }
function openDocument(group, event) { returnFocus = event.currentTarget; activeDocument.value = group }
let returnFocus
function openFilters(event) { returnFocus = event.currentTarget; moreFiltersVisible.value = false; filtersVisible.value = true }
function restoreFocus() { nextTick(() => returnFocus?.focus()) }
function applyFilters(value) { Object.assign(draft.value, value.filters); query() }
function clearSearch() { draft.value.documentNo = ''; query() }
async function download(ids) {
  if (downloading.value) return
  downloading.value = true
  try { const archive = await prepareConfirmationDownload(ids, { baseUrl: import.meta.env.BASE_URL }); saveConfirmationDownload(archive); showToast(`已生成 ${archive.count} 份交易确认书`) }
  catch (error) { showToast(error.message || '下载失败，请重试') }
  finally { downloading.value = false }
}
</script>

<template>
  <div ref="panel" class="equity-tab-panel confirmation-records">
    <div class="equity-toolbar">
      <form class="equity-quick-search" @submit.prevent="query"><div class="equity-search-field" :class="{ 'has-query': draft.documentNo }"><svg class="equity-search-leading" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><input v-model="draft.documentNo" aria-label="确认书文档编号筛选" placeholder="确认书文档编号" enterkeyhint="search" autocomplete="off"><div class="equity-search-actions"><button type="button" class="equity-search-action" aria-label="清空确认书搜索" @click="clearSearch"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button><button type="submit" class="equity-search-action" aria-label="查询交易确认书"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg></button></div></div></form>
      <button type="button" class="equity-filter-trigger" aria-label="交易确认书筛选" @click="openFilters($event)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg><span>筛选</span></button>
    </div>
    <p v-if="error" class="confirmation-context confirmation-error" role="alert">{{ error }}</p>
    <div class="confirmation-list-tools">
      <span>{{ documents.length }} 份确认书</span>
      <button v-if="!choosing" type="button" :disabled="!documents.length" @click="choosing = true">批量生成</button>
      <template v-else><button type="button" :aria-pressed="allSelected" :disabled="downloading" @click="toggleAll">{{ allSelected ? '取消全选' : '全选' }}</button><button type="button" :disabled="downloading" @click="finishSelection">完成</button></template>
    </div>
    <div class="confirmation-list-scroll">
      <ul v-if="documents.length" class="confirmation-document-list">
        <li v-for="group in documents" :key="group.documentNo" class="confirmation-document-card" :class="{ 'is-selected': choosing && selected.includes(group.documentNo) }">
          <van-checkbox v-if="choosing" class="confirmation-card-check" :icon-size="20" :model-value="selected.includes(group.documentNo)" :disabled="downloading" :aria-label="`选择确认书 ${group.documentNo}`" @update:model-value="toggleSelection(group.documentNo)" />
          <button type="button" class="confirmation-card-open" :disabled="choosing && downloading" :aria-label="`${choosing ? (selected.includes(group.documentNo) ? '取消选择确认书' : '选择确认书') : '查看确认书'} ${group.documentNo}`" @click="choosing ? toggleSelection(group.documentNo) : openDocument(group, $event)">
            <span class="confirmation-card-date"><span>{{ group.children[0].eventDate }}</span><span class="confirmation-currency">{{ group.children[0].settlementCurrency }}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></span>
            <strong class="confirmation-card-number">{{ group.documentNo }}</strong>
            <span class="confirmation-card-party">{{ group.children[0].counterparty }}</span>
            <span class="confirmation-card-bottom"><span>{{ group.children.length }} 条交易事件</span><span>{{ [...new Set(group.children.map(row => row.eventType))].join(' / ') }}</span></span>
          </button>
        </li>
      </ul>
      <div v-else class="equity-empty"><p>没有符合条件的交易确认书</p><van-button size="small" plain @click="reset">重置筛选</van-button></div>
    </div>
    <footer v-if="choosing" class="confirmation-batch-actions">
      <span>已选 {{ selected.length }} 份</span><van-button type="primary" size="small" :loading="downloading" :disabled="!selected.length || downloading" @click="download(selected)">生成确认书</van-button>
    </footer>
    <EquityConfirmationDetail :document="activeDocument" :teleport="popupContainer" :downloading="downloading" @close="activeDocument = null" @closed="restoreFocus" @download="download([$event])" />
    <EquityFilters v-model:show="filtersVisible" :teleport="popupContainer" title-override="交易确认书筛选" kind="confirmations" :filters="draft" :defaults="defaults" :selected-accounts="[]" @apply="applyFilters" @reset="reset" @closed="restoreFocus">
      <template #fields="{ filters }">
        <fieldset v-for="field in confirmationFilterFields" v-show="field.primary || moreFiltersVisible" :key="field.key" class="filter-group"><legend class="app-form-label">{{ field.label }}</legend>
          <AppDateRangeField v-if="field.type === 'date'" v-model="filters.range" :max="today" :label="field.label" />
          <div v-else-if="field.options" class="filter-options filter-options--tags"><button v-for="option in ['', ...field.options]" :key="option" type="button" class="filter-chip" :aria-pressed="filters[field.key] === option" @click="filters[field.key] = option">{{ option || '全部' }}</button></div>
          <van-field v-else v-model="filters[field.key]" :placeholder="`请输入${field.label}`" :aria-label="`${field.label}筛选`" class="equity-filter-input" clearable />
        </fieldset>
        <button type="button" class="filter-chip confirmation-more-filters" :aria-expanded="moreFiltersVisible" @click="moreFiltersVisible = !moreFiltersVisible">{{ moreFiltersVisible ? '收起更多筛选条件' : '更多筛选条件' }}</button>
      </template>
    </EquityFilters>
  </div>
</template>

<style scoped>
.confirmation-list-tools { display: flex; align-items: center; gap: 16px; padding: 0 12px 8px; color: var(--app-color-text-secondary); font-size: 12px; }
.confirmation-list-tools > span { margin-right: auto; }
.confirmation-list-tools button { min-height: 36px; border: 0; padding: 0; background: transparent; color: var(--app-color-accent); font: inherit; }
.confirmation-list-tools button:disabled { opacity: .45; }
.confirmation-list-scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0 12px 16px; }
.confirmation-document-list { margin: 0; padding: 0; list-style: none; display: grid; gap: 12px; }
.confirmation-document-card { display: flex; align-items: center; background: var(--app-color-surface); border-radius: 12px; overflow: hidden; }
.confirmation-document-card.is-selected { box-shadow: inset 0 0 0 1px var(--app-color-accent); }
.confirmation-card-check { flex: none; margin-left: 14px; }
.confirmation-card-open { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 10px; width: 100%; border: 0; padding: 16px; background: transparent; color: var(--app-color-text); text-align: left; font: inherit; }
.confirmation-card-date { display: flex; align-items: center; gap: 8px; color: var(--app-color-text-secondary); font-size: 12px; }
.confirmation-card-date svg { margin-left: auto; width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.5; }
.confirmation-currency { padding: 1px 6px; border-radius: 4px; background: var(--app-color-control); font-size: 10px; }
.confirmation-card-number { font-size: 15px; font-weight: 600; line-height: 1.5; overflow-wrap: anywhere; }
.confirmation-card-party { color: var(--app-color-text-secondary); font-size: 12px; }
.confirmation-card-bottom { display: flex; justify-content: space-between; gap: 12px; border-top: 1px solid var(--app-color-border); padding-top: 12px; font-size: 12px; }
.confirmation-card-bottom > :last-child { color: var(--app-color-text-secondary); }
.confirmation-card-open:focus-visible, .confirmation-list-tools button:focus-visible { outline: 2px solid var(--app-color-accent); outline-offset: -2px; }
.confirmation-batch-actions { display: flex; flex: none; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; border-top: 1px solid var(--app-color-border); font-size: 12px; }
.confirmation-batch-actions .van-button { min-width: 160px; }
.confirmation-context { flex: none; margin: 0; padding: 8px 12px; color: var(--app-color-text-secondary); font-size: 11px; }
.confirmation-error { color: var(--app-color-rise); }
.confirmation-more-filters { width: 100%; }
</style>

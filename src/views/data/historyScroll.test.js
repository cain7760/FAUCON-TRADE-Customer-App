import test from 'node:test'
import assert from 'node:assert/strict'
import { effectScope, nextTick } from 'vue'
import { useHistoryRecords } from './useHistoryRecords.js'

test('历史委托和成交每批追加50条，最终完整且不重复，不因加载重抓快照', () => {
  const scope = effectScope()
  let reads = 0
  const history = scope.run(() => useHistoryRecords({
    now: () => new Date('2026-10-29T04:00:00Z'),
    readSource: () => { reads++; return {} },
  }))
  try {
    for (const kind of ['orders', 'trades']) {
      history.kind.value = kind
      history.state.value.page = 1
      const expected = history.rows.value.map(row => row.id)
      assert.ok(expected.length > 100)
      assert.deepEqual(history.loadedRows.value.map(row => row.id), expected.slice(0, 50))
      while (history.hasMore.value) {
        const previous = history.loadedRows.value.map(row => row.id)
        history.loadMore()
        const loaded = history.loadedRows.value.map(row => row.id)
        assert.deepEqual(loaded.slice(0, previous.length), previous)
        assert.equal(loaded.length, Math.min(previous.length + 50, expected.length))
      }
      history.loadMore()
      assert.deepEqual(history.loadedRows.value.map(row => row.id), expected)
      assert.equal(new Set(expected).size, expected.length)
    }
    assert.equal(reads, 1)
  } finally { scope.stop() }
})

test('排序和查询从首批加载，排序覆盖全部结果，空结果不会继续加载', async () => {
  const scope = effectScope()
  const history = scope.run(() => useHistoryRecords({ now: () => new Date('2026-10-29T04:00:00Z') }))
  try {
    history.loadMore()
    history.sortBy('name', 'ascending')
    assert.equal(history.state.value.page, 1)
    assert.deepEqual(history.loadedRows.value, history.rows.value.slice(0, 50))
    history.loadMore()
    history.draft.value.symbol = '不存在的标的'
    assert.equal(history.query(), true)
    await nextTick()
    assert.equal(history.state.value.page, 1)
    assert.equal(history.loadedRows.value.length, 0)
    assert.equal(history.hasMore.value, false)
    history.loadMore()
    assert.equal(history.state.value.page, 1)
    history.reset()
    assert.equal(history.loadedRows.value.length, 50)
  } finally { scope.stop() }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse, compileScript } from '@vue/compiler-sfc'
import * as vue from 'vue'
import * as model from './messageCenter.js'
import { createMessageCenter } from '../../store/messageCenter.js'
import { createDemoOrder, applyDemoOrderAction } from '../../views/mobile/equity/orderActions.js'

const time = '2026-10-28 10:30:00'
const order = (id = '100090020261028001') => ({ id, orderNo: id, account: 'TZS_T0', name: '平安银行', code: '000001', market: 'SZ', currency: 'CNY',
  status: '已报', side: 'buy', quantity: 100, filledQuantity: 0, price: 11.78, orderType: '系统单', orderTime: '2026-10-28 10:00:00' })
const storage = () => { const values = new Map(); return { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) } }

test('旧的全已读缓存只补一条未读演示，保留阅读记录且读后刷新不会复活', () => {
  const saved = storage(), previous = model.initialMessageState()
  previous.messages = previous.messages.filter(row => row.id !== 'demo-unread-20261210')
  model.markMessagesRead(previous)
  model.saveMessages(saved, previous)
  const center = createMessageCenter(saved)
  assert.equal(center.unread.value, 1)
  assert.ok(previous.messages.every(old => model.loadMessages(saved).messages.find(row => row.id === old.id)?.unread === false))
  const sample = center.messages.value.find(row => row.id === 'demo-unread-20261210')
  assert.equal(sample.title, '演示消息')
  center.markRead(sample.id)
  const restored = createMessageCenter(saved)
  assert.equal(restored.unread.value, 0)
  assert.equal(restored.messages.value.filter(row => row.id === sample.id).length, 1)
})

test('各分类未读优先且组内时间倒序，阅读后重新排序，不修改原数组', () => {
  const messages = [
    { id: 'read-new', category: '消息', unread: false, time: '2026-10-28 12:00:00' },
    { id: 'unread-old', category: '消息', unread: true, time: '2026-10-27 09:00:00' },
    { id: 'todo', category: '待办', unread: true, time: '2026-10-28 10:00:00' },
    { id: 'unread-new', category: '消息', unread: true, time: '2026-10-28 11:00:00' },
  ]
  const ids = rows => rows.map(row => row.id)
  assert.deepEqual(ids(model.filterMessages(messages, '全部')), ['unread-new', 'todo', 'unread-old', 'read-new'])
  assert.deepEqual(ids(model.filterMessages(messages, '消息')), ['unread-new', 'unread-old', 'read-new'])
  assert.deepEqual(ids(model.filterMessages(messages, '全部', true)), ['unread-new', 'todo', 'unread-old'])
  assert.deepEqual(ids(messages), ['read-new', 'unread-old', 'todo', 'unread-new'])
  model.markMessagesRead({ messages }, 'unread-new')
  assert.deepEqual(ids(model.filterMessages(messages, '消息')), ['unread-old', 'read-new', 'unread-new'])
})

test('通知和待办重点兼容旧缓存，已读不等于办结，正文变化不沿用样例信息', () => {
  const saved = storage(), state = model.initialMessageState()
  model.saveMessages(saved, state)
  const messages = model.loadMessages(saved).messages
  const maintenance = messages.find(row => row.id === 'notice-maintenance')
  const transfer = messages.find(row => row.id === 'notice-transfer')
  const todo = messages.find(row => row.id === 'todo-suitability')
  assert.equal(model.messageBrief(maintenance).highlight.value, '2026-09-14')
  assert.equal(model.messageBrief(maintenance).highlight.suffix, '02:00—04:00')
  assert.equal(model.messageBrief(transfer).highlight.value, '100,000.00')
  assert.deepEqual(model.messageBrief(todo).steps, ['核对资料有效期', '完成适当性资料更新'])
  assert.deepEqual(model.messageBrief({ ...todo, unread: false }), model.messageBrief(todo))
  assert.equal(model.messageBrief({ ...transfer, content: '到账金额已变更' }), null)
  assert.equal(model.messageBrief({ ...todo, id: 'another-todo' }), null)
  assert.equal(model.messageBrief({ ...todo, category: '通知' }), null)
})

test('初始快照不产生未读轰炸；重复读取、字段无关变化均不重复入箱', () => {
  const state = model.initialMessageState()
  const orders = Array.from({ length: 20 }, (_, i) => ({ ...order(String(i)), orderTime: `2026-10-28 10:${String(i).padStart(2, '0')}:00` }))
  const before = model.unreadCount(state.messages)
  model.syncOrderMessages(state, orders, time)
  assert.equal(state.messages.filter(row => row.order).length, 8)
  assert.equal(model.unreadCount(state.messages), before)
  const snapshot = JSON.stringify(state)
  assert.equal(model.syncOrderMessages(state, orders, time), false)
  assert.equal(JSON.stringify(state), snapshot)
  orders[0].frozenMargin = 10
  assert.equal(model.syncOrderMessages(state, orders, time), false)
})

test('新订单、撤单、转手工及状态回到旧值分别留存，编号不转成不安全数字', () => {
  const state = model.initialMessageState(), orders = [order()]
  model.syncOrderMessages(state, orders, time)
  const submitted = createDemoOrder({ symbol: { name: '平安银行', code: '000001', market: 'SZ', price: 11.78, lot: 100 },
    account: 'TZS_T0', side: 'buy', type: 'limit', price: 11.78, quantity: 100, execution: 'lowTouch', algorithmCode: 'none', note: '' }, 1, new Date('2026-10-28T02:30:00Z'))
  orders.unshift(submitted)
  model.syncOrderMessages(state, orders, time)
  let message = state.messages.find(row => row.title === '订单已提交')
  assert.equal(message.unread, true)
  assert.equal(message.order.orderNo, submitted.orderNo)
  assert.equal(typeof message.order.orderNo, 'string')
  applyDemoOrderAction(orders, submitted.id, 'cancel', {}, new Date('2026-10-28T02:31:00Z'))
  model.syncOrderMessages(state, orders, '2026-10-28 10:31:00')
  assert.equal(state.messages.find(row => row.order).title, '订单撤单')
  assert.equal(message.order.status, '待报') // 原回报快照不会被现订单覆盖。
  assert.equal(state.messages.find(row => row.order).order.status, '撤单')
  orders[1].status = '异常'
  model.syncOrderMessages(state, orders, '2026-10-28 10:32:00')
  applyDemoOrderAction(orders, orders[1].id, 'convert', {}, new Date('2026-10-28T02:33:00Z'))
  model.syncOrderMessages(state, orders, '2026-10-28 10:33:00')
  assert.equal(state.messages.find(row => row.order).title, '订单转手工单')
  const count = state.messages.length
  orders[1].status = '已报'
  model.syncOrderMessages(state, orders, '2026-10-28 10:34:00')
  assert.equal(state.messages.find(row => row.order).title, '订单状态更新 · 已报')
  orders[1].status = '异常'
  model.syncOrderMessages(state, orders, time)
  assert.equal(state.messages.length, count + 2)
  assert.equal(new Set(state.messages.map(row => row.id)).size, state.messages.length)
})

test('分类、只看未读、单条/全部已读与刷新保存保持一致', () => {
  const saved = storage(), center = createMessageCenter(saved)
  center.syncOrders([order()])
  const unreadBefore = center.unread.value
  const notification = center.messages.value.find(row => row.category === '通知' && row.unread)
  center.markRead(notification.id)
  assert.equal(center.unread.value, unreadBefore - 1)
  assert.equal(model.filterMessages(center.messages.value, '通知', true).length, 0)
  const restored = createMessageCenter(saved)
  restored.syncOrders([order()])
  assert.equal(restored.unread.value, center.unread.value)
  assert.equal(restored.messages.value.length, center.messages.value.length)
  restored.markRead()
  assert.equal(restored.unread.value, 0)
  assert.equal(createMessageCenter(saved).unread.value, 0)
  const updated = order(); updated.status = '部成'; updated.filledQuantity = 50; updated.filledPrice = 11.78
  restored.syncOrders([updated])
  assert.equal(restored.unread.value, 1)
  assert.equal(model.filterMessages(restored.messages.value, '消息', true)[0].order.filledQuantity, 50)
})

test('存储损坏/被禁用不会阻断消息页，重复标已读无副作用', () => {
  for (const saved of [undefined, { getItem() { throw Error('denied') }, setItem() { throw Error('denied') } }, { getItem: () => '{broken', setItem() {} }]) {
    const center = createMessageCenter(saved)
    center.syncOrders([order()])
    center.markRead()
    center.markRead()
    assert.equal(center.unread.value, 0)
    assert.ok(center.messages.value.length)
  }
})

test('消息详情打开即已读、返回保留筛选、订单入口传递准确 ID', async () => {
  const { descriptor } = parse(readFileSync(new URL('../../views/messages/MessagesPage.vue', import.meta.url), 'utf8'))
  const script = compileScript(descriptor, { id: 'message-center' }).content
  const imports = { ...vue, ...model, List: {}, EquityOrderStatus: {}, MessageBrief: {}, ExceptionState: {}, showAppMessage() {} }
  const component = new Function(...Object.keys(imports), script.replace(/^import .*$/gm, '').replace('export default', 'return'))(...Object.values(imports))
  const props = vue.reactive({ messages: [{ id: 'message', title: '订单已提交', category: '消息', time, content: '已提交', unread: true, order: order() }] })
  const events = [], scope = vue.effectScope()
  const state = scope.run(() => component.setup(props, { expose() {}, emit: (...args) => events.push(args) }))
  state.category.value = '消息'
  state.onlyUnread.value = true
  state.openMessage(props.messages[0], { currentTarget: { isConnected: false } })
  assert.ok(events.some(event => event[0] === 'read' && event[1] === 'message'))
  assert.deepEqual(events.filter(event => event[0] === 'detail-change').map(event => event[1]), [false, true])
  props.messages[0].unread = false
  assert.equal(state.selected.value.order.id, order().id)
  assert.equal(state.visibleMessages.value.length, 0)
  state.closeMessage()
  await vue.nextTick()
  assert.equal(state.category.value, '消息')
  assert.equal(state.onlyUnread.value, true)
  assert.equal(state.selected.value, undefined)
  assert.deepEqual(events.filter(event => event[0] === 'detail-change').map(event => event[1]), [false, true, false])
  scope.stop()
})

test('App 容器保持订单源实时联动，消息跳转复用现有订单详情', async () => {
  const { descriptor } = parse(readFileSync(new URL('../../views/mobile/CustomerMobileApp.vue', import.meta.url), 'utf8'))
  const script = compileScript(descriptor, { id: 'message-app-bridge' }).content
  const imports = { ...vue, createMessageCenter: () => createMessageCenter(storage()), showAppMessage() {}, dataIcon: '', messagesIcon: '', optionsIcon: '', profileIcon: '', headerGoldArcs: '', EquityTrading: {}, DataPage: {}, MessagesPage: {}, MobileStatusBar: {} }
  const component = new Function(...Object.keys(imports), script.replace(/^import .*$/gm, '').replaceAll('import.meta.env.BASE_URL', "''").replace('export default', 'return'))(...Object.values(imports))
  const scope = vue.effectScope()
  const state = scope.run(() => component.setup({}, { expose() {} }))
  const rows = vue.ref([order()]), opened = []
  state.equityTrading.value = { readMessageSource: () => rows.value, openMessageOrder: (...args) => { opened.push(args); return true } }
  await vue.nextTick()
  const count = state.unreadMessages.value
  rows.value[0].status = '部成'; rows.value[0].filledQuantity = 20
  await vue.nextTick()
  assert.equal(state.unreadMessages.value, count + 1)
  assert.equal(state.messages.value[0].order.status, '部成')
  state.activeTab.value = 'messages'
  assert.equal(state.isBottomNavVisible.value, true)
  state.isMessageDetail.value = true
  assert.equal(state.isBottomNavVisible.value, false)
  state.isMessageDetail.value = false
  assert.equal(state.isBottomNavVisible.value, true)
  state.isMessageDetail.value = true
  const event = { currentTarget: {} }
  state.openMessageOrder(order().id, event)
  assert.equal(state.activeTab.value, 'equity')
  assert.equal(state.isBottomNavVisible.value, true)
  assert.deepEqual(opened, [[order().id, event]])
  scope.stop()
})

test('适当性演示待办暂时隐藏，不删除缓存且不计入分类或底部未读', () => {
  const fresh = createMessageCenter(storage())
  assert.equal(fresh.messages.value.some(row => row.id === 'todo-suitability'), false)
  assert.equal(fresh.unread.value, 2)
  const saved = storage(), state = model.initialMessageState()
  state.messages.push({ id: 'another-todo', category: '待办', title: '其他待办', content: '保留', time, unread: true })
  model.saveMessages(saved, state)
  const center = createMessageCenter(saved)
  assert.deepEqual(model.filterMessages(center.messages.value, '待办').map(row => row.id), ['another-todo'])
  assert.equal(center.unread.value, 3)
  center.markRead('notice-maintenance')
  assert.equal(center.unread.value, 2)
  assert.ok(model.loadMessages(saved).messages.some(row => row.id === 'todo-suitability' && row.unread))
  assert.equal(createMessageCenter(saved).messages.value.some(row => row.id === 'todo-suitability'), false)
})

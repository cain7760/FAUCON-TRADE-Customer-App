import test from 'node:test'
import assert from 'node:assert/strict'
import { leaveDemoSession } from './demoSession.js'

test('退出清除当前账户和会话密码，保留其他数据并返回 Pages 子路径登录页', () => {
  const values = new Map([
    ['faucon-demo-login-account', 'Demo'],
    ['faucon-demo-session-credentials', '{"Demo":"example"}'],
    ['orders', 'preserved'],
  ])
  let destination
  leaveDemoSession({
    sessionStorage: { removeItem: key => values.delete(key) },
    location: { href: 'https://example.test/Customer-App/?appDesign=baseline', replace: url => { destination = url } },
  })
  assert.deepEqual([...values], [['orders', 'preserved']])
  assert.equal(destination, 'https://example.test/Customer-App/?appDesign=baseline&view=login')
})

test('浏览器禁用存储时仍能退出并返回登录页', () => {
  let destination
  leaveDemoSession({
    sessionStorage: { removeItem() { throw new Error('blocked') } },
    location: { href: 'http://127.0.0.1:4178/', replace: url => { destination = url } },
  })
  assert.equal(destination, 'http://127.0.0.1:4178/?view=login')
})

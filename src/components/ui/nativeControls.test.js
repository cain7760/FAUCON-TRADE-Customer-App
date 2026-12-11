import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { parse } from '@vue/compiler-sfc'

function vueFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? vueFiles(join(directory, entry.name)) : entry.name.endsWith('.vue') ? [join(directory, entry.name)] : [])
}
test('App 页面禁止会生成浏览器原生界面的选择控件', () => {
  const roots = ['../../']
  const violations = []
  for (const file of roots.flatMap(root => vueFiles(fileURLToPath(new URL(root, import.meta.url))))) {
    const { descriptor } = parse(readFileSync(file, 'utf8'))
    function inspect(node) {
      if (['select', 'dialog', 'datalist'].includes(node.tag)) violations.push(`${file}: ${node.tag}`)
      if (node.tag === 'input') {
        const type = node.props?.find(prop => prop.type === 6 && prop.name === 'type')?.value?.content
        const dynamicType = node.props?.find(prop => prop.name === 'bind' && prop.arg?.content === 'type')?.exp?.content
        if (dynamicType && /number|date|time|range|checkbox|radio|color/.test(dynamicType)) violations.push(`${file}: dynamic input ${dynamicType}`)
        if (['date', 'time', 'datetime-local', 'month', 'week', 'range', 'number', 'color', 'checkbox', 'radio'].includes(type)) violations.push(`${file}: input ${type}`)
      }
      for (const child of node.children || []) inspect(child)
    }
    if (descriptor.template?.ast) inspect(descriptor.template.ast)
  }
  assert.deepEqual(violations, [])
})

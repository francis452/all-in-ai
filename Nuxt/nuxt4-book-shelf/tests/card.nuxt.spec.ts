import { expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import BookCard from '~/components/BookCard.vue'

it('卡片显示编号并向父组件发送书号', async () => {
  const card = await mountSuspended(BookCard, {
    props: { book: { id: 7, title: '样书', author: '作者' }, saved: false }
  })
  expect(card.text()).toContain('编号 007')
  await card.get('button').trigger('click')
  expect(card.emitted('toggle')).toEqual([[7]])
  await card.setProps({ saved: true })
  expect(card.get('button').text()).toBe('取消收藏')
  card.unmount()
})

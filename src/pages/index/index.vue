<template>
  <view class="page">
    <view class="top-card card">
      <text class="welcome">你好，{{ user.nickname || user.username || '同学' }}</text>
      <text class="desc">今天也要高效完成每一件事</text>
    </view>

    <view class="stats-grid">
      <view class="card stat-item">
        <text class="num">{{ notes.length }}</text>
        <text class="label">便签总数</text>
      </view>
      <view class="card stat-item">
        <text class="num">{{ todoPending }}</text>
        <text class="label">未完成待办</text>
      </view>
      <view class="card stat-item">
        <text class="num danger-num">{{ todoOverdue }}</text>
        <text class="label">已逾期待办</text>
      </view>
    </view>

    <view class="card progress-card">
      <view class="section-title">本周完成率</view>
      <view class="progress-line">
        <view class="progress-fill" :style="{ width: `${weeklyRate}%` }"></view>
      </view>
      <view class="progress-text">{{ weeklyRate }}%（{{ weeklyDone }}/{{ weeklyTotal }}）</view>
    </view>

    <view class="card quick-card">
      <view class="header-row">
        <view class="section-title">今日待办（快速勾选）</view>
        <text class="more-link" @click="go('/pages/todos/index')">查看全部</text>
      </view>
      <view v-if="quickTodos.length === 0" class="empty">暂无待办</view>
      <view v-for="item in quickTodos" :key="item.id" class="quick-item" @click="toggleTodoDone(item)">
        <view class="check-box" :class="{ checked: item.status === 2 }">{{ item.status === 2 ? '✓' : '' }}</view>
        <view class="quick-content">
          <view class="quick-row">
            <view class="quick-title" :class="{ done: item.status === 2 }">{{ item.title }}</view>
            <text class="priority" :class="priorityClass(item.priority)">{{ priorityText(item.priority) }}</text>
          </view>
          <view class="quick-time" v-if="item.due_time">截止：{{ formatDateTime(item.due_time) }}</view>
          <view class="quick-time" v-if="item.remind_time">提醒：{{ formatDateTime(item.remind_time) }}</view>
        </view>
      </view>
    </view>

    <view class="card quick-card">
      <view class="header-row">
        <view class="section-title">最近便签</view>
        <text class="more-link" @click="go('/pages/notes/index')">查看全部</text>
      </view>
      <view v-if="quickNotes.length === 0" class="empty">暂无便签</view>
      <view v-for="item in quickNotes" :key="item.id" class="note-item" @click="go('/pages/notes/index')">
        <view class="note-title">{{ item.title }}</view>
        <view class="note-content">{{ shortText(item.content) }}</view>
      </view>
    </view>

    <view class="card quick-card">
      <view class="section-title">快捷操作</view>
      <view class="quick-actions">
        <view class="quick-btn" @click="go('/pages/notes/index')">新建便签</view>
        <view class="quick-btn" @click="go('/pages/todos/index')">新建待办</view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { api } from '../../utils/api'

const user = ref(uni.getStorageSync('user') || {})
const notes = ref([])
const todos = ref([])

const todoPending = computed(() => todos.value.filter((t) => t.status !== 2).length)
const todoOverdue = computed(() => todos.value.filter((t) => t.status === 3).length)
const quickNotes = computed(() => notes.value.slice(0, 3))
const quickTodos = computed(() => todos.value.slice(0, 5))

const startOfWeek = () => {
  const now = new Date()
  const day = now.getDay() || 7
  const start = new Date(now)
  start.setDate(now.getDate() - day + 1)
  start.setHours(0, 0, 0, 0)
  return start
}

const weeklyTodos = computed(() => {
  const start = startOfWeek()
  return todos.value.filter((item) => {
    const updatedAt = item.updated_at ? new Date(item.updated_at) : null
    return updatedAt && updatedAt >= start
  })
})

const weeklyTotal = computed(() => weeklyTodos.value.length)
const weeklyDone = computed(() => weeklyTodos.value.filter((item) => item.status === 2).length)
const weeklyRate = computed(() => {
  if (weeklyTotal.value === 0) return 0
  return Math.round((weeklyDone.value / weeklyTotal.value) * 100)
})

const loadData = async () => {
  try {
    const [noteRes, todoRes] = await Promise.all([api.getNotes(), api.getTodos()])
    notes.value = noteRes || []
    todos.value = todoRes || []
  } catch (err) {
    uni.showToast({ title: '加载数据失败', icon: 'none' })
  }
}

const toggleTodoDone = async (item) => {
  try {
    const newStatus = item.status === 2 ? 0 : 2
    await api.updateTodo(item.id, {
      title: item.title,
      detail: item.detail,
      priority: item.priority,
      status: newStatus,
    })
    await loadData()
  } catch (error) {
    uni.showToast({ title: '更新状态失败', icon: 'none' })
  }
}

const priorityText = (priority) => {
  if (priority === 1) return '高'
  if (priority === 2) return '中'
  return '低'
}

const priorityClass = (priority) => {
  if (priority === 1) return 'high'
  if (priority === 2) return 'medium'
  return 'low'
}

const shortText = (text) => {
  if (!text) return '（无内容）'
  return text.length > 34 ? `${text.slice(0, 34)}...` : text
}

const formatDateTime = (dateTime) => {
  if (!dateTime) return ''
  return String(dateTime).replace('T', ' ').slice(0, 16)
}

const go = (url) => uni.switchTab({ url })

onMounted(loadData)
onShow(loadData)
</script>

<style scoped>
.page {
  padding: 30rpx;
}

.top-card {
  background: linear-gradient(135deg, #2f6bff, #1849c6);
  color: #fff;
}

.welcome {
  display: block;
  font-size: 38rpx;
  font-weight: 700;
}

.desc {
  display: block;
  margin-top: 14rpx;
  font-size: 26rpx;
  opacity: 0.9;
}

.stats-grid {
  margin-top: 24rpx;
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 20rpx;
}

.stat-item {
  text-align: center;
}

.num {
  display: block;
  font-size: 48rpx;
  color: #175cd3;
  font-weight: 700;
}

.danger-num {
  color: #d92d20;
}

.label {
  font-size: 24rpx;
  color: #667085;
}

.progress-card {
  margin-top: 24rpx;
}

.progress-line {
  height: 18rpx;
  border-radius: 999rpx;
  background: #e9efff;
  overflow: hidden;
  margin-top: 12rpx;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #2f6bff, #1849c6);
}

.progress-text {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #475467;
}

.quick-card {
  margin-top: 24rpx;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.more-link {
  color: #175cd3;
  font-size: 24rpx;
}

.quick-item {
  margin-top: 14rpx;
  display: flex;
  align-items: flex-start;
  gap: 14rpx;
}

.check-box {
  width: 34rpx;
  height: 34rpx;
  border: 2rpx solid #98a2b3;
  border-radius: 8rpx;
  text-align: center;
  line-height: 30rpx;
  color: #fff;
  font-size: 22rpx;
  margin-top: 2rpx;
}

.check-box.checked {
  background: #12b76a;
  border-color: #12b76a;
}

.quick-content {
  flex: 1;
  border-bottom: 1rpx solid #edf0f5;
  padding-bottom: 10rpx;
}

.quick-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10rpx;
}

.quick-title {
  font-size: 27rpx;
  color: #101828;
}

.priority {
  font-size: 22rpx;
  padding: 6rpx 14rpx;
  border-radius: 999rpx;
  border: 1rpx solid #d0d5dd;
}

.priority.high {
  background: #fee4e2;
  color: #b42318;
  border-color: #fecdca;
}

.priority.medium {
  background: #fef0c7;
  color: #b54708;
  border-color: #fedf89;
}

.priority.low {
  background: #ffffff;
  color: #344054;
  border-color: #d0d5dd;
}

.quick-title.done {
  color: #98a2b3;
  text-decoration: line-through;
}

.quick-time {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #667085;
}

.note-item {
  margin-top: 14rpx;
  padding-bottom: 10rpx;
  border-bottom: 1rpx solid #edf0f5;
}

.note-title {
  font-size: 27rpx;
  color: #101828;
  font-weight: 600;
}

.note-content {
  margin-top: 6rpx;
  color: #667085;
  font-size: 24rpx;
}

.empty {
  color: #98a2b3;
  padding: 20rpx 0;
  text-align: center;
}

.quick-actions {
  display: flex;
  gap: 20rpx;
}

.quick-btn {
  flex: 1;
  text-align: center;
  padding: 20rpx;
  border-radius: 14rpx;
  background: #eef4ff;
  color: #175cd3;
  font-weight: 600;
}
</style>

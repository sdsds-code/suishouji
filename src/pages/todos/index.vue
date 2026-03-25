<template>
  <view class="page">
    <view class="card">
      <view class="header-row">
        <view class="section-title">待办管理</view>
        <view class="mini-btn" @click="toggleForm">{{ showForm ? '收起编辑器' : '新建/编辑待办' }}</view>
      </view>

      <view v-if="showForm">
        <input class="input" v-model="form.title" placeholder="待办标题" />
        <textarea class="input textarea" v-model="form.detail" placeholder="任务描述" />

        <view class="inline-fields">
          <picker class="picker" :range="priorities" @change="onPriorityChange">
            <view class="picker-label">优先级：{{ priorities[form.priority - 1] }}</view>
          </picker>
        </view>

        <view class="inline-fields two-col">
          <picker class="picker" mode="date" @change="onReminderDateChange">
            <view class="picker-label">提醒日期：{{ form.reminderDate || '不设置' }}</view>
          </picker>
          <picker class="picker" mode="time" @change="onReminderTimeChange">
            <view class="picker-label">提醒时间：{{ form.reminderClock || '不设置' }}</view>
          </picker>
        </view>

        <view class="primary-btn" @click="saveTodo">保存待办</view>
      </view>
    </view>

    <view class="card list-card">
      <view class="section-title">待办列表</view>
      <view v-if="todos.length === 0" class="empty">暂无待办</view>
      <view v-for="item in todos" :key="item.id" class="list-item">
        <view class="item-header">
          <text class="item-title">{{ item.title }}</text>
          <view class="right-tags">
            <text class="priority" :class="priorityClass(item.priority)">{{ priorityText(item.priority) }}</text>
            <text class="status" :class="statusClass(item.status)">{{ statusText(item.status) }}</text>
          </view>
        </view>
        <text class="item-detail">{{ item.detail }}</text>
        <text class="item-reminder" v-if="item.remind_time">提醒：{{ formatDateTime(item.remind_time) }}</text>
        <view class="actions">
          <text class="action" @click="toggleStatus(item)">完成/取消</text>
          <text class="action" @click="editTodo(item)">编辑</text>
          <text class="action danger" @click="remove(item.id)">删除</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { api } from '../../utils/api'

const todos = ref([])
const priorities = ['高', '中', '低']
const showForm = ref(false)
const editingId = ref(null)

const form = reactive({
  title: '',
  detail: '',
  priority: 2,
  reminderDate: '',
  reminderClock: '',
})

const toggleForm = () => {
  showForm.value = !showForm.value
}

const loadTodos = async () => {
  try {
    todos.value = await api.getTodos()
  } catch (error) {
    uni.showToast({ title: error?.message || '加载待办失败，请检查网络', icon: 'none' })
  }
}

const resetForm = () => {
  form.title = ''
  form.detail = ''
  form.priority = 2
  form.reminderDate = ''
  form.reminderClock = ''
  editingId.value = null
}

const buildDateTime = (date, time) => {
  if (!date || !time) return null
  return `${date} ${time}`
}

const saveTodo = async () => {
  if (!form.title) {
    uni.showToast({ title: '请输入标题', icon: 'none' })
    return
  }

  if ((form.reminderDate && !form.reminderClock) || (!form.reminderDate && form.reminderClock)) {
    uni.showToast({ title: '提醒日期和时间需同时填写', icon: 'none' })
    return
  }

  const payload = {
    title: form.title,
    detail: form.detail,
    priority: form.priority,
    dueTime: null,
    reminderTime: buildDateTime(form.reminderDate, form.reminderClock),
  }

  try {
    if (editingId.value) {
      await api.updateTodo(editingId.value, payload)
      uni.showToast({ title: '更新成功', icon: 'success' })
    } else {
      await api.createTodo(payload)
      uni.showToast({ title: '创建成功', icon: 'success' })
    }

    resetForm()
    showForm.value = false
    await loadTodos()
  } catch (error) {
    uni.showToast({ title: error?.message || '保存待办失败', icon: 'none' })
  }
}

const splitDateTime = (dateTime) => {
  if (!dateTime) return { date: '', time: '' }
  const raw = String(dateTime).replace('T', ' ').slice(0, 16)
  const [date, time] = raw.split(' ')
  return { date: date || '', time: time || '' }
}

const editTodo = (item) => {
  editingId.value = item.id
  form.title = item.title || ''
  form.detail = item.detail || ''
  form.priority = item.priority || 2

  const reminder = splitDateTime(item.remind_time)
  form.reminderDate = reminder.date
  form.reminderClock = reminder.time

  showForm.value = true
}

const toggleStatus = async (item) => {
  const newStatus = item.status === 2 ? 0 : 2
  await api.updateTodo(item.id, {
    title: item.title,
    detail: item.detail,
    priority: item.priority,
    status: newStatus,
  })
  await loadTodos()
}

const remove = async (id) => {
  await api.deleteTodo(id)
  uni.showToast({ title: '已删除', icon: 'success' })
  await loadTodos()
}

const onPriorityChange = (e) => {
  form.priority = Number(e.detail.value) + 1
}

const onReminderDateChange = (e) => {
  form.reminderDate = e.detail.value
}

const onReminderTimeChange = (e) => {
  form.reminderClock = e.detail.value
}

const statusText = (status) => {
  if (status === 3) return '已逾期'
  if (status === 2) return '已完成'
  if (status === 1) return '开始'
  return '未开始'
}

const statusClass = (status) => {
  if (status === 3) return 'overdue'
  if (status === 2) return 'done'
  if (status === 1) return 'doing'
  return 'todo'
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

const formatDateTime = (dateTime) => {
  if (!dateTime) return ''
  return String(dateTime).replace('T', ' ').slice(0, 16)
}

onMounted(loadTodos)
onShow(loadTodos)
</script>

<style scoped>
.page {
  padding: 24rpx;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
}

.textarea {
  min-height: 160rpx;
  width: auto;
}

.inline-fields {
  display: flex;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.two-col .picker {
  flex: 1;
}

.picker {
  flex: 1;
  background: #f7f9ff;
  border-radius: 12rpx;
  padding: 20rpx;
  border: 1rpx solid #e4e9f5;
}

.picker-label {
  font-size: 26rpx;
  color: #344054;
}

.mini-btn {
  padding: 14rpx 20rpx;
  border-radius: 12rpx;
  background: #eef4ff;
  color: #175cd3;
  font-size: 24rpx;
  font-weight: 600;
}

.list-card {
  margin-top: 24rpx;
}

.empty {
  color: #98a2b3;
  text-align: center;
  padding: 30rpx 0;
}

.list-item {
  border-top: 1rpx solid #edf0f5;
  padding: 20rpx 0;
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.right-tags {
  display: flex;
  gap: 10rpx;
  align-items: center;
}

.item-title {
  font-size: 30rpx;
  font-weight: 600;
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

.item-detail {
  display: block;
  margin-top: 8rpx;
  color: #667085;
}

.item-reminder {
  display: block;
  margin-top: 8rpx;
  color: #475467;
  font-size: 24rpx;
}

.status {
  font-size: 22rpx;
  padding: 6rpx 14rpx;
  border-radius: 999rpx;
}

.status.todo {
  background: #f2f4f7;
  color: #667085;
}

.status.doing {
  background: #fef0c7;
  color: #b54708;
}

.status.done {
  background: #d1fadf;
  color: #027a48;
}

.status.overdue {
  background: #fee4e2;
  color: #b42318;
}

.actions {
  margin-top: 12rpx;
  display: flex;
  gap: 20rpx;
}

.action {
  color: #175cd3;
  font-size: 24rpx;
}

.danger {
  color: #d92d20;
}
</style>

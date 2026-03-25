<template>
  <view class="page">
    <view class="card">
      <view class="header-row">
        <view class="section-title">便签管理</view>
        <view class="mini-btn" @click="toggleForm">{{ showForm ? '收起编辑器' : '新建/编辑便签' }}</view>
      </view>

      <view class="filter-bar">
        <view class="manage-btn" @click="openCategoryManageMenu">分类管理</view>
        <view class="chip" :class="{ active: selectedFilterCategoryId === '' }" @click="selectFilterCategory('')">
          全部
        </view>
        <view
          v-for="c in categories"
          :key="c.id"
          class="chip"
          :class="{ active: String(selectedFilterCategoryId) === String(c.id) }"
          @click="selectFilterCategory(c.id)"
        >
          {{ c.category_name }}
        </view>
      </view>

      <view v-if="showForm">
        <input class="input" v-model="form.title" placeholder="便签标题" />
        <textarea class="input textarea" v-model="form.content" placeholder="记录你的想法..." />

        <picker class="picker" :range="categoryOptions" range-key="label" @change="onCategoryChange">
          <view class="picker-label">分类：{{ selectedCategoryLabel }}</view>
        </picker>

        <view class="category-row">
          <input class="input mini-input" v-model="newCategoryName" placeholder="新分类名（可选）" />
          <view class="mini-btn" @click="addCategory">新增分类</view>
        </view>

        <view class="primary-btn" @click="saveNote">保存便签</view>
      </view>
    </view>

    <view class="card list-card">
      <view class="section-title">便签列表</view>
      <view v-if="notes.length === 0" class="empty">暂无便签，快创建第一条吧</view>
      <view v-for="item in notes" :key="item.id" class="list-item">
        <view class="item-header">
          <view class="item-title">{{ item.title }}</view>
          <text v-if="item.converted_to_todo === 1" class="converted-tag">已转待办</text>
        </view>
        <view class="item-category" v-if="item.category_name">分类：{{ item.category_name }}</view>
        <view class="item-content">{{ item.content }}</view>
        <view class="actions">
          <text class="action" @click="fillEdit(item)">编辑</text>
          <text class="action" @click="convertToTodo(item)">转待办</text>
          <text class="action danger" @click="remove(item.id)">删除</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { api } from '../../utils/api'

const notes = ref([])
const categories = ref([])
const editingId = ref(null)
const newCategoryName = ref('')
const showForm = ref(false)
const selectedFilterCategoryId = ref('')

const form = reactive({
  title: '',
  content: '',
  categoryId: null,
})

const categoryOptions = computed(() => [{ id: null, label: '未分类' }, ...categories.value.map((c) => ({ id: c.id, label: c.category_name }))])

const selectedCategoryLabel = computed(() => {
  const found = categoryOptions.value.find((item) => item.id === form.categoryId)
  return found ? found.label : '未分类'
})

const toggleForm = () => {
  showForm.value = !showForm.value
}

const loadNotes = async () => {
  try {
    notes.value = await api.getNotes({ categoryId: selectedFilterCategoryId.value })
  } catch (error) {
    uni.showToast({ title: error?.message || '加载便签失败，请稍后重试', icon: 'none' })
  }
}

const loadCategories = async () => {
  try {
    categories.value = await api.getCategories()
  } catch (error) {
    uni.showToast({ title: '加载分类失败', icon: 'none' })
  }
}

const selectFilterCategory = async (categoryId) => {
  selectedFilterCategoryId.value = categoryId
  await loadNotes()
}

const resetForm = () => {
  form.title = ''
  form.content = ''
  form.categoryId = null
  editingId.value = null
}

const saveNote = async () => {
  if (!form.title) {
    uni.showToast({ title: '请输入标题', icon: 'none' })
    return
  }

  const payload = {
    title: form.title,
    content: form.content,
    categoryId: form.categoryId,
  }

  if (editingId.value) {
    await api.updateNote(editingId.value, payload)
    uni.showToast({ title: '更新成功', icon: 'success' })
  } else {
    await api.createNote(payload)
    uni.showToast({ title: '创建成功', icon: 'success' })
  }
  resetForm()
  showForm.value = false
  await loadNotes()
}

const fillEdit = (item) => {
  editingId.value = item.id
  form.title = item.title
  form.content = item.content
  form.categoryId = item.category_id || null
  showForm.value = true
}

const remove = async (id) => {
  await api.deleteNote(id)
  uni.showToast({ title: '已删除', icon: 'success' })
  await loadNotes()
}

const addCategory = async () => {
  if (!newCategoryName.value.trim()) {
    uni.showToast({ title: '请输入分类名', icon: 'none' })
    return
  }
  try {
    await api.createCategory({ categoryName: newCategoryName.value.trim() })
    newCategoryName.value = ''
    uni.showToast({ title: '分类已添加', icon: 'success' })
    await loadCategories()
  } catch (error) {
    uni.showToast({ title: error?.message || '新增分类失败', icon: 'none' })
  }
}

const openCategoryManage = (category) => {
  uni.showActionSheet({
    itemList: ['上移', '下移', '重命名', '删除分类'],
    success: async (res) => {
      if (res.tapIndex === 0) {
        moveCategory(category, -1)
      } else if (res.tapIndex === 1) {
        moveCategory(category, 1)
      } else if (res.tapIndex === 2) {
        renameCategory(category)
      } else if (res.tapIndex === 3) {
        removeCategory(category)
      }
    },
  })
}

const openCategoryManageMenu = () => {
  if (categories.value.length === 0) {
    uni.showToast({ title: '暂无分类可管理', icon: 'none' })
    return
  }

  const itemList = categories.value.map((c) => c.category_name)
  uni.showActionSheet({
    itemList,
    success: (res) => {
      const category = categories.value[res.tapIndex]
      if (category) {
        openCategoryManage(category)
      }
    },
  })
}

const moveCategory = async (category, direction) => {
  const list = [...categories.value]
  const idx = list.findIndex((item) => String(item.id) === String(category.id))
  if (idx === -1) return

  const swapIdx = idx + direction
  if (swapIdx < 0 || swapIdx >= list.length) {
    uni.showToast({ title: direction < 0 ? '已经是第一个' : '已经是最后一个', icon: 'none' })
    return
  }

  const current = list[idx]
  const target = list[swapIdx]

  try {
    await api.updateCategory(current.id, {
      categoryName: current.category_name,
      sortNo: target.sort_no || swapIdx,
    })
    await api.updateCategory(target.id, {
      categoryName: target.category_name,
      sortNo: current.sort_no || idx,
    })
    uni.showToast({ title: '分类顺序已调整', icon: 'success' })
    await loadCategories()
  } catch (error) {
    uni.showToast({ title: error?.message || '分类排序失败', icon: 'none' })
  }
}

const renameCategory = (category) => {
  uni.showModal({
    title: '重命名分类',
    editable: true,
    placeholderText: '请输入新分类名',
    content: category.category_name,
    success: async (res) => {
      if (!res.confirm) return
      const newName = String(res.content || '').trim()
      if (!newName) {
        uni.showToast({ title: '分类名不能为空', icon: 'none' })
        return
      }
      try {
        await api.updateCategory(category.id, { categoryName: newName, sortNo: category.sort_no || 0 })
        uni.showToast({ title: '分类已重命名', icon: 'success' })
        await loadCategories()
        await loadNotes()
      } catch (error) {
        uni.showToast({ title: error?.message || '重命名失败，请检查是否重名', icon: 'none' })
      }
    },
  })
}

const removeCategory = (category) => {
  uni.showModal({
    title: '删除分类',
    content: `确认删除分类【${category.category_name}】吗？该分类下便签会变为未分类。`,
    success: async (res) => {
      if (!res.confirm) return
      try {
        await api.deleteCategory(category.id)
        if (String(selectedFilterCategoryId.value) === String(category.id)) {
          selectedFilterCategoryId.value = ''
        }
        uni.showToast({ title: '分类已删除', icon: 'success' })
        await loadCategories()
        await loadNotes()
      } catch (error) {
        uni.showToast({ title: error?.message || '删除分类失败', icon: 'none' })
      }
    },
  })
}

const onCategoryChange = (e) => {
  const idx = Number(e.detail.value)
  const selected = categoryOptions.value[idx]
  form.categoryId = selected ? selected.id : null
}

const convertToTodo = async (item) => {
  try {
    await api.convertNoteToTodo(item.id, {
      title: `【便签转待办】${item.title}`,
      detail: item.content || '',
      priority: 2,
    })
    uni.showToast({ title: '已转为待办', icon: 'success' })
  } catch (error) {
    uni.showToast({ title: error?.message || '转待办失败', icon: 'none' })
  }
}

const refreshPage = async () => {
  await Promise.all([loadNotes(), loadCategories()])
}

onMounted(refreshPage)
onShow(refreshPage)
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

.filter-bar {
  display: flex;
  gap: 12rpx;
  overflow-x: auto;
  margin-bottom: 14rpx;
  padding-bottom: 6rpx;
}

.chip {
  white-space: nowrap;
  padding: 10rpx 20rpx;
  border-radius: 999rpx;
  background: #f2f4f7;
  color: #344054;
  font-size: 22rpx;
}

.chip.active {
  background: #e0ecff;
  color: #175cd3;
  font-weight: 600;
}

.manage-btn {
  white-space: nowrap;
  padding: 10rpx 20rpx;
  border-radius: 999rpx;
  background: #eef4ff;
  color: #175cd3;
  font-size: 22rpx;
  font-weight: 600;
}

.textarea {
  min-height: 180rpx;
  width: auto;
}

.picker {
  margin-bottom: 16rpx;
  background: #f7f9ff;
  border-radius: 12rpx;
  padding: 20rpx;
  border: 1rpx solid #e4e9f5;
}

.picker-label {
  font-size: 26rpx;
  color: #344054;
}

.category-row {
  display: flex;
  gap: 16rpx;
  align-items: center;
  margin-bottom: 16rpx;
}

.mini-input {
  flex: 1;
  margin-bottom: 0;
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
  gap: 10rpx;
}

.item-title {
  font-size: 30rpx;
  font-weight: 600;
}

.converted-tag {
  font-size: 20rpx;
  color: #027a48;
  background: #d1fadf;
  padding: 6rpx 12rpx;
  border-radius: 999rpx;
}

.item-category {
  margin-top: 6rpx;
  font-size: 22rpx;
  color: #175cd3;
}

.item-content {
  font-size: 25rpx;
  color: #667085;
  margin-top: 10rpx;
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

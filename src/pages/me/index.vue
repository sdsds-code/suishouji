<template>
  <view class="page">
    <view class="card profile-card">
      <text class="name">{{ user.nickname || user.username || '未登录用户' }}</text>
      <text class="tip">计算机223 · 毕设项目</text>
    </view>

    <view class="card menu-card">
      <view class="menu-item" @click="showAbout">关于项目</view>
      <view class="menu-item" @click="showReminderNotice">提醒机制说明</view>
      <view class="menu-item danger" @click="logout">退出登录</view>
    </view>

    <view class="card notice-card">
      <view class="notice-title">提醒说明（当前版本）</view>
      <text class="notice-text">1. 当前为应用内提醒：需要打开 App/H5 页面才能弹提醒；</text>
      <text class="notice-text">2. 到提醒时间后，待办状态会从“未开始”自动变为“开始”；</text>
      <text class="notice-text">3. 后续可扩展系统级推送（如原生通知/消息推送）。</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'

const user = ref(uni.getStorageSync('user') || {})

const showAbout = () => {
  uni.showModal({
    title: '关于随手记',
    content: '基于 UniApp + Vue3 + Node.js + MySQL 的便签与待办管理系统。',
    showCancel: false,
  })
}

const showReminderNotice = () => {
  uni.showModal({
    title: '提醒机制说明',
    content:
      '当前版本采用应用内提醒策略：需保持应用页面打开才能弹出提醒；到提醒时间后，待办会自动从未开始变为开始。',
    showCancel: false,
  })
}

const logout = () => {
  uni.removeStorageSync('token')
  uni.removeStorageSync('user')
  uni.reLaunch({ url: '/pages/login/login' })
}
</script>

<style scoped>
.page {
  padding: 24rpx;
}

.profile-card {
  background: linear-gradient(135deg, #1f3f91, #2f6bff);
  color: #ffffff;
}

.name {
  display: block;
  font-size: 38rpx;
  font-weight: 700;
}

.tip {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  opacity: 0.9;
}

.menu-card {
  margin-top: 24rpx;
}

.menu-item {
  padding: 24rpx 0;
  border-bottom: 1rpx solid #edf0f5;
  font-size: 28rpx;
  color: #344054;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-item.danger {
  color: #d92d20;
}

.notice-card {
  margin-top: 24rpx;
}

.notice-title {
  font-size: 28rpx;
  font-weight: 700;
  color: #101828;
  margin-bottom: 12rpx;
}

.notice-text {
  display: block;
  color: #475467;
  font-size: 24rpx;
  line-height: 1.7;
}
</style>

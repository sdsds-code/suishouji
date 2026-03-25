<template>
  <view class="login-page">
    <view class="header">
      <text class="brand">随手记</text>
      <text class="subtitle">便签与待办一体化管理</text>
    </view>

    <view class="card form-card">
      <input
        class="input"
        v-model="form.username"
        type="number"
        maxlength="11"
        placeholder="请输入11位手机号"
      />
      <input class="input" v-model="form.password" password maxlength="20" placeholder="请输入密码（至少6位）" />
      <input class="input" v-if="isRegister" v-model="form.nickname" maxlength="20" placeholder="请输入昵称" />

      <view class="primary-btn" @click="handleSubmit">
        {{ isRegister ? '注册并登录' : '登录系统' }}
      </view>

      <view class="switch-line" @click="isRegister = !isRegister">
        {{ isRegister ? '已有账号，去登录' : '没有账号，去注册' }}
      </view>
    </view>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { api } from '../../utils/api'

const isRegister = ref(false)
const form = reactive({
  username: '',
  password: '',
  nickname: '',
})

const isValidPhone = (phone) => /^1\d{10}$/.test(phone)

const doLogin = async () => {
  const res = await api.login({ username: form.username, password: form.password })
  uni.setStorageSync('token', res.token)
  uni.setStorageSync('user', res.user)
  uni.reLaunch({ url: '/pages/index/index' })
}

const handleSubmit = async () => {
  form.username = String(form.username || '').trim()
  form.password = String(form.password || '')

  if (!form.username || !form.password) {
    uni.showToast({ title: '请输入手机号和密码', icon: 'none' })
    return
  }

  if (!isValidPhone(form.username)) {
    uni.showToast({ title: '请输入正确的11位手机号', icon: 'none' })
    return
  }

  if (form.password.length < 6) {
    uni.showToast({ title: '密码至少6位', icon: 'none' })
    return
  }

  try {
    if (isRegister.value) {
      await api.register({
        username: form.username,
        password: form.password,
        nickname: form.nickname || form.username,
      })
    }
    await doLogin()
  } catch (err) {
    uni.showToast({ title: err.message || err?.data?.message || '操作失败', icon: 'none' })
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  padding: 80rpx 36rpx;
  background: linear-gradient(180deg, #eef3ff 0%, #f7f9ff 100%);
}

.header {
  margin-bottom: 44rpx;
}

.brand {
  display: block;
  font-size: 56rpx;
  font-weight: 800;
  color: #1f3f91;
}

.subtitle {
  display: block;
  margin-top: 14rpx;
  font-size: 26rpx;
  color: #667085;
}

.form-card {
  margin-top: 20rpx;
}

.switch-line {
  margin-top: 24rpx;
  text-align: center;
  color: #2f6bff;
  font-size: 26rpx;
}
</style>

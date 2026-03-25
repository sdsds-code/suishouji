<script>
const BASE_URL = 'http://127.0.0.1:3000/api'

function toMinuteText(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${d} ${hh}:${mm}`
}

function normalizeToMinute(v) {
  if (!v) return ''
  return String(v).replace('T', ' ').slice(0, 16)
}

export default {
  data() {
    return {
      reminderTimer: null,
    }
  },
  onLaunch() {
    const token = uni.getStorageSync('token')
    if (!token) {
      uni.reLaunch({ url: '/pages/login/login' })
      return
    }
    this.startReminderWatcher()
  },
  onShow() {
    if (!this.reminderTimer) {
      this.startReminderWatcher()
    }
  },
  onHide() {
    if (this.reminderTimer) {
      clearInterval(this.reminderTimer)
      this.reminderTimer = null
    }
  },
  methods: {
    startReminderWatcher() {
      this.checkReminders()
      this.reminderTimer = setInterval(() => {
        this.checkReminders()
      }, 30000)
    },
    checkReminders() {
      const token = uni.getStorageSync('token')
      if (!token) return

      uni.request({
        url: `${BASE_URL}/todos`,
        method: 'GET',
        header: {
          Authorization: `Bearer ${token}`,
        },
        success: (res) => {
          const list = Array.isArray(res.data) ? res.data : []
          const nowText = toMinuteText(new Date())
          const todayKey = `reminded_${nowText.slice(0, 10)}`
          const remindedMap = uni.getStorageSync(todayKey) || {}

          list.forEach((item) => {
            if (!item.remind_time || item.status === 2) return
            const remindAt = normalizeToMinute(item.remind_time)
            if (remindAt === nowText && !remindedMap[item.id]) {
              remindedMap[item.id] = true
              uni.setStorageSync(todayKey, remindedMap)
              uni.showModal({
                title: '待办提醒',
                content: item.title || '你有一个待办到提醒时间了',
                showCancel: false,
              })
            }
          })
        },
      })
    },
  },
}
</script>

<style>
page {
  background: #f5f7fb;
  color: #1f2430;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 28rpx;
  box-shadow: 0 8rpx 28rpx rgba(16, 24, 40, 0.08);
}

.section-title {
  font-size: 32rpx;
  font-weight: 700;
  margin-bottom: 20rpx;
}

.primary-btn {
  background: linear-gradient(135deg, #2f6bff, #1f52d9);
  color: #ffffff;
  border-radius: 14rpx;
  padding: 20rpx;
  text-align: center;
  font-size: 30rpx;
  font-weight: 600;
}

.input {
  background: #f7f9ff;
  border: 1rpx solid #e4e9f5;
  border-radius: 12rpx;
  padding: 18rpx 20rpx;
  font-size: 28rpx;
  margin-bottom: 16rpx;
}
</style>

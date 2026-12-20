<template>
  <div class="auth-wrap">
    <div class="auth-card">
      <img :src="iconBear" class="auth-bear" alt="" />
      <h1 class="auth-title">注册新伙伴 🐻</h1>
      <p class="auth-subtitle">填一下个人信息，开启记账之旅吧</p>

      <form @submit.prevent="doRegister" class="auth-form">
        <div class="form-item">
          <label>用户名（字母+数字，3-16 字符）</label>
          <input v-model="form.username" type="text" placeholder="例如：alice01" />
        </div>
        <div class="form-item">
          <label>昵称</label>
          <input v-model="form.nickname" type="text" placeholder="默认：小熊" />
        </div>
        <div class="form-item">
          <label>密码（字母+数字，6 位以上，不能有特殊字符）</label>
          <input v-model="form.password" type="password" placeholder="例如：abc123" />
        </div>
        <div class="form-item">
          <label>确认密码</label>
          <input v-model="form.confirm" type="password" placeholder="再输一遍" />
        </div>
        <div v-if="error" class="auth-error">{{ error }}</div>
        <button type="submit" class="auth-btn" :disabled="loading">
          {{ loading ? '注册中…' : '🐻 创建我的账本' }}
        </button>
      </form>

      <div class="auth-footer">
        <span>已经有账号了？</span>
        <router-link to="/login" class="auth-link">去登录</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import iconBear from '../assets/bear-rich.jpg'

const api = window.lightledgerAPI
const router = useRouter()

const form = ref({ username: '', nickname: '', password: '', confirm: '' })
const error = ref('')
const loading = ref(false)

async function doRegister() {
  error.value = ''
  const { username, nickname, password, confirm } = form.value
  const USERNAME_RE = /^[A-Za-z0-9]{3,16}$/
  const PASSWORD_RE = /^[A-Za-z0-9]{6,32}$/
  if (!USERNAME_RE.test(username)) return (error.value = '用户名只能是字母和数字，3-16 个字符')
  if (!PASSWORD_RE.test(password)) return (error.value = '密码必须是字母和数字的组合，6 位以上，不能有特殊字符')
  if (password !== confirm) return (error.value = '两次密码不一样哦 🐻')

  loading.value = true
  try {
    const user = await api.authRegister({
      username, nickname: nickname || '小熊', password
    })
    if (user.error) { error.value = user.error; return }
    localStorage.setItem('ll_user_id', String(user.id))
    localStorage.setItem('ll_user', JSON.stringify(user))
    localStorage.setItem('ll_show_tutorial', '1') // 注册成功 → 首次进入弹新手引导
    router.replace('/')
  } catch (e) {
    error.value = '注册出错了：' + e.message
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-wrap {
  min-height: 100vh;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #FAF3E7 0%, #F5E5C5 100%);
  padding: 20px;
}
.auth-card {
  background: var(--bg-card);
  border-radius: var(--radius-xl, 24px);
  padding: 32px 28px;
  width: 100%; max-width: 400px;
  box-shadow: var(--shadow-card);
  text-align: center;
}
.auth-bear {
  width: 80px; height: 80px;
  border-radius: 50%; object-fit: cover;
  box-shadow: var(--shadow-card);
  margin-bottom: 12px;
}
.auth-title {
  font-size: 22px; font-weight: 800;
  color: var(--text-primary, #4A3728);
  margin-bottom: 4px;
}
.auth-subtitle {
  color: var(--text-muted, #8B7560);
  font-size: 14px; margin-bottom: 20px;
}
.auth-form { display: flex; flex-direction: column; gap: 12px; }
.form-item { text-align: left; }
.form-item label {
  font-size: 12px; font-weight: 600;
  color: var(--text-primary, #4A3728);
  display: block; margin-bottom: 4px;
}
.form-item input {
  width: 100%;
  padding: 10px 14px;
  border: 2px solid var(--bg-input, #F2E8D5);
  border-radius: var(--radius-md, 12px);
  font-size: 15px; background: #fff;
  outline: none; box-sizing: border-box;
  transition: border-color 0.2s;
}
.form-item input:focus { border-color: var(--accent, #C0794F); }

.auth-btn {
  margin-top: 6px;
  padding: 12px;
  background: linear-gradient(135deg, #E8C9A0, #C0794F);
  color: #fff;
  border: none;
  border-radius: var(--radius-full, 999px);
  font-size: 15px; font-weight: 700;
  cursor: pointer;
  transition: transform 0.15s, opacity 0.15s;
}
.auth-btn:hover:not(:disabled) { transform: translateY(-1px); }
.auth-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.auth-error {
  background: #FFE4E0; color: #C85A45;
  padding: 8px 12px; border-radius: 10px; font-size: 13px;
}
.auth-footer {
  margin-top: 20px; font-size: 13px; color: var(--text-muted, #8B7560);
}
.auth-link {
  color: var(--accent, #C0794F); font-weight: 700; text-decoration: none;
}
.auth-link:hover { text-decoration: underline; }
</style>

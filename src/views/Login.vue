<template>
  <div class="auth-wrap">
    <div class="auth-card">
      <img :src="iconBear" class="auth-bear" alt="" />
      <h1 class="auth-title">轻松熊记账本</h1>
      <p class="auth-subtitle">Hi，{{ greeting }}</p>

      <form @submit.prevent="doLogin" class="auth-form">
        <div class="form-item">
          <label>用户名</label>
          <input v-model="form.username" type="text" placeholder="请输入用户名" autofocus />
        </div>
        <div class="form-item">
          <label>密码</label>
          <input v-model="form.password" type="password" placeholder="请输入密码" />
        </div>
        <div v-if="error" class="auth-error">{{ error }}</div>
        <button type="submit" class="auth-btn" :disabled="loading">
          {{ loading ? '登录中…' : '🐻 登录' }}
        </button>
      </form>

      <div class="auth-footer">
        <span>还没有账号？</span>
        <router-link to="/register" class="auth-link">去注册</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import iconBear from '../assets/bear-magnifier.jpg'

const api = window.lightledgerAPI
const router = useRouter()
const route = useRoute()

const form = ref({ username: '', password: '' })
const error = ref('')
const loading = ref(false)

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '深夜还没睡呀～'
  if (h < 11) return '早上好！'
  if (h < 14) return '中午好！'
  if (h < 18) return '下午好！'
  return '晚上好！'
})

async function doLogin() {
  error.value = ''
  if (!form.value.username || !form.value.password) {
    error.value = '用户名和密码都要填哦'
    return
  }
  loading.value = true
  try {
    const user = await api.authLogin(form.value)
    if (!user) {
      error.value = '用户名或密码不对 🐻'
      return
    }
    localStorage.setItem('ll_user_id', String(user.id))
    localStorage.setItem('ll_user', JSON.stringify(user))
    const redirect = route.query.redirect || '/'
    router.replace(redirect)
  } catch (e) {
    error.value = '登录出错了：' + e.message
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #FAF3E7 0%, #F5E5C5 100%);
  padding: 20px;
}
.auth-card {
  background: var(--bg-card);
  border-radius: var(--radius-xl, 24px);
  padding: 36px 32px;
  width: 100%;
  max-width: 380px;
  box-shadow: var(--shadow-card);
  text-align: center;
}
.auth-bear {
  width: 80px; height: 80px;
  border-radius: 50%;
  object-fit: cover;
  box-shadow: var(--shadow-card);
  margin-bottom: 16px;
}
.auth-title {
  font-size: 22px; font-weight: 800;
  color: var(--text-primary, #4A3728);
  margin-bottom: 4px;
}
.auth-subtitle {
  color: var(--text-muted, #8B7560);
  font-size: 14px;
  margin-bottom: 24px;
}

.auth-form { display: flex; flex-direction: column; gap: 14px; }
.form-item { text-align: left; }
.form-item label {
  font-size: 13px; font-weight: 600;
  color: var(--text-primary, #4A3728);
  display: block; margin-bottom: 6px;
}
.form-item input {
  width: 100%;
  padding: 10px 14px;
  border: 2px solid var(--bg-input, #F2E8D5);
  border-radius: var(--radius-md, 12px);
  font-size: 15px;
  background: #fff;
  outline: none;
  transition: border-color 0.2s;
  box-sizing: border-box;
}
.form-item input:focus { border-color: var(--accent, #C0794F); }

.auth-btn {
  margin-top: 8px;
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
  padding: 8px 12px; border-radius: 10px;
  font-size: 13px;
}
.auth-footer {
  margin-top: 22px; font-size: 13px; color: var(--text-muted, #8B7560);
}
.auth-link {
  color: var(--accent, #C0794F); font-weight: 700;
  text-decoration: none;
}
.auth-link:hover { text-decoration: underline; }
</style>
